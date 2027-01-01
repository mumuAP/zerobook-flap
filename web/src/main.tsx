import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {inputs} from './protocol/publicInputs'
import {portal,params} from './protocol/params'
import evidence from './evidence.json'
import './style.css'
import {LivePortal} from './LivePortal'
import {JudgePath} from './JudgePath'

type Proof={pi:string[],ms:number,proof:string}
type Summary={P:number,sold:number,raised:number,left:number,marginal:number,alloc:number[],price:string[],qty:string[]}
type Result={op:string,message?:string,error?:string,kind?:keyof typeof inputs,proof?:Proof,summary?:Summary,recipient?:string,id?:string,rejected?:boolean,matches?:boolean,active?:number}
const publicExample={price:Array.from({length:32},(_,i)=>String(i<20?2+(i*13)%19:i<24?30:[32,34,36,38,39,40,41,42][i-24])),qty:Array.from({length:32},(_,i)=>String(i<20?3+(i*7)%15:[8,10,12,10,7,8,9,10,11,12,13,10][i-20]))}
const query=new URLSearchParams(location.search),mode=query.get('demo'),auto=mode==='auto',fast=query.get('speed')==='fast'
const names=['Overview','Seal bid','Clear & launch','Claim','Dividends','Evidence']
const titles=['One auction. Two public records.','Seal your bid','Clear at one price','Claim to a fresh address','Share the trading tax','What the proof guarantees']
const captions=['Compare what survives the auction.','Each bidder locks the same amount. Only the operator sees the bid.','A proof checks all commitments and the opening price follows the clearing price.','Prove your allocation without publishing your bidding address.','Each epoch uses a new nullifier and a new recipient.','The browser proves locally. The ledger is simulated. Inspect the fork tests on GitHub.']
const repo='https://github.com/mumuAP/zerobook-flap'
const worker=new Worker(new URL('./prover.js',import.meta.url),{type:'module'})
const clip=(v:string)=>v.slice(0,8)+'…'+v.slice(-6)
function Hex({v}:{v:string}){const [done,set]=useState(false);return <button className="hex" title={v} onClick={async()=>{await navigator.clipboard.writeText(v);set(true);setTimeout(()=>set(false),900)}}>{done?'Copied':clip(v)+' ⧉'}</button>}
function Chart({data,P=23,mask=false}:{data?:Pick<Summary,"price"|"qty">,P?:number,mask?:boolean}){
 const price=data?.price.map(Number)??Array.from({length:32},(_,i)=>i+1)
 const qty=data?.qty.map(Number)??price.map(()=>10)
 const max=Math.max(...price),total=qty.reduce((a,b)=>a+b)
 const line=Array.from({length:max},(_,i)=>'H'+(12+i*450/max)+'V'+(104-92*price.reduce((a,v,j)=>a+(v>i?qty[j]:0),0)/total)).join('')+'H462'
 return <svg className="chart" viewBox="0 0 478 130" role="img" aria-label={mask?'Order sizes hidden. Only the clearing price is public':'Demand by price tick'}>
 {[12,35,58,81,104].map(y=><path key={y} d={'M12 '+y+'H462'} stroke="#273136"/>)}
 {mask?price.map((_,i)=><rect key={i} x={12+i*14.1} width="8" rx="2" y="30" height="74" fill="currentColor" opacity=".27"/>):<>
 <path d={'M12 104'+line+'V104Z'} fill="currentColor" opacity=".10"/><path d={'M12 104'+line} fill="none" stroke="currentColor" strokeWidth="2.5"/></>}
 <path d={'M'+(12+(P-1)*450/max)+' 6v99'} stroke="#eef7f5" strokeDasharray="4 4"/>
 <g fill="#bfcbce" fontSize="13"><text x="12" y="124">1 tick</text><text x={12+(P-1)*450/max} textAnchor="middle" y="124">P = {P}</text><text x="462" textAnchor="end" y="124">{max} ticks</text></g></svg>
}
function App(){
 const [s,step]=useState(()=>{const n=Number(query.get('step'));return Number.isInteger(n)&&n>=1&&n<=6?n-1:0}),[busy,setBusy]=useState(''),[msg,status]=useState(''),[warn,warning]=useState(false)
 const [res,results]=useState<Record<string,Result>>({}),[book,summary]=useState<Summary>(),[fixture,reference]=useState<Proof[]>([])
 const [price,setPrice]=useState(42),[qty,setQty]=useState(10),[fee,setFee]=useState(false),[index,choose]=useState(31),[revealed,toggle]=useState(true),[progress,setProgress]=useState(0)
 const [running,play]=useState(auto)
 const [live,showLive]=useState(query.get('live')==='1')
 const [judge,showJudge]=useState(query.get('judge')==='1')
 const [elapsed,finished]=useState(-1)
 const valid=Number.isInteger(price)&&Number.isInteger(qty)&&price>0&&qty>0&&price*qty<=params.depositTicks
 function run(op:string){
   setBusy(op);status('');warning(false)
   worker.postMessage({op,price,qty,fee:op==='claim'&&fee?'100000000000000':'0',index})
 }
 useEffect(()=>{
   fetch(import.meta.env.BASE_URL+'fixtures/B.json').then(r=>r.json()).then(x=>reference(x.bids)).catch(()=>status('Fixture unavailable'))
   worker.onmessage=({data:r}:{data:Result})=>{
     setBusy('');warning(!!(r.error||r.rejected||r.matches===false));status(r.error||r.message||'')
     if(r.error){play(false);return}
     if(r.summary)summary(r.summary)
     if(r.op==='bid'){summary(undefined);results({})}
     if(r.proof)results(prev=>({...prev,[r.op]:r}))
   }
   worker.onerror=ev=>{status(ev.message);warning(true);setBusy('');play(false)}
   const key=(ev:KeyboardEvent)=>{
    if(document.getElementById('live-portal')||document.getElementById('judge-path')){
      if(ev.key==='Escape'){showLive(false);showJudge(false)}
      return
    }
    if(ev.target instanceof HTMLInputElement||ev.target instanceof HTMLSelectElement)return
    if(/^[1-6]$/.test(ev.key))step(+ev.key-1)
    else if(ev.key==='ArrowRight')step(i=>Math.min(i+1,5))
    else if(ev.key==='ArrowLeft')step(i=>Math.max(0,i-1))
    else return
    status('');warning(false);play(false)
   }
   window.addEventListener('keydown',key)
   return ()=>window.removeEventListener('keydown',key)
 },[])
 useEffect(()=>{
   if(!running)return
   const t=Date.now(),duration=fast?1200:[20000,28000,34000,26000,26000,16000][s]
   const tick=setInterval(()=>setProgress((s+Math.min(1,(Date.now()-t)/duration))/6),100)
   const timer=setTimeout(()=>{finished(s)},duration)
   return ()=>{clearTimeout(timer);clearInterval(tick)}
 },[s,running])
 useEffect(()=>{
   if(busy)return
   if(s>=2&&s<=4&&!book&&!warn){run('open');return}
   if(!running)return
   const plan=[[],['bid'],['verify','reprove'],['claim'],['1','2'],[]][s]
   const next=plan.find(k=>!res[k])
   if(next)run(next)
   else if(elapsed===s){if(s<5)step(s+1);else{setProgress(1);play(false)}}
 },[s,res,busy,book,running,elapsed,warn])
 function go(i:number){play(false);step(i);status('');warning(false);window.scrollTo(0,0)}
 const action=(label:string,op:string,disabled=false,secondary=false)=><button className={secondary?'outline':'primary'} disabled={disabled||!!busy} onClick={()=>run(op)}>{label}</button>
 const stats=(r?:Result)=>r?.proof&&r.kind?<div className="result"><b>✓ Verified</b> · {r.proof.ms} ms · {(r.proof.proof.length-2)/2} bytes
 <details><summary>{r.proof.pi.length} public inputs</summary>{r.proof.pi.map((v,i)=><div className="row" key={i}>{inputs[r.kind!][i]} <Hex v={v}/></div>)}</details></div>:<div className="waiting">Proof metrics will appear here.</div>
 const alloc=book?.alloc[index]??0,paid=alloc*(book?.P??0)/1000,refund=1-paid-(fee ? .0001 : 0)
 const r=res.reprove??res.verify
 const note=res.claim?.active===index?res.claim:undefined
 return <><header><div className="wrap top"><strong><svg width="32" height="32" viewBox="0 0 32 32"><path d="M3 6h25L4 26h25M5 16h22" fill="none" stroke="currentColor" strokeWidth="4"/></svg>ZeroBook <small>Launch</small></strong><span className="network">● &nbsp; BSC Testnet &nbsp; / &nbsp; {judge&&!mode?'Judge path':live?'Read only':'Simulation'}</span>
 {!mode&&<button className="outline live-toggle" aria-expanded={judge} onClick={()=>{showJudge(!judge);showLive(false);window.scrollTo(0,0)}}>{judge?'← Demo':'Judge path'}</button>}{!mode&&<button className="outline live-toggle" aria-expanded={live} onClick={()=>{showLive(!live);showJudge(false);window.scrollTo(0,0)}}>{live?'← Demo':'Live check'}</button>}<a href={repo}>GitHub ↗</a></div></header>
 {judge&&!mode?<JudgePath openLive={()=>{showJudge(false);showLive(true);window.scrollTo(0,0)}}/>:live?<LivePortal/>:<main className={mode?"wrap presenter":"wrap"} data-step={s+1}>
 <nav>{names.map((n,i)=><button key={n} className={s===i?'on':''} onClick={()=>go(i)}><small>0{i+1}</small> {n}</button>)}</nav>
 <div className="title"><div><label>FLAP POOL LAUNCH &nbsp; / &nbsp; {s===0?'PRIVACY COMPARISON':names[s].toUpperCase()}</label><h1>{titles[s]}</h1></div>
 {s===0?<button className="outline" onClick={()=>toggle(!revealed)}>{revealed?'◉  After reveal':'○  Before reveal'} ⇄</button>:<div className="tags"><b>REAL · Proofs</b><em>SIMULATED · Ledger</em></div>}</div>
 {s===0&&<section>{[false,true].map(priv=><article key={String(priv)} className={priv?'green':'amber'}>
 <label>{priv?'ZEROBOOK LAUNCH · PUBLIC RECORD':'TYPICAL COMMIT–REVEAL · ILLUSTRATIVE'}</label>
 <h2>{priv?'ZeroBook Private View':'BscScan Public View'}</h2>
 <div className="metrics">{priv?<><span>32 × 1.000 tBNB</span><span>100 lots</span><span>3.0 tBNB raised</span></>:<><span>32 bidders</span><span>{revealed?'Demand visible':'Prices sealed'}</span></>}</div>
 <Chart data={publicExample} P={30} mask={priv||!revealed}/>
 <div className="scroll"><table><thead><tr>{(priv?['Deposit','Commitment','Ciphertext']:['Wallet','Price','Lots']).map(a=><th key={a}>{a}</th>)}</tr></thead>
 <tbody>{fixture.map((bid,i)=><tr key={i}>{priv?<><td>1.000</td><td><Hex v={bid.pi[0]}/></td><td><Hex v={bid.pi[6]}/></td></>:<><td>0xC0DE{(4096+i).toString(16)}</td><td>{revealed?publicExample.price[i]:'•••'}</td><td>{revealed?publicExample.qty[i]:'•••'}</td></>}</tr>)}</tbody></table></div>
 <footer>{priv?'Fresh recipients  ·  Opening price = P':'Same wallet  ·  Price gap can invite sniping'}</footer>
 </article>)}</section>}
 {s===1&&<section><article><label>01 / ORDER TICKET · BOOK B</label><h2>Uniform deposit</h2>
 <div className="row">{[['Limit · ticks',price],['Size · lots',qty]].map(([n,v],i)=><label key={n}>{n}<input type="number" min="1" value={v} disabled={!!res.bid||!!busy} onChange={ev=>(i?setQty:setPrice)(+ev.target.value)}/></label>)}</div>
 <p className={valid?'':'warn'}>{price*qty} / 1,000 ticks · {valid?'Within deposit':'Enter positive lots and ticks within budget'}</p>
 <div className="bar"><div style={{width:Math.min(100,price*qty/10)+'%'}}/></div>
 <p>Everyone locks 1.000 tBNB. The public demo key lets anyone decrypt this example.</p>
 {action('Generate secret','secret',!!res.bid,true)} {action('Encrypt & prove','bid',!valid||!!res.bid)}</article>
 <article><label>02 / ULTRAHONK · WASM</label><h2>{res.bid?'32 sealed bids':'31 demo bids + your slot'}</h2>
 <p>Grumpkin encrypts the order and a tag. The original claim secret stays in the worker.</p>
 {stats(res.bid)}{action('Tamper with ciphertext','tamper',!res.bid,true)}</article></section>}
 {s===2&&book&&<section><article><label>OPERATOR VIEW · DECRYPTED</label><h2>{book.P} ticks <small>/ lot</small></h2>
 <Chart data={book} P={book.P}/><p>Marginal fill · {book.left} of {book.marginal} lots before rounding.</p>
 {action('Verify reference','verify',false,true)} {action('Re-prove live','reprove')}
 {r?.matches===false&&<p className="warn">Reference B only. Re-prove to bind your changed order.</p>}{stats(r)}</article>
 <article><label>ATOMIC FLAP LAUNCH · SIMULATED</label><h2>Opening price = P</h2>
 <p>launchTaxTokenV2 <Hex v={portal}/></p>
 <div className="row">Pool quote <b>{book.raised/1000} tBNB</b></div><div className="row">Pool tokens <b>{(book.sold*5000).toLocaleString('en-US')}</b></div>
 <div className="row">Sold <b>{book.sold} lots</b></div>
 <p>Fork floor · 2.50 tBNB at $600 / tBNB</p><div className="bar"><div style={{width:Math.min(100,book.raised/25)+'%'}}/></div>
 <footer>80% Vault &nbsp; / &nbsp; 20% LP &nbsp; · &nbsp; {r?.matches?'Proof bound':'Awaiting proof'}</footer></article></section>}
 {s===3&&book&&<section><article><label>PRIVATE NOTE · DEMO OWNERSHIP</label><h2>Tokens + refund</h2>
 <select aria-label="Select note" value={index} onChange={ev=>{choose(+ev.target.value);setFee(false)}}>{book.alloc.map((n,i)=><option key={i} value={i}>Slot {i+1} · {n} lots {i===31&&res.bid?'· your bid':'· demo'}</option>)}</select>
 <div className="row">Token allocation <b>{alloc*5000}</b></div><div className="row">Cost <b>{paid} tBNB</b></div>
 <p><input type="checkbox" disabled={paid>=1} checked={fee} onChange={ev=>setFee(ev.target.checked)}/> Relayer fee · 0.0001 tBNB</p>
 <div className="row">Refund <b>{refund.toFixed(4)} tBNB</b></div>
 {action('Prove claim','claim',refund<0)} {action('Double-claim','double',!note,true)}</article>
 <article><label>PUBLIC GRAPH · NO DIRECT EDGE</label><h2>Separate recipients</h2>
 <div className="graph"><span>● Bidder #{index+1}</span><span>● {note?.recipient?<Hex v={note.recipient}/>:'Fresh address'}</span></div>
 <p>Random display addresses only. Timing or refund amounts can still correlate activity.</p>{stats(note)}</article></section>}
 {s===4&&<section>{[1,2].map(i=><article key={i}><label>ZEROBOOKVAULT · EPOCH 0{i}</label><h2>{evidence.pots[i-1]??'Pending'} <small>tBNB</small></h2><p>Default fork B · winners’ pot</p>
 <div className="row">Recipient {res[i]?.recipient?<Hex v={res[i].recipient!}/>:'—'}</div>
 <div className="row">Nullifier {res[i]?.id?<Hex v={res[i].id!}/>:'—'}</div>
 <p>Book B · slot {(res.claim?.active??31)+1} · {book?.alloc[res.claim?.active??31]} of {book?.sold} lots</p>
 {action('Prove epoch '+i,String(i),!!res[i])}{stats(res[i])}</article>)}</section>}
 {s===5&&<section><article><label>THREAT MODEL</label><h2>Who sees what?</h2><p>The public sees deposits, participants, settlement totals, recipients, amounts and timing.</p><p>The operator sees bids. The demo key is public. Proofs enforce clearing rules. Delay and relayers reduce correlation, without eliminating it.</p><p>32 slots · Sybils possible · Unaudited · Simulated auction</p><p>Tests 01 and 10 use a simulated half-floor. Fork test 12 uses the default 2.5 tBNB minimum.</p><footer><a href={repo}>github.com/mumuAP/zerobook-flap ↗</a></footer></article>
 <article><label>BSC TESTNET FORK · {evidence.version}</label><h2>Fork results</h2><div className="tests">{evidence.tests.map(n=><div key={n}>{n}</div>)}</div><p className="gas">Gas · {evidence.gas.join(' · ')}</p><a href={repo+'/actions/workflows/ci.yml'}>View CI and commit ↗</a> · <a href={repo+'#evidence-for-judges'}>Evidence for judges ↗</a></article></section>}
 <div className="bottom"><span role="status" className={warn?'warn':busy?'pulse':''}>{busy?(busy==='reprove'?'Re-proving the changed book locally…':'Working locally · '+busy+'…'):msg||captions[s]}</span>
 <div><button onClick={()=>location.reload()}>Reset</button><button disabled={!s} onClick={()=>go(s-1)}>← Prev</button><button className="primary" disabled={s===5} onClick={()=>go(s+1)}>Next →</button></div></div>
 {!mode&&s===0&&<aside className="compare">
 <h2>Why ZeroBook Beats Standard Commit-Reveal</h2>
 <section>
 <article className="amber"><label>STANDARD · PUBLIC REVEAL</label><p>Revealing price and size links orders to bidding wallets. Anyone can reconstruct the revealed demand curve.</p></article>
 <article className="green"><label>ZEROBOOK · PROVEN CLEARING</label><p>A proof publishes one price and totals without opening individual bids. A relayer can pay gas for claims to fresh addresses.</p></article>
 </section>
 <p>Bidder addresses and transfers remain public. The operator sees orders. Anyone can decrypt the demo with its public key material.</p>
 </aside>}
 </main>}{auto&&<div className="progress" style={{width:progress*100+'%'}}/>}</>
}
createRoot(document.getElementById('root')!).render(<App/>)
