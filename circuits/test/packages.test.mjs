import {test, after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {api, e} from '../scripts/runtime.mjs'
import {seed} from '../scripts/engine.mjs'
import {
  buildClaimPackages,
  decryptClaimPackage,
  verifyPublishedPackages,
  wrapKeyBackup,
  unwrapKeyBackup,
  claimPlaintext
} from '../scripts/packages.mjs'

after(() => api.destroy())

const B = JSON.parse(readFileSync('../contracts/test/fixtures/B.json', 'utf8'))

async function bookMaterial() {
  const secrets = [], nonces = []
  for (let i = 0; i < 32; i++) {
    secrets.push(await seed('ZeroBook DEMO B' + i))
    nonces.push(await seed('ZeroBook DEMO nonce B' + i))
  }
  const state = await e.open(B.bids, B.id)
  return {secrets, nonces, state}
}

test('encrypted claim package round trip and path', async () => {
  const {secrets, nonces, state} = await bookMaterial()
  const built = await buildClaimPackages(api, e, B.bids, state, nonces)
  const plain = await decryptClaimPackage(api, built.packages[31], nonces[31])
  assert.equal(plain.slot, 31)
  assert.equal(plain.alloc, state.alloc[31])
  assert.equal(BigInt(plain.allocRoot), BigInt(state.root))
  assert.equal(plain.path.length, 5)
  assert.equal(plain.dividend.path.length, 5)
  assert.equal(plain.refundWei, String((1000n - BigInt(state.P) * BigInt(state.alloc[31])) * 10n ** 15n))
  const input = await e.spendFromPackage(plain, secrets[31], '0xc0de2001')
  await e.run('claim', input)
})

test('wrong nonce cannot decrypt a claim package', async () => {
  const {nonces, state} = await bookMaterial()
  const built = await buildClaimPackages(api, e, B.bids, state, nonces)
  await assert.rejects(decryptClaimPackage(api, built.packages[31], nonces[30]))
})

test('missing and tampered packages are detected before settlement', async () => {
  const {secrets, nonces, state} = await bookMaterial()
  const built = await buildClaimPackages(api, e, B.bids, state, nonces)
  const commits = Array.from({length: 32}, (_, i) => B.bids[i].pi[0])
  const ok = await verifyPublishedPackages({
    api, packages: built.packages, hashes: built.hashes, root: built.root,
    allocRoot: state.root, commits, nonces, secrets, engine: e
  })
  assert.equal(ok.ok, true, ok.problems.join(','))

  const missing = built.packages.slice(0, 31)
  const missingCheck = await verifyPublishedPackages({
    api, packages: missing, hashes: built.hashes, root: built.root,
    allocRoot: state.root, commits, nonces, secrets, engine: e
  })
  assert.equal(missingCheck.ok, false)
  assert.ok(missingCheck.problems.some(p => p.includes('missing')))

  const tampered = structuredClone(built.packages)
  tampered[7].blob = tampered[7].blob.slice(0, -2) + (tampered[7].blob.endsWith('00') ? '01' : '00')
  const tamperCheck = await verifyPublishedPackages({
    api, packages: tampered, hashes: built.hashes, root: built.root,
    allocRoot: state.root, commits, nonces, secrets, engine: e
  })
  assert.equal(tamperCheck.ok, false)
  assert.ok(tamperCheck.problems.some(p => p.includes('tampered') || p.includes('undecryptable')))
})

test('key backup restores secret and nonce', async () => {
  const secret = await seed('ZeroBook DEMO B31')
  const nonce = await seed('ZeroBook DEMO nonce B31')
  const backup = await wrapKeyBackup(secret, nonce, 'local-demo-passphrase', {slot: 31, auctionId: 102})
  const restored = await unwrapKeyBackup(backup, 'local-demo-passphrase')
  assert.equal(restored.secret, secret)
  assert.equal(restored.nonce, nonce)
  await assert.rejects(unwrapKeyBackup(backup, 'wrong-passphrase'))
})

test('claim plaintext binds refund and dividend path', async () => {
  const {state} = await bookMaterial()
  const plain = claimPlaintext(state, 0)
  assert.equal(plain.alloc, state.alloc[0])
  assert.equal(plain.dividend.allocRoot, state.root)
  assert.ok(BigInt(plain.refundWei) > 0n)
})
