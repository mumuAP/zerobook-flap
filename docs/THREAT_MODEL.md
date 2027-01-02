# Privacy and trust boundaries

## Who can see each order?

A public observer sees the bidder and transaction timing, the number of submissions, identical deposits, commitments, ephemeral keys and ciphertexts. Settlement publishes the uniform price, sold lots, raise and allocation root. Claims and dividends publish allocations, destination addresses, nullifiers, relay terms and timing.

The protocol has no public reveal step. Every price and quantity remains encrypted in the transaction history. The operator sees both values and each order's claim tag. It can publish them, leak its key, or correlate activity. A future key compromise can expose previous ciphertexts. The demo key derives from the public string `ZeroBook DEMO clearing house key - public, testnet only`. Anyone can decrypt the example. Fixture secrets are also reproducible. Use no personal data.

## What prevents theft?

Sending the raw claim secret to the operator would give it the ability to construct a user's claim. Instead the bidder derives a domain-separated tag from a private secret, auction ID and chain ID. The bid proof checks this derivation and the encrypted tag. Settlement builds leaves from tags and allocations. To spend, the user proves knowledge of the original secret and the private path. A relayer can submit that same proof, but changing the recipient or fee invalidates it. The launcher verifies the exact stored sequence of up to 32 commitments, including padding, and the contract pays each nullifier once.

The operator can withhold settlement. After the deadline anyone can enable refunds and each recorded depositor can withdraw once. Creator or guardian cancellation is possible before settlement. Both factory upgrade entry points revert. The Portal and external token contracts retain their own governance risks. Namespacing by chain and ID assumes no reuse across factories. Factory IDs are unique only within that deployment.

## Remaining limitations

- Claim paths are now delivered as encrypted packages committed before settlement on the local-fork launcher. A missing package blocks finalization, and a tampered hash is rejected. The already deployed testnet launcher does not have this gate, because its beacon is frozen. The operator still sees orders. A bidder who loses both the key backup and the package cannot rebuild the path from public data. The browser demo remains a simulated ledger.
- The order cap limits the plausible anonymity set to 32. Uniform deposits impose a cost but cannot prevent Sybils, copied pending orders, duplicate-tag griefing, or censorship. Repeated tags block settlement. Timeout refunds protect deposits in that case.
- The refund equals deposit minus allocation times price times tick, less fees. Dividends scale with allocation. Rounding, uncommon sizes, gas funding, timing and address reuse can all correlate claims. Losers use the same claim circuit. Use separate destinations, random delays and relayers. Fixed-denomination claims and a 2-of-3 threshold decryption committee are proposed extensions.
- Matching initial reserve ratios removes one price mismatch. Fees, ordering, slippage and later trades still change execution. Epoch dust stays in the vault. A tiny marginal fill can round down to zero.
- The default testnet floor measured in the fork was $1,500 at $600 per tBNB, or 2.5 tBNB. A 50% factory multiplier lowers it to 1.25 tBNB in a separate local experiment. No such permission was granted on an external chain. A launch below its applicable floor reverts. The 14 contracts deployed on the public BSC Testnet (two factories, four UltraHonk verifiers and eight linked libraries) are Sourcify `exact_match`. Both factories retain the default Portal settings: `enabled=false` and 10,000 bps. Portal issuance, relayed claims and dividends remain fork-only. No audit was performed.
