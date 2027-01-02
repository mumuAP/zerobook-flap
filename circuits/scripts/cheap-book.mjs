import {api, e} from './runtime.mjs'
import {seed} from './engine.mjs'
import {buildClaimPackages} from './packages.mjs'
import {mkdirSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dirs = ['../contracts/test/fixtures', '../web/public/fixtures']
for (const d of dirs) mkdirSync(d, {recursive: true})

const books = {
  D2: {id: 202, n: 2, price: 40, qty: () => 20},
  D3: {id: 203, n: 3, price: 26, qty: i => [38, 31, 31][i]},
  D6: {id: 206, n: 6, price: 40, qty: () => 17},
  D8: {id: 208, n: 8, price: 40, qty: () => 13}
}

try {
  for (const [label, spec] of Object.entries(books)) {
    const bids = [], secrets = [], nonces = []
    for (let i = 0; i < spec.n; i++) {
      const secret = await seed('ZeroBook DEMO ' + label + i)
      const nonce = await seed('ZeroBook DEMO nonce ' + label + i)
      secrets.push(secret)
      nonces.push(nonce)
      const input = await e.bid(spec.price, spec.qty(i), secret, nonce, spec.id)
      const bid = await e.prove('bid_validity', input)
      assert.equal(bid.pi.length, 11)
      bids.push(bid)
      console.log(label, i, bid.ms)
    }
    const state = await e.open(bids, spec.id)
    const clearing = await e.prove('clearing', state.input)
    assert.deepEqual(clearing.result.map(BigInt), [BigInt(state.raised), BigInt(state.sold), BigInt(state.root)])
    const winnerIndex = spec.n - 1
    const winner = await e.prove('claim', await e.spend(state, winnerIndex, secrets[winnerIndex], '0xc0de2001'))
    const packages = await buildClaimPackages(api, e, bids, state, nonces)
    const data = {
      id: spec.id,
      n: spec.n,
      bids,
      clearing,
      winner,
      packages: packages.packages,
      packageHashes: packages.hashes,
      packageRoot: packages.root,
      summary: {P: state.P, sold: state.sold, raised: state.raised, lockedTbn: spec.n, anonymity: spec.n}
    }
    console.log(label, state.P, state.sold, state.raised, 'raisedWei', state.raised * 1e15)
    for (const d of dirs) writeFileSync(d + '/' + label + '.json', JSON.stringify(data) + '\n')
  }
} finally {
  await api.destroy()
}
