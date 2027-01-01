import {useState} from 'react'
import {checkProofs} from './protocol/proofcheck.mjs'

type Report=Awaited<ReturnType<typeof checkProofs>>
const scan='https://testnet.bscscan.com/address/'
const word=(s:string)=>s==='accepted'?'✓ accepted':s==='reverted'?'✓ reverted (rejected)':'✓ returned false (rejected)'

export function ProofChecks(){
 const [busy,setBusy]=useState(false),[report,setReport]=useState<Report>(),[error,setError]=useState('')
 const [done,setDone]=useState<Report['rows']>([])
 async function run(){
  setBusy(true);setError('');setReport(undefined);setDone([])
  try{
   const book=await fetch(import.meta.env.BASE_URL+'fixtures/B.json').then(r=>{if(!r.ok)throw Error('Fixture unavailable');return r.json()})
   setReport(await checkProofs(book,row=>setDone(d=>[...d,row])))
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  setBusy(false)
 }
 const rows=report?.rows??done
 return <article className="proof-checks" id="proof-checks">
  <label>READ ONLY · DEPLOYED ULTRAHONK VERIFIERS</label>
  <h2>Check the four proofs on BSC Testnet</h2>
  <p>Each deployed verifier receives the original Book B proof and the same proof with one bit changed. The calls are <code>eth_call</code> reads at one block. No wallet, signature, transaction or test BNB is needed.</p>
  <button className="primary" disabled={busy} onClick={run}>{busy?'Checking on BSC Testnet…':report?'Run the checks again':'Run judge checks'}</button>
  {error&&<p role="alert" className="warn">Checks unavailable: {error}</p>}
  {rows.length>0&&<div className="proof-table" role="status">
   <table><thead><tr><th>Verifier</th><th>Original proof</th><th>One bit changed</th></tr></thead>
   <tbody>{rows.map(r=><tr key={r.name}>
    <td><a href={scan+r.address} target="_blank" rel="noreferrer">{r.name} ↗</a><br/><small>{r.what}</small></td>
    <td className={r.original==='accepted'?'ok':'warn'}>{word(r.original)}</td>
    <td className={r.modified!=='accepted'?'ok':'warn'}>{word(r.modified)}</td>
   </tr>)}</tbody></table>
  </div>}
  {report&&<p className={report.passed===report.total?'ok':'warn'}><b>{report.passed} / {report.total} verifiers accepted the original proof and rejected the modified one</b> · block <a href={'https://testnet.bscscan.com/block/'+report.height} target="_blank" rel="noreferrer">#{report.height} ↗</a> · {report.time.replace('T',' ').replace('.000Z',' UTC')} · {new URL(report.endpoint).host}</p>}
  <p><small>Command-line equivalent from the repository: <code>npm --prefix web run verify:proofs</code></small></p>
 </article>
}
