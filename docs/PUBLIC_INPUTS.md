# Proof ABI

The Solidity entry point receives proof bytes and an ordered array of 32-byte field words. Addresses are left-padded. Amounts and fees use unsigned integers. Array positions below are zero based. The final chain ID in each statement is the executing chain ID. The auction ID must be unique within its factory.

## bid_validity (11)

- 0 `commitment`
- 1 `deposit_ticks`
- 2 `ch_pk_x`
- 3 `ch_pk_y`
- 4 `eph_x`
- 5 `eph_y`
- 6 `ct[0]`
- 7 `ct[1]`
- 8 `ct[2]`
- 9 `auction_id`
- 10 `chain_id`

## clearing (41)

- 0 `commits[0]`
- 1 `commits[1]`
- 2 `commits[2]`
- 3 `commits[3]`
- 4 `commits[4]`
- 5 `commits[5]`
- 6 `commits[6]`
- 7 `commits[7]`
- 8 `commits[8]`
- 9 `commits[9]`
- 10 `commits[10]`
- 11 `commits[11]`
- 12 `commits[12]`
- 13 `commits[13]`
- 14 `commits[14]`
- 15 `commits[15]`
- 16 `commits[16]`
- 17 `commits[17]`
- 18 `commits[18]`
- 19 `commits[19]`
- 20 `commits[20]`
- 21 `commits[21]`
- 22 `commits[22]`
- 23 `commits[23]`
- 24 `commits[24]`
- 25 `commits[25]`
- 26 `commits[26]`
- 27 `commits[27]`
- 28 `commits[28]`
- 29 `commits[29]`
- 30 `commits[30]`
- 31 `commits[31]`
- 32 `tranche`
- 33 `deposit_ticks`
- 34 `reserve_price`
- 35 `clearing_price`
- 36 `auction_id`
- 37 `chain_id`
- 38 `raised`
- 39 `sold`
- 40 `alloc_root`

## claim (8)

- 0 `alloc`
- 1 `alloc_root`
- 2 `nullifier`
- 3 `auction_id`
- 4 `recipient`
- 5 `relayer`
- 6 `relayer_fee`
- 7 `chain_id`

## dividend (9)

- 0 `alloc`
- 1 `alloc_root`
- 2 `epoch`
- 3 `epoch_nullifier`
- 4 `auction_id`
- 5 `recipient`
- 6 `relayer`
- 7 `relayer_fee`
- 8 `chain_id`

The last three clearing words are return values. The 32 commitments include zero padding. Paths use five boolean bits in least-significant-first order. The encrypted third word carries the claim tag, never the raw claim secret.

| Poseidon2 domain | Inputs after the prefix |
| --- | --- |
| 1 commitment | price, quantity, tag |
| 2 leaf | tag, allocation |
| 3 node | left, right |
| 4 key | shared x, shared y |
| 5 stream | key, word index |
| 6 claim | secret, auction ID |
| 7 dividend | secret, auction ID, epoch |
| 8 tag | secret, auction ID, chain ID |

The Noir signature of the bid has 11 fields. Clearing, claim and dividend include an explicit chain ID to avoid relying on implicit context. A note secret must be fresh for every order. Never reuse an auction ID across independent factory deployments.
