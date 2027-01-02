# BSC Testnet Portal check

## Deployment record

On 2026-12-30 the [testnet deployer](https://testnet.bscscan.com/address/0x9CD74d534922F784e49771C1E7aaE0Efe37E293A) sent the 14 creation transactions prepared by [DeployTestnet.s.sol](../contracts/script/DeployTestnet.s.sol) at revision `3c1f11d`. The balance went from 0.1 to 0.0964259057 tBNB. Each receipt succeeded. All 14 Sourcify records returned `exact_match` for both creation and runtime code. Each verifier has its own pair of libraries.

| Contract | BSC Testnet address | Sourcify | Deployment transaction hash | Block |
|---|---|---|---|---:|
| Bid · RelationsLib | [`0x5ff66DF99f1f0B18Db5aF7930c7e5AB6f841FC05`](https://testnet.bscscan.com/address/0x5ff66DF99f1f0B18Db5aF7930c7e5AB6f841FC05) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x5ff66DF99f1f0B18Db5aF7930c7e5AB6f841FC05) | [`0xfafb3ad6603a369074df5436adb8b8578f14558023128c23d9be968e40a41488`](https://testnet.bscscan.com/tx/0xfafb3ad6603a369074df5436adb8b8578f14558023128c23d9be968e40a41488) | 151432163 |
| Bid · ZKTranscriptLib | [`0x4c695bFFEd661a2538EBdFEEe5DeF041f0f2A5A3`](https://testnet.bscscan.com/address/0x4c695bFFEd661a2538EBdFEEe5DeF041f0f2A5A3) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x4c695bFFEd661a2538EBdFEEe5DeF041f0f2A5A3) | [`0x57f63b3fe13eea73e075c7419c907aa5ebbdb3d4fda29b44f75ffc74d08bdd9c`](https://testnet.bscscan.com/tx/0x57f63b3fe13eea73e075c7419c907aa5ebbdb3d4fda29b44f75ffc74d08bdd9c) | 151432170 |
| BidVerifier | [`0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca`](https://testnet.bscscan.com/address/0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca) | [`0x86eecae20554951824d1bfb46733f5dede2a696dbdc341f3c4b0528fe9d56a4c`](https://testnet.bscscan.com/tx/0x86eecae20554951824d1bfb46733f5dede2a696dbdc341f3c4b0528fe9d56a4c) | 151432177 |
| Clearing · RelationsLib | [`0x630cf1EAA83368EE598C4DBa35C923D4b064441e`](https://testnet.bscscan.com/address/0x630cf1EAA83368EE598C4DBa35C923D4b064441e) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x630cf1EAA83368EE598C4DBa35C923D4b064441e) | [`0x3f9da50d28e42029fb45bdf5be9e27dd2d92b4050e0c5360285970be82a10b0c`](https://testnet.bscscan.com/tx/0x3f9da50d28e42029fb45bdf5be9e27dd2d92b4050e0c5360285970be82a10b0c) | 151432185 |
| Clearing · ZKTranscriptLib | [`0xCd29B0DbE14072269a28F3de926CF05D2362e17a`](https://testnet.bscscan.com/address/0xCd29B0DbE14072269a28F3de926CF05D2362e17a) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xCd29B0DbE14072269a28F3de926CF05D2362e17a) | [`0x68e4801932e78dc47e140bc674a128c3e4469632b5eb5d7c3006970394efd2b2`](https://testnet.bscscan.com/tx/0x68e4801932e78dc47e140bc674a128c3e4469632b5eb5d7c3006970394efd2b2) | 151432192 |
| ClearingVerifier | [`0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5`](https://testnet.bscscan.com/address/0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5) | [`0x7a090b71df9dc3ca5fa359599f95b33b2528b76c5e543eb00596743b47e7a112`](https://testnet.bscscan.com/tx/0x7a090b71df9dc3ca5fa359599f95b33b2528b76c5e543eb00596743b47e7a112) | 151432199 |
| Claim · RelationsLib | [`0xA1782d627843c119b8CE8E87d40eA8B5C4b7FB48`](https://testnet.bscscan.com/address/0xA1782d627843c119b8CE8E87d40eA8B5C4b7FB48) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xA1782d627843c119b8CE8E87d40eA8B5C4b7FB48) | [`0xee540365467ca76e92f8d44073368a45b3543d64c068b929a9d805810167a20a`](https://testnet.bscscan.com/tx/0xee540365467ca76e92f8d44073368a45b3543d64c068b929a9d805810167a20a) | 151432209 |
| Claim · ZKTranscriptLib | [`0xCB31C09583749FDeA9c19E5eB73A7e7AD4FC5152`](https://testnet.bscscan.com/address/0xCB31C09583749FDeA9c19E5eB73A7e7AD4FC5152) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xCB31C09583749FDeA9c19E5eB73A7e7AD4FC5152) | [`0x755b6f49328b0553907599e6c9139006b6874771de904b3f221aaa02394d6a25`](https://testnet.bscscan.com/tx/0x755b6f49328b0553907599e6c9139006b6874771de904b3f221aaa02394d6a25) | 151432216 |
| ClaimVerifier | [`0xC426aB595cf721CeA685e6D0Af129Ae3985d4943`](https://testnet.bscscan.com/address/0xC426aB595cf721CeA685e6D0Af129Ae3985d4943) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xC426aB595cf721CeA685e6D0Af129Ae3985d4943) | [`0x3d034441e367a3cd5ea569b38deb0bfeb894b3a5f4ae62b0fa4c641cad5a493b`](https://testnet.bscscan.com/tx/0x3d034441e367a3cd5ea569b38deb0bfeb894b3a5f4ae62b0fa4c641cad5a493b) | 151432224 |
| Dividend · RelationsLib | [`0x03aEDAAC5cFb820059783a8A8f575d71aDF0DDdf`](https://testnet.bscscan.com/address/0x03aEDAAC5cFb820059783a8A8f575d71aDF0DDdf) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x03aEDAAC5cFb820059783a8A8f575d71aDF0DDdf) | [`0x0b6cfa6edcc7844efa5664d44a151d735c78b34475dc21ba5e16db216792b69e`](https://testnet.bscscan.com/tx/0x0b6cfa6edcc7844efa5664d44a151d735c78b34475dc21ba5e16db216792b69e) | 151432232 |
| Dividend · ZKTranscriptLib | [`0x4C525A30456E0cAe9eCbBb37B881bdCb68492Afe`](https://testnet.bscscan.com/address/0x4C525A30456E0cAe9eCbBb37B881bdCb68492Afe) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x4C525A30456E0cAe9eCbBb37B881bdCb68492Afe) | [`0x45578faa02093e2dc019608ae6b29f5560760894a00e284af2d5cfa1e94c43e2`](https://testnet.bscscan.com/tx/0x45578faa02093e2dc019608ae6b29f5560760894a00e284af2d5cfa1e94c43e2) | 151432239 |
| DividendVerifier | [`0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2`](https://testnet.bscscan.com/address/0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2) | [`0x1280b52ca9855a337a275e94faa9662a300d5899e65d2d9198006eae0c2a5cbd`](https://testnet.bscscan.com/tx/0x1280b52ca9855a337a275e94faa9662a300d5899e65d2d9198006eae0c2a5cbd) | 151432247 |
| ZeroBookVaultFactory | [`0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9`](https://testnet.bscscan.com/address/0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9) | [`0x70ceb9fa5443edbaab00948b2dc9aebb06ffaa75878ea6b4bd24c0be36f608fa`](https://testnet.bscscan.com/tx/0x70ceb9fa5443edbaab00948b2dc9aebb06ffaa75878ea6b4bd24c0be36f608fa) | 151432255 |
| ZeroBookLauncherFactory | [`0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A`](https://testnet.bscscan.com/address/0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A) | [`0xcd0e45593c59a962b830dde8526390992134e5355ade85acfadfa9589ddb6f67`](https://testnet.bscscan.com/tx/0xcd0e45593c59a962b830dde8526390992134e5355ade85acfadfa9589ddb6f67) | 151432264 |

### Live checks and limits

At [block 151475687](https://testnet.bscscan.com/block/151475687) the strict check confirmed all six creation receipts, nonempty code and exact source matches. The factory references point to one another and the launcher factory references the four verifiers in the expected order. The Portal returned `enabled=false` and `10000` bps for both `lf-v1` and `pl-v1`. The 50% pool threshold was 2.5 tBNB.

At [block 151475710](https://testnet.bscscan.com/block/151475710) on 2026-12-30 at 10:16:22 UTC, [verify:proofs](../scripts/verify-proofs.mjs) called the four deployed contracts with [book B](../contracts/test/fixtures/B.json). Each negative control flipped one bit in byte 100 of the proof with public inputs unchanged.

| Verifier | Sample | Original | Modified |
|---|---|---|---|
| Bid | `bids[0]` | true | revert |
| Clearing | `clearing` | true | revert |
| Claim | `winner` | true | revert |
| Dividend | `first` | true | revert |

These were read-only `eth_call` checks. Only the contracts and libraries were deployed. Portal issuance, relayed token claims and dividends remain fork-only. Book B needs 32 tBNB in deposits and a one-day bidding window.

## What the public RPC established

At [block 151190649](https://testnet.bscscan.com/block/151190649) on 2026-12-28 at 22:34:00 UTC, chain 97 returned 2,787 bytes of runtime code for the [Pool Launch Portal](https://testnet.bscscan.com/address/0x000042108465206185A077Edc3F3fd2b49060000). The Portal reported v1.3.0, feature flags 0, a 0.005 tBNB salt lock fee and an enabled native quote of $600 per tBNB.

Two `eth_call` simulations of `launchTaxTokenV2` each offer 1 wei. The calls use the default fee path with a deflation slot to isolate the distribution rule. They do not invoke the ZeroBook vault. Each call is expected to revert with selector `0xa32ef056`. The two arguments are the quoted value and required value in USD scaled by 10¹⁸.

| Pool share | Distribution | Decoded revert | Minimum at this quote |
|---|---|---|---|
| 50% | 50% EXPLICIT, matching book B | `LaunchLiquidityTooLow(600, 1500000000000000000000)` | $1,500 · 2.5 tBNB |
| 100% | None, control case | `LaunchLiquidityTooLow(600, 750000000000000000000)` | $750 · 1.25 tBNB |

The reader pins the Portal calls to one block number, checks the selector and quoted amount, and rounds the minimum up to a whole wei. A changed Portal rule, unusable salt, disabled quote, unknown error or unavailable RPC can make the check fail. Refresh requests a new snapshot. No cached floor is substituted.

## Evidence for judges

The public BSC Testnet (chain 97) holds the deployed factories and verifiers; its proof checks below are read-only calls. The full auction ran only on a local fork of BSC Testnet. All 14 deployed contracts were rechecked on Sourcify on December 31, 2026 and reported `exact_match` for creation and runtime code.

| Claim | Public BSC Testnet | Local BSC Testnet fork | CI |
|---|---|---|---|
| **Sealed bids** | BidVerifier [`0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca`](https://testnet.bscscan.com/address/0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca) ([Sourcify](https://repo.sourcify.dev/97/0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca))<br>Read-only replay accepts a valid encrypted-bid proof and reverts on a modified one: `npm --prefix web run verify:proofs`. | [`test_12_defaultFullJourney`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L304): 32 bids each deposit 1 tBNB and store their commitments.<br>[`test_11_bidRejections`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L526): wrong deposit, modified proof, duplicate commitment, excess bids and bids after closing revert. | [CI run](https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582) |
| **Uniform clearing price** | ClearingVerifier [`0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5`](https://testnet.bscscan.com/address/0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5) ([Sourcify](https://repo.sourcify.dev/97/0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5))<br>Read-only replay of the Book B clearing proof: `npm --prefix web run verify:proofs`. | [`test_12_defaultFullJourney`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L304): Book B clears at 30 ticks (0.030 tBNB per 5,000-token lot).<br>[`test_02_forgedClearingProofReverts`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L406), [`test_03_omittedBidReverts`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L413) and [`test_04_wrongPriceOrRaisedReverts`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L420): forged, incomplete or altered settlements revert. | [CI run](https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582) |
| **Portal launch at the clearing price** | No public Portal launch. ZeroBookLauncherFactory [`0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A`](https://testnet.bscscan.com/address/0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A) ([Sourcify](https://repo.sourcify.dev/97/0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A)) is deployed and points to the official [Portal `0x000042108465206185A077Edc3F3fd2b49060000`](https://testnet.bscscan.com/address/0x000042108465206185A077Edc3F3fd2b49060000): `npm --prefix web run verify:live -- --require-deployed`. | [`test_12_defaultFullJourney`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L304): launches through the official Portal code under default settings, without admin enablement. The PancakeSwap V2 pool opens at 3 tBNB / 500,000 tokens, equal to the clearing price.<br>[`test_13_defaultFloorA`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L310) and [`test_14_defaultFloorC`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L323): launches below the default 2.5 tBNB floor revert. | [CI run](https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582) |
| **Relayed claims** | ClaimVerifier [`0xC426aB595cf721CeA685e6D0Af129Ae3985d4943`](https://testnet.bscscan.com/address/0xC426aB595cf721CeA685e6D0Af129Ae3985d4943) ([Sourcify](https://repo.sourcify.dev/97/0xC426aB595cf721CeA685e6D0Af129Ae3985d4943))<br>Read-only claim-proof replay: `npm --prefix web run verify:proofs`. No public token or refund claim. | [`test_12_defaultFullJourney`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L304): a separate relayer sends a winner 50,000 tokens and a refund at a fresh address; a losing bidder receives the full 1 tBNB refund.<br>[`test_05_doubleClaimReverts`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L432) and [`test_07_claimRecipientFrontrunReverts`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L451): repeated claims and a changed recipient revert.<br>[`test_09_timeoutRefund`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L506): depositors recover their deposits after a timeout. | [CI run](https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582) |
| **Private dividend allocation** | DividendVerifier [`0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2`](https://testnet.bscscan.com/address/0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2) ([Sourcify](https://repo.sourcify.dev/97/0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2))<br>ZeroBookVaultFactory [`0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9`](https://testnet.bscscan.com/address/0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9) ([Sourcify](https://repo.sourcify.dev/97/0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9))<br>Read-only dividend-proof replay: `npm --prefix web run verify:proofs`. No public dividend distribution. | [`test_12_defaultFullJourney`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L304): trades in the fork pool generate trading tax; in each of two epochs, 90% goes to the winners' pot, and a relayed proof pays 1/10 of that pot to a fresh recipient, with distinct epoch nullifiers.<br>[`test_06_doubleDividendSameEpochReverts`](../contracts/test/ZeroBook.BSCTest.fork.t.sol#L441): a second dividend claim in the same epoch reverts. | [CI run](https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582) |
| **Verifier accept/reject** | All four deployed verifiers listed above. At [block 151629446](https://testnet.bscscan.com/block/151629446) on December 31, 2026, read-only calls returned true for all four original Book B proofs and reverted for all four proofs with one changed bit: `npm --prefix web run verify:proofs`. See the [deployment record](PORTAL_CHECK.md#deployment-record). | The fork tests named above use the same verifier contracts to reject invalid bids, settlements and claims.<br>[Offline contract tests](../contracts/test/Offline.t.sol#L11), which run locally without a fork: all four proof types accept original proofs and reject modified proofs. | [CI run](https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582) |

The [successful CI run on commit `341b8df`](https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582) passed 24/24 circuit tests, 7/7 offline contract tests and 14/14 fork tests, with no skips. CI runs the circuit, contract, fork and web build checks; the live read-only checks above run separately. The fork tests deploy their own fresh copies of the ZeroBook contracts against the official Portal and PancakeSwap V2 code. They use synthetic accounts and balances, advance simulated time, and impersonate the relayer; they do not send public transactions.

**Why the Portal launch is fork-only:** Flap Portal requires the initial pool to meet a minimum value. For ZeroBook's 50% pool this was 2.5 tBNB when read on December 31, 2026. Our reproducible Book B auction places 3 tBNB in the pool and requires 32 deposits of 1 tBNB, plus the 0.005 tBNB salt-lock fee, and a one-day bidding period. The deployment wallet had about 0.096 tBNB after deploying the contracts, so we did not run a public Portal launch. The fork supplies simulated test balances and advances the clock locally.

**Reproduce all fork tests in one command:** install Foundry 1.7.1 and Node 22 or 24, clone the repository with `git clone --recurse-submodules https://github.com/mumuAP/zerobook-flap.git`, and run this from the repository root in a POSIX shell. No wallet or funds are needed.

```sh
git submodule update --init && (cd contracts && FOUNDRY_PROFILE=proofs forge build && node link.mjs) && BSC_TESTNET_RPC_URL=https://bsc-testnet-rpc.publicnode.com forge test --root contracts --match-contract ZeroBookFork -vv
```

After that initial build, rerun the main positive assertions with the single default journey:

```sh
BSC_TESTNET_RPC_URL=https://bsc-testnet-rpc.publicnode.com forge test --root contracts --match-contract ZeroBookFork --match-test test_12_defaultFullJourney -vv
```

The historical run reported `14 passed`. The current fork suite should report `21 passed; 0 failed; 0 skipped`. If the RPC fails, use another public BSC Testnet RPC listed in the [CI workflow](../.github/workflows/ci.yml). `BSC_TESTNET_RPC_URL` must be set, otherwise the fork tests skip. To repeat the public read-only checks, run `npm ci --prefix web` and then the two verification commands in the table.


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

## Deployment settings

The proofs profile uses solc 0.8.30 with one optimizer run. Runtime sizes were 17,412 bytes for Bid, 17,286 for Clearing, 17,286 for Claim and 17,287 for Dividend. Each is below 24,576 bytes. Each verifier also needs two linked libraries. The deployment script checks chain 97, Portal code, the predicted pair, both specification strings and verifier bindings. The funded dry run estimated 46,463,222 gas. Fourteen successful creations used 35,740,943 gas at 0.1 gwei. No auction transaction was sent.

Reproducing book B requires 32 deposits of 1 tBNB and a 0.005 tBNB salt lock fee, plus deployment and transaction gas. The pool quote comes from the deposits. The fork's trading helper separately starts each tax epoch with a 40 tBNB purchase and recycles proceeds. Those trades are test inputs, not a Portal minimum. A live run would require fresh proofs bound to controlled recipients and a separate relayer, an authorized signer, verified test balances and real elapsed time. Never fund public demo recipients or reuse demo secrets.

## Recheck without a wallet

With the web dependencies installed, run from the repository root.

```sh
npm --prefix web run test:live
npm --prefix web run verify:live
npm --prefix web run verify:live -- --require-deployed
npm --prefix web run verify:proofs
```

The strict command checks both factory specifications, mutual pairing, the four verifier bindings and current Portal multipliers. It requires six distinct addresses with creation receipts and exact matches for creation and runtime from the [Sourcify API](https://docs.sourcify.dev/docs/api/). It makes no assertion that an auction took place. The normal command and **Live check** use the same reader. The offline tests use synthetic receipts and mocked source records.

Only add confirmed public chain 97 data to [deployment97.json](../web/src/protocol/deployment97.json).

- Use the contract names `BidVerifier`, `ClearingVerifier`, `ClaimVerifier`, `DividendVerifier`, `ZeroBookLauncherFactory` and `ZeroBookVaultFactory` under `contracts`. Each value has an `address` and a deployment `txHash`.
- Under `transactions`, supply actual hashes for `newLauncher`, `settle`, `claim` and `claimDividend` as available. A claim needs the earlier launcher and settlement records. The panel only links to a launcher after the factory event and Portal registration agree.
- Receipt checks use direct calls, the expected target, decoded method and emitted events. For payouts the sender must equal the bound relayer and differ from the recipient. Balances and nonces compare the previous block with the receipt block. They cannot isolate other transfers within that block or establish exclusive ownership. A pruned node can leave history unavailable.
- Source status describes the record at that address. Independently compare the verified source with the intended revision before relying on a deployment. The reader never submits source for verification.
