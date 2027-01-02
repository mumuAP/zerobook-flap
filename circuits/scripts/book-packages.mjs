import {api, e} from './runtime.mjs'
import {seed} from './engine.mjs'
import {buildClaimPackages, verifyPublishedPackages} from './packages.mjs'
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const label = process.argv[2] || 'B'
const fixture = JSON.parse(readFileSync('../contracts/test/fixtures/' + label + '.json', 'utf8'))
const n = fixture.bids.length
try {
  const secrets = [], nonces = []
  for (let i = 0; i < n; i++) {
    secrets.push(await seed('ZeroBook DEMO ' + label + i))
    nonces.push(await seed('ZeroBook DEMO nonce ' + label + i))
  }
  const state = await e.open(fixture.bids, fixture.id)
  const built = await buildClaimPackages(api, e, fixture.bids, state, nonces)
  const commits = Array.from({length: 32}, (_, i) => fixture.bids[i]?.pi[0] || '0x0')
  const checked = await verifyPublishedPackages({
    api,
    packages: built.packages,
    hashes: built.hashes,
    root: built.root,
    allocRoot: state.root,
    commits,
    nonces,
    secrets,
    engine: e
  })
  assert.equal(checked.ok, true, checked.problems.join(','))
  const out = {
    label,
    id: fixture.id,
    allocRoot: state.root,
    packageRoot: built.root,
    hashes: built.hashes,
    packages: built.packages
  }
  for (const d of ['../contracts/test/fixtures', '../web/public/fixtures']) {
    writeFileSync(d + '/' + label + '.packages.json', JSON.stringify(out) + '\n')
  }
  console.log(label, 'packages', built.packages.length, 'root', built.root)
} finally {
  await api.destroy()
}
