# Read-only cheaper demo plan

This is a plan for a possible future public demo. It is not a launch record. No public testnet or mainnet transaction was sent for this work. A real Portal launch still needs test BNB, a usable deployer path, and explicit approval.

## Current Book B cost

Book B uses 32 deposits of 1 tBNB, a one-day bidding period, and places 3.0 tBNB in the pool. Locked capital is 32 tBNB plus the 0.005 tBNB salt-lock fee. Most deposits are later refundable, but a public run still has to fund every deposit up front.

The default 50% pool floor observed on the fork remains 2.5 tBNB.

## Local fork measurements

Each cheaper book keeps 1 tBNB deposits, pads unused circuit slots with empty commitments, and uses a one-hour bidding window. Empty slots do not hide the public bid count.

| Book | Valid bidders | Empty slots | Locked funds | Bid window | Clearing | Raised | Pool floor | Anonymity set | Fork result |
|---|---:|---:|---:|---|---|---:|---|---:|---|
| B | 32 | 0 | 32.005 tBNB | 1 day | 30 ticks | 3.00 tBNB | 2.5 tBNB | 32 | Existing default journey |
| D8 | 8 | 24 | 8.005 tBNB | 1 hour | 40 ticks | 3.84 tBNB | 2.5 tBNB | 8 | `test_18` launched and claimed |
| D6 | 6 | 26 | 6.005 tBNB | 1 hour | 40 ticks | 3.84 tBNB | 2.5 tBNB | 6 | `test_19` launched and claimed |
| D3 | 3 | 29 | 3.005 tBNB | 1 hour | 26 ticks | 2.60 tBNB | 2.5 tBNB | 3 | `test_20` launched and claimed |
| D2 | 2 | 30 | 2.005 tBNB | 1 hour | 5 ticks | 0.20 tBNB | 2.5 tBNB | 2 | `test_21` settlement reverted, deposits withdrawn |

D3 is the cheapest measured book that still cleared the 2.5 tBNB floor. Its anonymity set is only 3, so it is a poor privacy demo. D8 keeps a more useful set of 8 while cutting locked funds from 32.005 tBNB to 8.005 tBNB.

## Privacy cost

- The public bid count is the anonymity set. Padding empty slots does not restore the missing bidders.
- Uniform 1 tBNB deposits still hide order size among the participating bidders.
- Three bidders can meet the pool floor and still leak a great deal through timing, refunds and later claims.
- Eight bidders is the recommended minimum for a future public demo if the goal is both a lower funding bar and a usable anonymity set.
- Filling the other 24 slots with extra funded bids would restore a set of 32 and would also restore the 32 tBNB funding requirement.

## Read-only execution plan

Do not execute this plan without funds, deployer access and approval.

1. Re-read the Portal floor and factory flags with the existing read-only checks.
2. Prepare a fresh launcher config with `bidDuration = 1 hour` and the same 1 tBNB deposit.
3. Collect 8 independent bids, or stop if fewer than 8 real bidders are available.
4. After bidding ends, publish and finalize encrypted claim packages, then wait the one-hour check window.
5. Settle only if every bidder can decrypt a package whose path opens to the committed allocation root and the raise is at least 2.5 tBNB.
6. Keep timeout refunds available until settlement succeeds.

Minimum measured funds for the recommended demo: 8.005 tBNB locked, plus gas. Minimum measured time: 1 hour bidding, plus 1 hour package check, plus settlement. Privacy cost versus Book B: anonymity set 8 instead of 32.

This plan does not claim that a public Portal launch happened.
