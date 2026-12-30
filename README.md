# ZeroBook Launch

[![CI](https://github.com/mumuAP/zerobook-flap/actions/workflows/ci.yml/badge.svg)](https://github.com/mumuAP/zerobook-flap/actions/workflows/ci.yml)
[Live demo](https://mumuap.github.io/zerobook-flap/) · [Demo video](https://mumuap.github.io/zerobook-flap/demo-v2.mp4) · [Original demo video](https://mumuap.github.io/zerobook-flap/demo.mp4) · [Step by step](https://mumuap.github.io/zerobook-flap/?demo=step) · [Autoplay](https://mumuap.github.io/zerobook-flap/?demo=auto) · [Test evidence](docs/TEST_RESULTS.md)

A sealed Flap auction proves a single price and uses that same price for the opening pool, with proof-based claims and epoch dividends.

**Flap integration implemented**

- `encodeCreator` carries creator attribution into the atomic pool launch.
- The paired launcher and vault factories report `lf-v1` and `pl-v1` via `factorySpecVersion()`.
- `IVaultSchemas` supplies launcher and vault field definitions, including `launcherDataSchema()`. `ILauncherDescription.description()` exposes the launch description.
- Built-in ZK relaying binds the recipient, `relayer`, `relayer_fee` and chain ID. A separate sender can sponsor gas for token refunds and dividend claims.

## BSC Testnet deployment · Chain 97

**14 contracts are deployed on the public BSC Testnet: two factories, four UltraHonk verifiers and eight linked libraries.** Both factories remain in their default Portal state, `enabled=false` with multiplier 10,000 bps. Sourcify reports `exact_match` for both creation and runtime code on all 14. [All 14 receipts and proof checks](docs/PORTAL_CHECK.md#deployment-record).

**Auction scope** · Portal issuance, relayed claims and dividends ran only on a local fork. Book B requires 32 deposits of 1 tBNB and a one-day bidding period. No token was issued on the public testnet.

Run `npm --prefix web run verify:live -- --require-deployed` to check receipts, code, factory pairing, verifier bindings, Portal settings and source matches. Run `npm --prefix web run verify:proofs` to replay four proofs using read-only calls. Open **Live check** on the [hosted demo](https://mumuap.github.io/zerobook-flap/) to read these deployments directly in your browser, without a wallet.

| Contract | BSC Testnet address | Sourcify | Deployment transaction hash | Block |
|---|---|---|---|---:|
| ZeroBookLauncherFactory | [`0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A`](https://testnet.bscscan.com/address/0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x97c568a1FAcfEC56a073EF4234F11dCbB99d3D9A) | [`0xcd0e45593c59a962b830dde8526390992134e5355ade85acfadfa9589ddb6f67`](https://testnet.bscscan.com/tx/0xcd0e45593c59a962b830dde8526390992134e5355ade85acfadfa9589ddb6f67) | 151432264 |
| ZeroBookVaultFactory | [`0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9`](https://testnet.bscscan.com/address/0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9) | [exact_match](https://sourcify.dev/server/v2/contract/97/0x9ac7D09eA203C70af6D67A45E33Ca3BAd0df60b9) | [`0x70ceb9fa5443edbaab00948b2dc9aebb06ffaa75878ea6b4bd24c0be36f608fa`](https://testnet.bscscan.com/tx/0x70ceb9fa5443edbaab00948b2dc9aebb06ffaa75878ea6b4bd24c0be36f608fa) | 151432255 |
| BidVerifier | [`0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca`](https://testnet.bscscan.com/address/0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xF0B8520b579fAC8eFF371Ab4447B35AA0A2369Ca) | [`0x86eecae20554951824d1bfb46733f5dede2a696dbdc341f3c4b0528fe9d56a4c`](https://testnet.bscscan.com/tx/0x86eecae20554951824d1bfb46733f5dede2a696dbdc341f3c4b0528fe9d56a4c) | 151432177 |
| ClearingVerifier | [`0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5`](https://testnet.bscscan.com/address/0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xca435780794E0C1a22D3B9E1fb5FAC559Da6a7e5) | [`0x7a090b71df9dc3ca5fa359599f95b33b2528b76c5e543eb00596743b47e7a112`](https://testnet.bscscan.com/tx/0x7a090b71df9dc3ca5fa359599f95b33b2528b76c5e543eb00596743b47e7a112) | 151432199 |
| ClaimVerifier | [`0xC426aB595cf721CeA685e6D0Af129Ae3985d4943`](https://testnet.bscscan.com/address/0xC426aB595cf721CeA685e6D0Af129Ae3985d4943) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xC426aB595cf721CeA685e6D0Af129Ae3985d4943) | [`0x3d034441e367a3cd5ea569b38deb0bfeb894b3a5f4ae62b0fa4c641cad5a493b`](https://testnet.bscscan.com/tx/0x3d034441e367a3cd5ea569b38deb0bfeb894b3a5f4ae62b0fa4c641cad5a493b) | 151432224 |
| DividendVerifier | [`0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2`](https://testnet.bscscan.com/address/0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2) | [exact_match](https://sourcify.dev/server/v2/contract/97/0xeda6FdFBD53f0536E29e6C2E49413786228E8ed2) | [`0x1280b52ca9855a337a275e94faa9662a300d5899e65d2d9198006eae0c2a5cbd`](https://testnet.bscscan.com/tx/0x1280b52ca9855a337a275e94faa9662a300d5899e65d2d9198006eae0c2a5cbd) | 151432247 |

## Why ZeroBook Beats Standard Commit-Reveal

| What becomes public | Standard commit-reveal | ZeroBook |
|---|---|---|
| Demand | Reveals link individual prices and sizes to bidding wallets. Observers can rebuild the revealed curve. | Equal deposits and ciphertexts remain on record. A proof checks the book and publishes one price, totals and an allocation root. |
| Collection | Same-wallet claims can directly tie a payout to a bid. | A proof authorizes a fresh recipient. A relayer can submit the claim and pay gas. |

Participation, amounts, recipients and timing remain visible. The operator can read orders. The demo intentionally uses publicly reproducible key material.

![Two views of the same auction](screenshots/01-overview.png)

## Try it

Use **Seal bid**, keep the suggested order and press **Encrypt & prove**. Change one ciphertext word with **Tamper**. In **Clear & launch**, verify the reference proof and then select **Re-prove live**. A newly generated note changes the book even at the same limit and size. For the remaining steps, claim slot 32 and generate each epoch proof. Use 1–6 or the arrow keys in presenter mode. Reset discards local notes.

The browser runs real Noir witnesses, Grumpkin encryption and decryption, and UltraHonk proofs in a single worker. The browser ledger, addresses and transfers are simulations. The public demo seed is intentionally reproducible. The demo never connects a wallet or submits transactions. Live check reads the public deployments separately. The real Portal, token, PancakeSwap V2 pool, swaps and fee dispatch run in a separate Foundry fork.

## How it works

A public reveal can expose a complete demand curve. Here, bidders submit ciphertexts once and lock equal deposits. A budget proof binds the order, its commitment and the operator key. The operator decrypts orders and proves the entire padded book. Anyone may submit that proof.

```mermaid
flowchart LR
  A[Uniform deposits and sealed bids] --> B[Clearing proof over 32 slots]
  B --> C[Atomic launchTaxTokenV2]
  C --> D[Token and refund claim]
  C --> E[PancakeSwap V2 trades]
  E --> F[ZeroBookVault epochs]
  F --> G[Dividend proofs]
  A --> H[Timeout refunds if unsettled]
```

All demand above the clearing price fills first. At the margin, each order receives its pro-rata share rounded down. In an undersubscribed book the reserve price applies. Empty leaves are zero. The launcher retains sold lots for claims and burns any excess distribution. Depositors can withdraw after a settlement timeout or cancellation.

### Integration

The Portal creates a launcher through the paired `lf-v1` factory. During settlement, a VAULT fee slot asks the paired `pl-v1` factory for a vault before token creation. It checks launcher provenance, the active launch, native quote and the 8,000 bps share. The other 2,000 bps go to LP. Buy and sell tax rates are 3% and 5%. Each epoch gives winners 90% of recognized revenue, with the rest accruing to the creator. The factories deliberately freeze beacon upgrades.

Book B sells 100 lots of 5,000 tokens at 30 ticks. Each tick is 0.001 tBNB. Pool quote / pool tokens = 3 / 500,000 = 0.000006 tBNB per token. This matches 0.030 / 5,000. The equality concerns the initial reserve ratio only.

**Default floor.** At [block 151190649](https://testnet.bscscan.com/block/151190649), the Portal quoted $600 per tBNB. The 50% pool used by ZeroBook required $1,500 (2.5 tBNB), consistent with block 149550481. A 100% pool required $750 (1.25 tBNB). The 1 wei probe for the 50% pool returned `0xa32ef056` · `LaunchLiquidityTooLow(600, 1500000000000000000000)`. This is an intentional read-only failure.

**Factory access.** On a local fork of block 151190578, both fresh factories reported `enabled=false` and 10,000 bps. Test 12 ran `newLauncher` and settled book B at 3 tBNB without admin enablement. Tests 13 and 14 rejected books A and C at the default floor. Tests 01 and 10 simulate a 50% multiplier through a privileged call confined to the fork. This supports permissionless use under the tested BSC Testnet rules. At [block 151432678](https://testnet.bscscan.com/block/151432678), both deployed factories returned `enabled=false` and `10000 bps`. No admin action or live issuance was attempted.

[Flap integration guide](https://docs.flap.sh/en/flap/v2/developers/pool-launch/build-on-pool-launch) · [Address registry](https://docs.flap.sh/en/flap/v2/developers/deployed-contract-addresses) · [Pinned reference](https://github.com/flap-sh/FlapPoolLaunchVaultExample/tree/29334f689774f6b3a39720b3fc802ab0d6a61718)

Future Flap UI routes are `/create/launcher?chain=bnb-testnet&factory=<FACTORY>`, `/launcher/{addr}` and `/bnb-testnet/{token}/taxinfo`.

| BSC Testnet reference | Address |
|---|---|
| Pool Launch Portal | `0x000042108465206185A077Edc3F3fd2b49060000` |
| ProxyAdmin | `0x0000Ed588dfc01749C20bA69b5f8c77d706E0000` |
| Direct tax implementation | `0x7777c57ff7dc441c1715b2e36fa581c48B782222` |
| AllocationStrategy | `0x000051353ef814E4779B692cb2Bb3A6Cb3710000` |
| TokenDockRouter | `0x000048E888aBf09f690a952E1b386b2D031a0000` |
| OpenTokenDock | `0x0000E34C74b9eC7b52F35528249Aa9C4AdE00000` |
| VerifiedTokenDock | `0x00004B06D90Df7a39491264744BF187D90Df0000` |
| TaxTokenHelper | `0xD64441e5FcD02D342B8cf6eBA10Ef6E40d0dA90f` |
| Guardian | `0x00004d58290854c5E9880F4b5B1993c6Ad8b0000` |
| WBNB | `0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd` |
| V2 router | `0xc9D63ddCB9549578057EAB6A83a543DdFEE2b8c3` |

### Circuit measurements

| Circuit | Gates | Inputs | Node ms | Chrome ms | Proof bytes | Verifier bytes | Verification gas |
|---|---:|---:|---:|---:|---:|---:|---:|
| bid_validity | 4855 | 11 | 1032 | 1119 | 7616 | 17412 | 2295549 |
| clearing | 21194 | 41 | 3028 | 3590 | 8384 | 17286 | 2463378 |
| claim | 3891 | 8 | 654 | 713 | 7232 | 17286 | 2229605 |
| dividend | 3967 | 9 | 680 | 677 | 7232 | 17287 | 2231062 |

These are individual local samples. Node uses book B. Browser timing includes witness generation, with local verification also included in the clearing timer. Verification gas uses A fixtures and excludes deployment. Each verifier also depends on two linked libraries. [Proof ABI and domains](docs/PUBLIC_INPUTS.md).

## Reproduce

Use Node 22 or 24 and Forge on PATH. Install Chrome for the optional browser test. A network connection is needed for the CRS, compilers and fork. Commands below start at the repository root in a POSIX shell. Node scripts also work on Windows.

```sh
git submodule update --init
npm ci --prefix circuits
npm ci --prefix web
npm --prefix web run test:live
npm --prefix web run verify:live
npm --prefix circuits run smoke
npm --prefix circuits run check
npm --prefix circuits test
cd contracts
FOUNDRY_PROFILE=proofs forge build --sizes
node link.mjs
forge build --sizes --skip test script
forge test --match-contract Offline -vv
BSC_TESTNET_RPC_URL=https://bsc-testnet-rpc.publicnode.com forge test --match-contract ZeroBookFork -vv
cd ../web
npm run build
node check.mjs
npm run preview
```

The compiler wrapper normalizes Windows paths. No WSL or native prover is required. To intentionally regenerate artifacts and randomized fixture proofs, run `npm --prefix circuits run build` and then `npm --prefix circuits run fixtures`. Both web and Solidity tests consume the generated copies. Re-run both Foundry build profiles after changing verifiers.

## Privacy and next steps

The operator knows the orders. A public observer still sees participation, amounts, times and recipients. The encrypted note carries a tag so the operator does not receive the claim secret. The demo derives all test notes locally. Live use would require reliable private witness delivery, fresh keys, protection against copied orders and independent review. Explore threshold decryption and fixed-size claims. [Threat model](docs/THREAT_MODEL.md) · [Video script](docs/VIDEO_SCRIPT.md) · [Draft submission](docs/SUBMISSION_COPY.md)

## Licensing

| Component | License |
|---|---|
| Original code | [MIT](LICENSE) |
| Flap interfaces, bases and adapted examples, flap-sh 29334f6 | MIT per upstream source headers |
| Generated Solidity and verifier libraries, Aztec | Apache-2.0 |
| noir_js and noir_wasm | MIT OR Apache-2.0 |
| bb.js | MIT per npm metadata |
| ethers | MIT |
| forge-std | MIT OR Apache-2.0 |
| OpenZeppelin, solady, React and Vite | MIT |
| TypeScript and Playwright | Apache-2.0 |
