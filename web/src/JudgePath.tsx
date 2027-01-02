import {ProofChecks} from './ProofChecks'

const repo='https://github.com/mumuAP/zerobook-flap'
const fork=repo+'/blob/main/contracts/test/ZeroBook.BSCTest.fork.t.sol'
const criteria=[
 {name:'Flap Pool Launch integration',
  see:'Both factories are deployed on BSC Testnet and report lf-v1 and pl-v1. The launcher factory points to the official Flap Portal v1.3.0. On the local fork, settlement calls launchTaxTokenV2 and the pool opens at the clearing price.',
  where:'Live check shows the factory records. Fork test 12 shows the launch.',
  links:[['Live check','?live=1'],['Fork test 12',fork+'#L304']]},
 {name:'Privacy design',
  see:'Bids are encrypted and never revealed. Equal 1 tBNB deposits hide order size. A clearing proof binds one price to every stored commitment, including losing bids. Claims and dividends go to fresh recipients through proofs that bind the recipient.',
  where:'Overview compares the public record with commit-reveal. Evidence lists who sees what.',
  links:[['Overview','?step=1'],['Evidence · who sees what','?step=6'],['Threat model',repo+'/blob/main/docs/THREAT_MODEL.md']]},
 {name:'Originality and utility',
  see:'Unlike commit-reveal sales, there is no reveal phase, so losing bids and the demand curve stay hidden after settlement. The opening pool price equals the proven clearing price, so the first trade cannot start at a different price. Trading-tax revenue is shared by epoch with fresh recipients.',
  where:'The comparison below the Overview explains the difference. Clear & launch shows the opening price.',
  links:[['Clear & launch','?step=3'],['Dividends','?step=5']]},
 {name:'Working prototype',
  see:'The browser generates and verifies real Noir UltraHonk proofs. The four deployed verifiers accept the original proofs and reject modified ones; you can run that check below. The full auction, launch, relayed claims and two dividend epochs ran on a local BSC Testnet fork. The current fork suite is 21 tests, including claim-package checks and cheaper demo books.',
  where:'Seal bid, Clear & launch, Claim and Dividends run the proofs. The checks below query the chain.',
  links:[['Seal bid','?step=2'],['Claim','?step=4'],['CI',repo+'/actions/workflows/ci.yml']]}
] as const

export function JudgePath({openLive}:{openLive:()=>void}){
 const base=import.meta.env.BASE_URL
 return <main className="wrap live judge" id="judge-path">
  <div className="title"><div><label>FOR JUDGES · ABOUT 3 MINUTES · NO WALLET</label><h1>Judge path</h1></div></div>
  <p>ZeroBook Launch is a sealed-bid auction for Flap Pool Launch. Bids stay encrypted, a zero-knowledge proof settles one clearing price, and the Flap pool opens at that price. This page maps the four provisional Flap track criteria to what you can check yourself.</p>
  <div className="judge-list">{criteria.map((c,i)=><div className="judge-row" key={c.name}>
   <label>CRITERION {i+1}</label>
   <h3>{c.name}</h3>
   <p>{c.see}</p>
   <p><small>{c.where}</small></p>
   <p className="judge-links">{c.links.map(([t,h])=>h==='?live=1'
     ?<button key={t} className="linklike" onClick={openLive}>{t}</button>
     :<a key={t} href={h.startsWith('?')?base+h:h} target={h.startsWith('?')?undefined:'_blank'} rel="noreferrer">{t}{h.startsWith('?')?'':' ↗'}</a>)}</p>
  </div>)}</div>
  <ProofChecks/>
  <article className="amber">
   <label>HONEST LIMITS</label>
   <h2>What is live and what is simulated</h2>
   <ul>
    <li>Live on public BSC Testnet: the two factories and four verifiers, source-verified on Sourcify. The proof checks above are read-only.</li>
    <li>Local fork only: the Portal launch, relayed claims and dividends. A public launch needs the 2.5 tBNB minimum pool plus funded deposits, which the deployment wallet could not provide.</li>
    <li>The browser demo runs real proofs, but its ledger and transfers are simulated. Recover can restore a bidder key and claim package in a second browser; that path is still simulated.</li>
    <li>The clearing operator can read orders. Bidder addresses, deposits, timing and claim recipients stay public. Up to 32 orders per auction. Testnet only, not audited.</li>
    <li>Encrypted claim packages are enforced on the fresh fork launcher. The already deployed testnet launcher is unchanged.</li>
   </ul>
  </article>
  <p><a href={repo+'#judge-path'} target="_blank" rel="noreferrer">Judge path in the README ↗</a> · <a href={repo+'#evidence-for-judges'} target="_blank" rel="noreferrer">Evidence table ↗</a> · <a href={base+'demo-v2.mp4'}>Demo video ↗</a></p>
 </main>
}
