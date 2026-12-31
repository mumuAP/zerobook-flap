const repo='https://github.com/mumuAP/zerobook-flap'
const test='https://github.com/mumuAP/zerobook-flap/blob/main/contracts/test/ZeroBook.BSCTest.fork.t.sol'
const ci='https://github.com/mumuAP/zerobook-flap/actions/runs/52733854582'
type Row={claim:string,live:string,fork:string,line:number,extra:string}
const rows:Row[]=[
 {claim:'Sealed bids',live:'BidVerifier accepts a valid proof and rejects a modified one.',fork:'test_12_defaultFullJourney',line:304,extra:'32 equal deposits with stored commitments. Test 11 rejects invalid bids.'},
 {claim:'Uniform clearing price',live:'ClearingVerifier checks the Book B clearing proof.',fork:'test_12_defaultFullJourney',line:304,extra:'Book B clears at 30 ticks per lot. Tests 2–4 reject invalid settlements.'},
 {claim:'Portal launch at the clearing price',live:'LauncherFactory is deployed. No public Portal launch.',fork:'test_12_defaultFullJourney',line:304,extra:'The pool opens at 3 tBNB / 500,000 tokens, matching the clearing price.'},
 {claim:'Relayed claims',live:'ClaimVerifier checks a claim proof. No public claim.',fork:'test_12_defaultFullJourney',line:304,extra:'A separate relayer delivers tokens and a refund. Tests 5 and 7 reject repeated or altered claims.'},
 {claim:'Private dividend allocation',live:'DividendVerifier and VaultFactory are deployed. No public dividends.',fork:'test_12_defaultFullJourney',line:304,extra:'Two epochs pay fresh recipients with distinct nullifiers. Test 6 rejects a duplicate dividend.'},
 {claim:'Verifier accept/reject',live:'At BSC Testnet block 151629446, all four original proofs returned true; all four modified proofs reverted.',fork:'test_02_forgedClearingProofReverts',line:406,extra:'Fork and offline contract tests also reject invalid proofs, bids, settlements and claims.'}
]
export function JudgeEvidence(){
 return <article className="judge-evidence" id="judge-evidence">
  <label>EVIDENCE FOR JUDGES</label>
  <h2>Where each claim is proven</h2>
  <p>Public testnet checks are read-only. The full auction uses a local fork of BSC Testnet.</p>
  <div className="judge-list">
   {rows.map(r=><div className="judge-row" key={r.claim}>
    <h3>{r.claim}</h3>
    <p><b>Public BSC Testnet:</b> {r.live}</p>
    <p><b>Local fork:</b> <a href={test+'#L'+r.line} target="_blank" rel="noreferrer">{r.fork}</a>. {r.extra}</p>
    <p><a href={ci} target="_blank" rel="noreferrer">Successful CI run ↗</a></p>
   </div>)}
  </div>
  <p><b>Why the Portal launch is fork-only:</b> the default minimum initial pool was 2.5 tBNB. Our Book B auction requires 32 deposits of 1 tBNB, plus gas and a 0.005 tBNB salt-lock fee, and a one-day bidding period. The deployment wallet had about 0.096 tBNB after deployment.</p>
  <p><a href={repo+'#evidence-for-judges'} target="_blank" rel="noreferrer">Full evidence table, contract addresses and reproduction command ↗</a></p>
 </article>
}
