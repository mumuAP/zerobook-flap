# BSC Testnet Portal check

## What the public RPC established

At [block 151190649](https://testnet.bscscan.com/block/151190649) on 2026-12-28 at 22:34:00 UTC, chain 97 returned 2,787 bytes of runtime code for the [Pool Launch Portal](https://testnet.bscscan.com/address/0x000042108465206185A077Edc3F3fd2b49060000). The Portal reported v1.3.0, feature flags 0, a 0.005 tBNB salt lock fee and an enabled native quote of $600 per tBNB.

Two `eth_call` simulations of `launchTaxTokenV2` each offer 1 wei. The calls use the default fee path with a deflation slot to isolate the distribution rule. They do not invoke the ZeroBook vault. Each call is expected to revert with selector `0xa32ef056`. The two arguments are the quoted value and required value in USD scaled by 10¹⁸.

| Pool share | Distribution | Decoded revert | Minimum at this quote |
|---|---|---|---|
| 50% | 50% EXPLICIT, matching book B | `LaunchLiquidityTooLow(600, 1500000000000000000000)` | $1,500 · 2.5 tBNB |
| 100% | None, control case | `LaunchLiquidityTooLow(600, 750000000000000000000)` | $750 · 1.25 tBNB |

The reader pins the Portal calls to one block number, checks the selector and quoted amount, and rounds the minimum up to a whole wei. A changed Portal rule, unusable salt, disabled quote, unknown error or unavailable RPC can make the check fail. Refresh requests a new snapshot. No cached floor is substituted.

## What the local fork established

The [Flap integration guide](https://docs.flap.sh/en/flap/v2/developers/pool-launch/build-on-pool-launch) describes testnet integration. We tested the custom factory path with the deployed Portal code on a local copy of BSC Testnet state. Feature flags alone cannot establish permission.

At fork block 151190578, test 12 checked both fresh factories before creating the launcher. Both multiplier getters returned `false, 10000`. The Portal registered the launcher, accepted the paired vault factory and settled 32 bids without an admin call. The pool opened at 3 tBNB for 500,000 tokens, matching 30 ticks per lot. No prior enabling was needed in this test. This does not establish live registration, UI listing or future access.

| Fork-only path | Observation |
|---|---|
| Book A, test 13 | `LaunchLiquidityTooLow(1380000000000000000000, 1500000000000000000000)` |
| Book C, test 14 | `LaunchLiquidityTooLow(600000000000000000000, 1500000000000000000000)` |
| Book B, test 12 | Recipient started with zero and received 50,000 tokens and a 0.6999 tBNB refund. The proof-bound relayer received 0.0001 tBNB. |
| Epochs 1 and 2 | Two more recipients started with zero and received 0.056999999999999999 and 0.057118540991310148 tBNB respectively. |

The three simulated recipients had no code at the initial checks and retained nonce zero. Foundry impersonated the relayer. No live sponsor paid gas. The fork uses synthetic accounts, time shifts and balances. Tests 01 and 10 additionally simulate a discounted multiplier. All 14 cases passed on Forge 1.11.0 and again on Forge 1.7.1 at fork block 151191684.

## Deployment readiness

The proofs profile uses solc 0.8.30 with one optimizer run. Runtime sizes were 17,412 bytes for Bid, 17,286 for Clearing, 17,286 for Claim and 17,287 for Dividend. Each is below 24,576 bytes. Each verifier also needs two linked libraries. The deployment script checks chain 97, Portal code, the predicted pair, both specification strings and verifier bindings. Its local dry run estimated 46,463,191 gas across the script. No transaction was broadcast.

Reproducing book B requires 32 deposits of 1 tBNB and a 0.005 tBNB salt lock fee, plus deployment and transaction gas. The pool quote comes from the deposits. The fork's trading helper separately starts each tax epoch with a 40 tBNB purchase and recycles proceeds. Those trades are test inputs, not a Portal minimum. A live run would require fresh proofs bound to controlled recipients and a separate relayer, an authorized signer, verified test balances and real elapsed time. Never fund public demo recipients or reuse demo secrets.

## Recheck without a wallet

With the web dependencies installed, run from the repository root.

```sh
npm --prefix web run test:live
npm --prefix web run verify:live
npm --prefix web run verify:live -- --require-deployed
```

The last command intentionally fails with the empty manifest. It requires six distinct addresses with creation receipts and exact matches for creation and runtime from the [Sourcify API](https://docs.sourcify.dev/docs/api/). It makes no assertion that an auction took place. The normal command and **Live check** use the same reader. The offline tests use synthetic receipts and mocked source records.

Only add confirmed public chain 97 data to [deployment97.json](../web/src/protocol/deployment97.json).

- Use the contract names `BidVerifier`, `ClearingVerifier`, `ClaimVerifier`, `DividendVerifier`, `ZeroBookLauncherFactory` and `ZeroBookVaultFactory` under `contracts`. Each value has an `address` and a deployment `txHash`.
- Under `transactions`, supply actual hashes for `newLauncher`, `settle`, `claim` and `claimDividend` as available. A claim needs the earlier launcher and settlement records. The panel only links to a launcher after the factory event and Portal registration agree.
- Receipt checks use direct calls, the expected target, decoded method and emitted events. For payouts the sender must equal the bound relayer and differ from the recipient. Balances and nonces compare the previous block with the receipt block. They cannot isolate other transfers within that block or establish exclusive ownership. A pruned node can leave history unavailable.
- Source status describes the record at that address. Independently compare the verified source with the intended revision before relying on a deployment. The reader never submits source for verification.
