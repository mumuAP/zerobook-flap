# Encrypted claim packages

A bidder needs a Merkle path, allocation, refund and later dividend data to claim. The operator learns those values after decrypting the book. If the operator withholds the path after launch, the bidder cannot claim, and timeout refunds no longer apply.

This branch commits encrypted packages **before** settlement releases funds.

## What a package contains

For each occupied slot the operator publishes an AES-256-GCM ciphertext encrypted to that bid's public ephemeral key. The bidder decrypts with the bid nonce. The plaintext includes:

- slot, commitment, allocation and the five-level claim path
- clearing price, sold lots and allocation root
- refund in wei
- dividend fields: allocation, sold lots, allocation root and the same path

The claim and dividend circuits are unchanged. A restored package is enough to rebuild those witnesses.

## On-chain gate

Settlement now requires:

1. The creator published one ciphertext for every occupied slot.
2. The creator finalized a SHA-256 root of the 32 package hashes and the allocation root those packages open to.
3. A one-hour check window passed.
4. The clearing proof's allocation root equals the committed package allocation root.

A missing package blocks finalization. A hash that does not match the published ciphertext is rejected as tampering. Bidders and watchers can also decrypt and check paths during the window. If packages never become usable, settlement can be left to expire and depositors withdraw.

The contract cannot read plaintext. A creator can still publish ciphertexts that decrypt to the wrong path. That is detectable before settlement, and timeout refunds remain available until a successful launch.

## Is a new contract needed?

Yes. The launcher already deployed on BSC Testnet cannot gain this check: its factory beacon is frozen, and `settle()` currently releases funds with no package root. A separate registry would not stop that existing `settle()`. This branch changes the launcher source used by fresh local-fork deployments. The public testnet factories, verifiers and Sourcify records are unchanged. No public redeployment was made.

## Browser recovery

The demo can generate a bidder key, download an encrypted backup, bid, download that bidder's encrypted claim package, then import both files in a second browser and prove a claim. The browser ledger is still simulated. See the Recover page.

## Remaining limits

- The operator still sees every order.
- The public demo clearing key is still public.
- Losing the key backup and the package leaves the bidder unable to rebuild the path from public data.
- Package publication is creator-gated. A creator who never publishes cannot settle, and timeout refunds apply.
- This is fork and local-demo evidence, not a public Portal launch.
