# Test results · 2026-12-20

Local Windows NT 10.0.26300, Node 24.16.0, npm 11.13.0, Git 2.56.0.windows.3 and GitHub CLI 2.106.1. No WSL, nargo or native bb. Noir JS and WASM 1.0.0, bb.js 5.3.0 with one WASM thread and the EVM verifier target. Paths in excerpts are relative. Test outputs are samples and will vary.

## Smoke

`npm --prefix circuits run smoke` with Forge 1.11.0 and solc 0.8.30. The test also rejects a flipped proof byte and a changed clearing price. The earlier Forge 1.7.1 run measured 7,191 ms and 2,516,679 gas. The number of gates is the EVM ZK count from acirGetCircuitSizes, not the padded domain size.

```text
> smoke
> node scripts/smoke.mjs

Compiling at circuits/spike_clearing/src/main.nr
Dependencies:
Adding source circuits/spike_clearing/src/main.nr
Noir 1.0.0+275d3ab1a5c916c6ea73e8d6b943f685f574500c
{ gates: 48065, dyadic: 65536 }
Generated proof for circuit with 37 public inputs and 274 fields.
{
  raised: 2300,
  witnessMs: 188,
  proveMs: 7960,
  bytes: 8768,
  inputs: 37,
  verified: true
}
Compiling 2 files with Solc 0.8.30
Solc 0.8.30 finished in 1.64s
Compiler run successful!

Ran 1 test for test/Smoke.t.sol:SmokeTest
[PASS] testSmoke() (gas: 6957445)
Logs:
  Verifier bytes: 17601
  Verify gas: 2517852

Suite result: ok. 1 passed; 0 failed; 0 skipped; finished in 15.34ms (14.18ms CPU time)

Ran 1 test suite in 17.05ms (15.34ms CPU time): 1 tests passed, 0 failed, 0 skipped (1 total tests)
```

## Compile and regenerate

`npm --prefix circuits run build` and `npm --prefix circuits run check` completed. The check compares full stripped artifacts in both locations and regenerated verifier source. Each verifier uses its own linked libraries. Artifact file maps are removed to avoid publishing local paths.

```text
Compiling at circuits/helpers/keygen/src/main.nr
Compiling at circuits/helpers/encrypt/src/main.nr
Compiling at circuits/helpers/decrypt/src/main.nr
Compiling at circuits/helpers/hashes/src/main.nr
Compiling at circuits/bid_validity/src/main.nr
bid_validity 4855 gates
Compiling at circuits/clearing/src/main.nr
clearing 21194 gates
Compiling at circuits/claim/src/main.nr
claim 3891 gates
Compiling at circuits/dividend/src/main.nr
dividend 3967 gates
```

`npm --prefix circuits run fixtures` produced A, B and C. After discovering the new floor, `npm --prefix circuits run fixtures -- B` refreshed B with a 30-tick marginal price. Final summaries show price, sold lots, raised ticks, then witness and proof milliseconds, proof bytes and field count for bid, clearing, claim and first dividend.

```text
A 23 100 2300 [
  [ 1008, 7616, 11 ],
  [ 2096, 8384, 41 ],
  [ 462, 7232, 8 ],
  [ 474, 7232, 9 ]
]
B 30 100 3000 [
  [ 1032, 7616, 11 ],
  [ 3028, 8384, 41 ],
  [ 654, 7232, 8 ],
  [ 680, 7232, 9 ]
]
C 10 100 1000 [
  [ 827, 7616, 11 ],
  [ 2994, 8384, 41 ],
  [ 672, 7232, 8 ],
  [ 654, 7232, 9 ]
]
```

## JavaScript

```text
> test
> node --test

✔ demo parameters agree with Solidity fixtures (4.7262ms)
✔ ABI order matches browser labels (2.2415ms)
✔ Poseidon2 sponge lengths 2..5 (5.227ms)
✔ bid_validity witness and proof (277.3233ms)
✔ clearing witness and proof (883.4819ms)
✔ claim witness and proof (106.1109ms)
✔ dividend witness and proof (110.8757ms)
✔ A: 32 decryptions and uniform clearing (0.2549ms)
✔ B: marginal fills (74.3916ms)
✔ reserve and empty slots (58.0376ms)
✔ over budget (5.672ms)
✔ bad ciphertext (10.8563ms)
✔ omitted opening (62.0113ms)
✔ duplicate tag (68.8621ms)
✔ wrong P 22 (58.9929ms)
✔ wrong P 24 (30.5664ms)
✔ mutated settlement input 38 (693.9901ms)
✔ mutated settlement input 40 (715.4796ms)
✔ wrong path (1.9376ms)
✔ wrong nullifier (1.6877ms)
✔ tag cannot replace secret (2.0107ms)
✔ zero allocation dividend (1.8804ms)
✔ epoch separation (0.1964ms)
✔ fresh recipient binding (118.6292ms)
ℹ tests 24
ℹ suites 0
ℹ pass 24
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4321.9811
```

## Contracts and linked libraries

Forge 1.7.1 from the official npm Windows distribution was used for the following tests. The GitHub archive for 1.11.0 finished later. Run the proofs profile with solc 0.8.30 (the generated source requires ^0.8.27), then `node link.mjs`, then the default profile with solc 0.8.26. The loader deploys the two libraries for each verifier and patches their addresses using compiler link references. Runtime size is the first numeric column. The remaining columns are initcode, runtime margin and initcode margin in bytes.

```text
FOUNDRY_PROFILE=proofs forge build --sizes
| BidVerifier                                              | 17,412           | 17,739            | 7,164              | 31,413              |
| ClaimVerifier                                            | 17,286           | 17,613            | 7,290              | 31,539              |
| ClearingVerifier                                         | 17,286           | 17,613            | 7,290              | 31,539              |
| DividendVerifier                                         | 17,287           | 17,614            | 7,289              | 31,538              |
| RelationsLib (src/verifiers/BidVerifier.sol)             | 7,970            | 8,022             | 16,606             | 41,130              |
| RelationsLib (src/verifiers/ClaimVerifier.sol)           | 7,970            | 8,022             | 16,606             | 41,130              |
| RelationsLib (src/verifiers/ClearingVerifier.sol)        | 7,970            | 8,022             | 16,606             | 41,130              |
| RelationsLib (src/verifiers/DividendVerifier.sol)        | 7,970            | 8,022             | 16,606             | 41,130              |
| ZKTranscriptLib (src/verifiers/BidVerifier.sol)          | 6,108            | 6,160             | 18,468             | 42,992              |
| ZKTranscriptLib (src/verifiers/ClaimVerifier.sol)        | 6,108            | 6,160             | 18,468             | 42,992              |
| ZKTranscriptLib (src/verifiers/ClearingVerifier.sol)     | 6,108            | 6,160             | 18,468             | 42,992              |
| ZKTranscriptLib (src/verifiers/DividendVerifier.sol)     | 6,108            | 6,160             | 18,468             | 42,992              |
forge build --sizes --skip test script
| ZeroBookLauncher        | 11,995           | 12,187            | 12,581             | 36,965              |
| ZeroBookLauncherFactory | 6,648            | 20,329            | 17,928             | 28,823              |
| ZeroBookTypes           | 57               | 85                | 24,519             | 49,067              |
| ZeroBookVault           | 7,891            | 8,083             | 16,685             | 41,069              |
| ZeroBookVaultFactory    | 6,711            | 15,981            | 17,865             | 33,171              |
```

The frozen upgrade hooks have compiler mutability suggestions. Generated source also emits lint suggestions. Neither deploy script nor a transaction broadcast was executed.

## Offline

`forge test --offline --match-contract Offline -vv`. Named log values measure a single verifier call. Whole test gas includes fixture parsing and negative cases.

```text
Compiling 1 files with Solc 0.8.26
Solc 0.8.26 finished in 5.14s
Compiler run successful!

Ran 7 tests for test/Offline.t.sol:Offline
[PASS] testFuzz_accounting(uint64,uint64,uint64) (runs: 256, μ: 5856, ~: 5856)
[PASS] test_bid() (gas: 56005087)
Logs:
  .bids[0]: 2295549

[PASS] test_claim() (gas: 54533033)
Logs:
  .winner: 2229605

[PASS] test_clearing() (gas: 71708644)
Logs:
  .clearing: 2463378

[PASS] test_dividend() (gas: 54950183)
Logs:
  .first: 2231062

[PASS] test_invalidConfig() (gas: 49085689)
[PASS] test_order() (gas: 383469041)
Logs:
  .marginal: 2229605

Suite result: ok. 7 passed; 0 failed; 0 skipped; finished in 837.53ms (1.73s CPU time)

Ran 1 test suite in 841.71ms (837.53ms CPU time): 7 tests passed, 0 failed, 0 skipped (7 total tests)
```

## Real testnet state in a local fork

`BSC_TESTNET_RPC_URL=https://bsc-testnet-rpc.publicnode.com forge test --match-contract ZeroBookFork -vv`. Latest block at the time of the successful run. No state was sent back. Portal views read via cast returned version v1.3.0, salt fee 5000000000000000 wei and an enabled native quote priced at 600000000000000000000. Tests use fixed local balances. Action gas is measured around calls and includes some test harness work. Lines after expected reverts are not successful launch costs.

The first attempt at block 149549025 returned selector `0xa32ef056` for `LaunchLiquidityTooLow(uint256,uint256)` with (1380e18, 1500e18) for A and (600e18, 1500e18) for C. Tests 13 and 14 check both exact payloads. Tests 01 and 10 simulate a local 5,000 bps multiplier. No external settings changed. Test 12 uses the default and proves B launches. The trader completes at least two sell rounds per epoch before dispatch so an old LP balance cannot short-circuit the loop.

The primary https://bsc-testnet-dataseed.bnbchain.org and alternate https://data-seed-prebsc-1-s1.bnbchain.org:8545 intermittently returned `-32000: missing trie node` on fork reads. Their incomplete runs are excluded from the pass count. No assertion was bypassed.

```text
No files changed, compilation skipped

Ran 14 tests for test/ZeroBook.BSCTest.fork.t.sol:ZeroBookFork
[PASS] test_01_fullJourney() (gas: 448746629)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  LOCAL ONLY: 50% factory floor
  bid gas: 2424401
  settle gas: 7471490
  P: 23
  WBNB: 2300000000000000000
  pool tokens: 500000000000000000000000
  tax wei: 633333333333333333
  pot wei: 569999999999999999
  claim gas: 2398686
  claim gas: 2288873
  dividend gas: 2297572
  dividend 1: 56999999999999999
  tax wei: 634666698959403889
  pot wei: 571200029063463500
  dividend gas: 2290072
  dividend 2: 57120002906346350

[PASS] test_02_forgedClearingProofReverts() (gas: 399630223)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 71209

[PASS] test_03_omittedBidReverts() (gas: 400094076)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 534930

[PASS] test_04_wrongPriceOrRaisedReverts() (gas: 399619013)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 28643
  settle gas: 28643

[PASS] test_05_doubleClaimReverts() (gas: 461870383)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 7471329
  claim gas: 2422586
  claim gas: 7086

[PASS] test_06_doubleDividendSameEpochReverts() (gas: 462626006)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 7471329
  tax wei: 633333333333333333
  pot wei: 569999999999999999
  dividend gas: 2297572
  dividend gas: 6859

[PASS] test_07_claimRecipientFrontrunReverts() (gas: 459855932)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 7471329
  claim gas: 417103

[PASS] test_08_vaultFactoryRejectsForeignLauncher() (gas: 45272863)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0

[PASS] test_09_timeoutRefund() (gas: 400153983)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 5704

[PASS] test_10_launchFloor() (gas: 458418311)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  LOCAL ONLY: 50% factory floor
  bid gas: 2424401
  settle gas: 4974060
  settle gas: 5704

[PASS] test_11_bidRejections() (gas: 476280980)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401

[PASS] test_12_defaultFullJourney() (gas: 492325141)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 7471329
  P: 30
  WBNB: 3000000000000000000
  pool tokens: 500000000000000000000000
  tax wei: 633333333333333333
  pot wei: 569999999999999999
  claim gas: 2398686
  claim gas: 2288873
  dividend gas: 2297572
  dividend 1: 56999999999999999
  tax wei: 634650455459001654
  pot wei: 571185409913101488
  dividend gas: 2290072
  dividend 2: 57118540991310148

[PASS] test_13_defaultFloorA() (gas: 412889872)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 4973899
  settle gas: 5704

[PASS] test_14_defaultFloorC() (gas: 458375840)
Logs:
  Portal: v1.3.0
  block: 149550481
  flags: 0
  bid gas: 2424401
  settle gas: 4973899
  settle gas: 5704

Suite result: ok. 14 passed; 0 failed; 0 skipped; finished in 90.63s (641.57s CPU time)

Ran 1 test suite in 90.64s (90.63s CPU time): 14 tests passed, 0 failed, 0 skipped (14 total tests)
```

## Production browser

`npm --prefix web run build` with strict TypeScript, then `node check.mjs` from web in headless Chrome. No page or console errors, no failed requests. Images in screenshots were captured at 1280 by 720. A separate layout check used 390 by 844. The progress bar waits for proof completion. Fast autoplay generated one bid, a fresh clearing proof after reference verification, a claim and two dividends.

```text
vite v7.3.2 building client environment for production...
✓ 31 modules transformed.
✓ built in 2.24s
HTTP 200 isolated false
01-overview [] [ 1280, 720 ]
02-bid [ '✓ Verified · 1119 ms · 7616 bytes\n11 public inputs' ] [ 1280, 720 ]
tamper rejected
reference verified
03-clearing [ '✓ Verified · 3590 ms · 8384 bytes\n41 public inputs' ] [ 1280, 720 ]
04-claim [ '✓ Verified · 713 ms · 7232 bytes\n8 public inputs' ] [ 1280, 720 ]
double rejected
05-dividends [
  '✓ Verified · 677 ms · 7232 bytes\n9 public inputs',
  '✓ Verified · 673 ms · 7232 bytes\n9 public inputs'
] [ 1280, 720 ]
06-evidence [] [ 1280, 720 ]
step and autoplay reached closing card 5 proof messages
mobile widths OK
responses {
  '/zerobook-flap/fixtures/B.json': 200,
  '/zerobook-flap/artifacts/encrypt.json': 200,
  '/zerobook-flap/artifacts/keygen.json': 200,
  '/zerobook-flap/artifacts/decrypt.json': 200,
  '/zerobook-flap/artifacts/bid_validity.json': 200,
  '/zerobook-flap/artifacts/claim.json': 200,
  '/zerobook-flap/artifacts/clearing.json': 200,
  '/zerobook-flap/artifacts/dividend.json': 200,
  'https://crs.aztec-cdn.foundation/g1_compressed.dat': 206,
  'https://crs.aztec-cdn.foundation/g2.dat': 200,
  'https://crs.aztec-cdn.foundation/grumpkin_g1_v2.dat': 206
} errors []
status [
  'The browser proves locally. The ledger is simulated. Inspect the fork tests on GitHub.'
]
```

## Publication hygiene

`node scripts/scan.mjs` inspects indexed paths and text. Long hex words occur in compiler-generated verifier constants, public proof inputs and encrypted demo data. The public sample seeds are deliberate. No signing keys, user paths or environment files belong in the project. CI and Pages state are linked in the README.

## Public deployment verification

[Initial CI](https://github.com/mumuAP/zerobook-flap/actions/runs/50606876717) on commit 002b6ee ran 7 offline and 14 fork tests with zero skips or failures. The runner used block 149552078. [Initial Pages deployment](https://github.com/mumuAP/zerobook-flap/actions/runs/50606876572) succeeded.

The first online check exceeded 100 seconds waiting for the cold JS download. A separate transfer probe also timed out after 100.006 seconds with 2,996,800 of 4,139,362 bytes at https://mumuap.github.io/zerobook-flap/assets/barretenberg-CDf0Wfbm.js. The full check below passed with a 300-second timeout. Proof timings exclude engine and CRS startup. Open the site before recording to warm the browser cache.

`cd web && node check.mjs https://mumuap.github.io/zerobook-flap/`

```text
HTTP 200 isolated false
01-overview [] [ 1280, 720 ]
02-bid [ '✓ Verified · 1032 ms · 7616 bytes\n11 public inputs' ] [ 1280, 720 ]
tamper rejected
reference verified
03-clearing [ '✓ Verified · 3605 ms · 8384 bytes\n41 public inputs' ] [ 1280, 720 ]
04-claim [ '✓ Verified · 687 ms · 7232 bytes\n8 public inputs' ] [ 1280, 720 ]
double rejected
05-dividends [
  '✓ Verified · 707 ms · 7232 bytes\n9 public inputs',
  '✓ Verified · 658 ms · 7232 bytes\n9 public inputs'
] [ 1280, 720 ]
06-evidence [] [ 1280, 720 ]
step and autoplay reached closing card 5 proof messages
mobile widths OK
responses {
  'https://mumuap.github.io/zerobook-flap/fixtures/B.json': 200,
  'https://mumuap.github.io/zerobook-flap/artifacts/encrypt.json': 200,
  'https://mumuap.github.io/zerobook-flap/artifacts/bid_validity.json': 200,
  'https://mumuap.github.io/zerobook-flap/artifacts/claim.json': 200,
  'https://mumuap.github.io/zerobook-flap/artifacts/clearing.json': 200,
  'https://mumuap.github.io/zerobook-flap/artifacts/decrypt.json': 200,
  'https://mumuap.github.io/zerobook-flap/artifacts/keygen.json': 200,
  'https://mumuap.github.io/zerobook-flap/artifacts/dividend.json': 200,
  'https://crs.aztec-cdn.foundation/g1_compressed.dat': 206,
  'https://crs.aztec-cdn.foundation/g2.dat': 200,
  'https://crs.aztec-cdn.foundation/grumpkin_g1_v2.dat': 206
} errors []
status [
  'The browser proves locally. The ledger is simulated. Inspect the fork tests on GitHub.'
]
```

## Local follow-up · 2027-01-02

This follow-up ran on the cloud Linux environment with Node 24.24.0 and Foundry 1.7.1. It did not deploy contracts, send public transactions, or change the HackQuest page.

- Circuit tests: 29 passed, including claim-package round trip, missing package, tampered package, wrong nonce and key-backup recovery.
- Offline contract tests: 7 passed.
- Fork tests at BSC Testnet block 152004096: 21 passed, 0 failed, 0 skipped.
- Book B package publication, missing-package rejection, tamper rejection and a post-settlement claim passed on the fork.
- Cheaper books: D8 raised 3.84 tBNB with 8 bidders and 8.005 tBNB locked; D6 raised 3.84 tBNB with 6 bidders; D3 raised 2.60 tBNB with 3 bidders; D2 raised 0.20 tBNB and settlement reverted.
- Browser checks: the existing demo path passed, and a two-session recover flow generated a key, bid, restored the backup and package, and proved a claim. The ledger remained simulated.
