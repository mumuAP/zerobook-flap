# HackQuest draft

**Project name**  
ZeroBook Launch

**Track**  
Flap - Privacy-Powered Token Launches

**One-line intro**  
A sealed Flap auction that proves a uniform price, launches at that price and routes trading tax through private allocation proofs.

**Description**  
A commit–reveal sale can expose the entire order book at the end. ZeroBook uses uniform deposits and encrypted bids with no public reveal phase. A Noir proof binds the clearing result to every stored commitment, including losing orders. One settlement transaction checks the proof and calls Flap Pool Launch. The amount raised and sold lots determine the initial reserve ratio.

The paired vault shares trading-tax revenue with winners. Holders prove allocations to fresh recipients and derive distinct nullifiers for each epoch. The operator can see order values. Timing and amounts can still identify users. The public demo uses reproducible sample keys, real browser proofs and a simulated ledger.

Our local BSC Testnet fork uses the real Flap Portal and PancakeSwap V2 bytecode. The default journey raises 3 tBNB and completes two dividend epochs. Separate negative tests demonstrate that 2.3 tBNB falls short of the observed 2.5 tBNB default floor. On December 30, 2026, we deployed 14 contracts to the public BSC Testnet (chain 97): two factories, four UltraHonk verifiers and eight linked libraries. [Sourcify verified all 14](https://github.com/mumuAP/zerobook-flap/blob/main/docs/PORTAL_CHECK.md#deployment-record) with `exact_match`. Both factories remain in their default Portal state, `enabled=false` with multiplier 10,000 bps. Read-only calls to the deployed verifiers accept valid proofs and reject tampered ones. Portal issuance, relayed claims and dividends have only been tested on a local fork; no token was issued on the public testnet. The project has not been audited.

**Stack**  
Noir, Barretenberg UltraHonk, Grumpkin, Poseidon2, Solidity, Foundry, React, TypeScript, Vite

**Links**  
[Demo](https://mumuap.github.io/zerobook-flap/) · [Presenter](https://mumuap.github.io/zerobook-flap/?demo=step) · [Repository](https://github.com/mumuAP/zerobook-flap) · [Tests](https://github.com/mumuAP/zerobook-flap/actions/workflows/ci.yml) · [Demo video](https://mumuap.github.io/zerobook-flap/demo-v2.mp4)

## X draft

ZeroBook Launch seals Flap bids, proves a uniform clearing price and shares trading tax with winners. Try real Noir + UltraHonk proofs in your browser. Public demo keys, simulated ledger, verified contracts on BSC Testnet; full auction flow tested on a local fork. https://mumuap.github.io/zerobook-flap/
