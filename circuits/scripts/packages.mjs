// Encrypted claim packages. Bid and claim circuits stay unchanged: packages are
// encrypted to the bidder's public ephemeral key and committed before settlement.
import {hex, bytes, word, random} from './engine.mjs'

export const PACKAGE_VERSION = 1
const te = new TextEncoder()
const td = new TextDecoder()

const split = n => ({lo: String(BigInt.asUintN(128, BigInt(n))), hi: String(BigInt(n) >> 128n)})
const canon = value => JSON.stringify(value)
const sha256 = async data => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', data)))
const sha256hex = async hexData => sha256(bytes(hexData.startsWith('0x') ? hexData : '0x' + hexData))

export async function packageRootOf(hashes) {
  if (hashes.length !== 32) throw Error('Need 32 package hashes')
  return sha256(bytes('0x' + hashes.map(h => h.slice(2)).join('')))
}

async function aesKey(sharedX, sharedY, slot, auctionId) {
  const material = await crypto.subtle.digest(
    'SHA-256',
    te.encode(canon(['ZeroBook claim package v1', sharedX, sharedY, String(slot), String(auctionId)]))
  )
  return crypto.subtle.importKey('raw', material, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

async function sharedPoint(api, scalarHex, x, y) {
  const {point} = await api.grumpkinMul({point: {x: word(x), y: word(y)}, scalar: word(scalarHex)})
  return {x: hex(point.x), y: hex(point.y)}
}

export function claimPlaintext(state, slot, extras = {}) {
  const path = state.layers.slice(0, 5).map((a, d) => a[(slot >> d) ^ 1])
  const indexBits = path.map((_, d) => ((slot >> d) & 1) === 1)
  const alloc = state.alloc[slot]
  const price = state.P
  const depositTicks = Number(extras.depositTicks ?? 1000)
  const priceTickWei = extras.priceTickWei ?? '1000000000000000'
  const refundWei = ((BigInt(depositTicks) - BigInt(price) * BigInt(alloc)) * BigInt(priceTickWei)).toString()
  return {
    v: PACKAGE_VERSION,
    auctionId: String(state.input.auction_id),
    chainId: String(state.input.chain_id),
    slot,
    commitment: state.input.commits[slot],
    alloc,
    path,
    indexBits,
    price,
    sold: state.sold,
    allocRoot: state.root,
    depositTicks,
    priceTickWei: String(priceTickWei),
    refundWei,
    lotSize: String(extras.lotSize ?? 5000),
    winnersBps: Number(extras.winnersBps ?? 9000),
    dividend: {
      alloc,
      sold: state.sold,
      allocRoot: state.root,
      path,
      indexBits
    }
  }
}

export async function encryptClaimPackage(api, engine, bid, plaintext, packageScalar = random()) {
  const [pkgEphX, pkgEphY] = await engine.run('keygen', split(packageScalar))
  const shared = await sharedPoint(api, packageScalar, bid.pi[4], bid.pi[5])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await aesKey(shared.x, shared.y, plaintext.slot, plaintext.auctionId)
  const sealed = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, te.encode(canon(plaintext))))
  const blob = hex(Uint8Array.from([...iv, ...sealed]))
  return {
    v: PACKAGE_VERSION,
    auctionId: Number(plaintext.auctionId),
    slot: plaintext.slot,
    commitment: plaintext.commitment,
    ephX: bid.pi[4],
    ephY: bid.pi[5],
    pkgEphX,
    pkgEphY,
    blob,
    hash: await sha256hex(blob)
  }
}

export async function decryptClaimPackage(api, pack, nonce) {
  const shared = await sharedPoint(api, nonce, pack.pkgEphX, pack.pkgEphY)
  const raw = bytes(pack.blob)
  const iv = raw.slice(0, 12)
  const sealed = raw.slice(12)
  const key = await aesKey(shared.x, shared.y, pack.slot, pack.auctionId)
  const plain = td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv}, key, sealed))
  return JSON.parse(plain)
}

export async function buildClaimPackages(api, engine, bids, state, nonces, extras) {
  const packages = []
  const hashes = Array.from({length: 32}, () => '0x' + '00'.repeat(32))
  for (let slot = 0; slot < bids.length; slot++) {
    const pack = await encryptClaimPackage(api, engine, bids[slot], claimPlaintext(state, slot, extras))
    packages.push(pack)
    hashes[slot] = pack.hash
  }
  return {packages, hashes, root: await packageRootOf(hashes), allocRoot: state.root}
}

export function inspectPackages({packages, hashes, root, allocRoot, commits}) {
  const problems = []
  if (!packages || packages.length !== commits.filter(c => BigInt(c) !== 0n).length) {
    problems.push('missing package')
  }
  return problems
}

export async function verifyPublishedPackages({api, packages, hashes, root, allocRoot, commits, nonces, secrets, engine}) {
  const problems = []
  if (!Array.isArray(packages) || packages.length !== commits.filter(c => c && BigInt(c) !== 0n).length) {
    problems.push('missing package')
    return {ok: false, problems}
  }
  const expected = Array.from({length: 32}, () => '0x' + '00'.repeat(32))
  for (const pack of packages) {
    if (!pack || pack.slot == null || !pack.blob) {
      problems.push('missing package')
      continue
    }
    const hash = await sha256hex(pack.blob)
    if (hash !== pack.hash || (hashes && hashes[pack.slot] !== hash)) problems.push('tampered package ' + pack.slot)
    expected[pack.slot] = hash
    if (commits[pack.slot] && BigInt(pack.commitment) !== BigInt(commits[pack.slot])) {
      problems.push('commitment mismatch ' + pack.slot)
    }
    if (nonces?.[pack.slot]) {
      try {
        const plain = await decryptClaimPackage(api, pack, nonces[pack.slot])
        if (BigInt(plain.commitment) !== BigInt(commits[pack.slot])) problems.push('decrypted commitment mismatch ' + pack.slot)
        if (allocRoot && BigInt(plain.allocRoot) !== BigInt(allocRoot)) problems.push('alloc root mismatch ' + pack.slot)
        if (plain.refundWei == null || plain.dividend?.path?.length !== 5) problems.push('incomplete claim data ' + pack.slot)
        if (secrets?.[pack.slot] && engine) {
          const tag = await engine.hash(8, secrets[pack.slot], plain.auctionId, plain.chainId)
          const leaf = plain.alloc || plain.commitment ? await engine.hash(2, tag, plain.alloc) : '0'
          let node = leaf
          for (let i = 0; i < 5; i++) {
            node = plain.indexBits[i] ? await engine.hash(3, plain.path[i], node) : await engine.hash(3, node, plain.path[i])
          }
          if (BigInt(node) !== BigInt(plain.allocRoot)) problems.push('claim path mismatch ' + pack.slot)
        }
      } catch {
        problems.push('undecryptable package ' + pack.slot)
      }
    }
  }
  const computed = await packageRootOf(hashes || expected)
  if (root && computed !== root) problems.push('package root mismatch')
  if (packages.length !== expected.filter(h => h !== '0x' + '00'.repeat(32)).length) problems.push('missing package')
  return {ok: problems.length === 0, problems, root: computed}
}

export async function wrapKeyBackup(secret, nonce, passphrase, meta = {}) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const base = await crypto.subtle.importKey('raw', te.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    {name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256'},
    base,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt']
  )
  const payload = te.encode(canon({v: 1, secret, nonce, ...meta}))
  const sealed = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, payload))
  return {v: 1, kdf: 'PBKDF2-SHA-256', iterations: 120000, salt: hex(salt), iv: hex(iv), blob: hex(sealed)}
}

export async function unwrapKeyBackup(backup, passphrase) {
  const base = await crypto.subtle.importKey('raw', te.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    {name: 'PBKDF2', salt: bytes(backup.salt), iterations: backup.iterations || 120000, hash: 'SHA-256'},
    base,
    {name: 'AES-GCM', length: 256},
    false,
    ['decrypt']
  )
  const plain = td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes(backup.iv)}, key, bytes(backup.blob)))
  return JSON.parse(plain)
}

export function packageCalldata(pack) {
  return hex(te.encode(canon(pack)))
}
