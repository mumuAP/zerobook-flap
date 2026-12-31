import {JudgeEvidence} from './JudgeEvidence'
import {useEffect,useState} from 'react'
import {verifyLive} from './protocol/verify97.mjs'
import deployment from './protocol/deployment97.json'
import evidence from './evidence.json'

type Balance={nonce:string,wei:string,tokens:string,noCode:boolean}
type Payment={recipient:string,relayer:string,feeWei:string,netWei:string,allocation:string,
  before?:Balance,after?:Balance,zeroNonce?:boolean,history?:string}
type Tx={method:string,hash:string,block:number,launcher?:string,token?:string,vault?:string,payment?:Payment}
type Contract={name:string,address:string,bytes:number,source:string,txHash?:string,spec?:string,enabled?:boolean,bps?:number}
type Data=Omit<Awaited<ReturnType<typeof verifyLive>>,'contracts'|'transactions'> & {contracts:Contract[],transactions:Tx[]}
const scan='https://testnet.bscscan.com/'
const link=(path:string,title:string)=><a href={scan+path} target="_blank" rel="noreferrer">{title} ↗</a>
const address=(a:string)=>link('address/'+a,a)
const usd=(n:string)=>'$'+n.replace(/\.0$/,'')
function PaymentRecord({p}:{p:Payment}){
 return <>
   <p>Relayer {address(p.relayer)} · Fee {p.feeWei} wei</p>
   <p>Recipient {address(p.recipient)} · {p.allocation} lots · Net {p.netWei} wei</p>
   {p.before&&p.after?<div>
     <b>{p.zeroNonce?'Zero nonce and no code at both block boundaries':'Zero nonce not established'}</b>
     <p>Nonce {p.before.nonce} → {p.after.nonce} · Native wei {p.before.wei} → {p.after.wei} · Token units {p.before.tokens} → {p.after.tokens}</p>
     <small>Previous block → receipt block. Other transfers in that block may also affect balances.</small>
   </div>:<em>Balance history {p.history}</em>}
 </>
}
function Records({data}:{data:Data}){
 return <article className="records">
  <label>ZEROBOOK · TESTNET EVIDENCE</label>
  <h2>{data.contracts.length} / 6 contracts checked</h2>
  <p>{data.status}</p>
  {!data.transactions.length&&<small>Portal issuance, relayed claims and dividends have only been tested on a local fork.</small>}
  <div className="deployments">{data.contracts.map(c=><div className="record" key={c.name}>
    <div className="contract-title"><b>{c.name}</b> <small>{c.bytes} bytes</small></div>
    <div className="contract-address">{address(c.address)}</div>
    <div className="contract-links"><a href={'https://sourcify.dev/server/v2/contract/97/'+c.address} target="_blank" rel="noreferrer">Sourcify · {c.source} ↗</a> {c.txHash&&link('tx/'+c.txHash,'Deployment')}</div>
    {c.spec&&<p>{c.spec} · Enabled {String(c.enabled)} · Multiplier {c.bps} bps</p>}
  </div>)}</div>
  {data.transactions.map(t=><div className="record" key={t.hash}>
    {link('tx/'+t.hash,t.method+' · #'+t.block)}
    {t.launcher&&<p>{address(t.launcher)} · <a href={'https://abc.flap.sh/launcher/'+t.launcher+'?chain=bnb-testnet'} target="_blank" rel="noreferrer">Open Flap ↗</a></p>}
    {t.token&&<p>Token {address(t.token)}</p>}{t.vault&&<p>Vault {address(t.vault)}</p>}
    {t.payment&&<PaymentRecord p={t.payment}/>}
  </div>)}
 </article>
}
export function LivePortal(){
 const [attempt,retry]=useState(0)
 const [data,setData]=useState<Data>()
 const [error,setError]=useState('')
 useEffect(()=>{
   let active=true
   verifyLive(deployment).then(d=>{if(active)setData(d)}).catch(e=>{if(active)setError(e.message)})
   return ()=>{active=false}
 },[attempt])
 const loading=!data&&!error
 return <main className="wrap live" id="live-portal">
   <div className="title"><div><label>BSC TESTNET · CHAIN 97 · READ ONLY</label>
    <h1>Live BSC Portal &amp; Testnet Verifier</h1></div>
    <button className="primary" disabled={loading} onClick={()=>{setData(undefined);setError('');retry(n=>n+1)}}>{loading?'Checking…':error?'Retry':'Refresh'}</button>
   </div>
   {loading&&<p role="status" className="pulse">Checking the Portal, deployment receipts and Sourcify records…</p>}
   {error&&<p role="alert" className="warn">Live check unavailable. {error}</p>}
   {data&&<>
    <div className="block" role="status">{link('block/'+data.height,'Block #'+data.height)} · {data.time.replace('T',' ').replace('.000Z',' UTC')} · {new URL(data.endpoint).host}</div>
    <section>
     <article className="green">
      <label>DEFAULT FLOOR · ZEROBOOK BOOK B</label>
      <h2 className="floor">{data.minimum} tBNB</h2>
      <p>{usd(data.usd)} minimum at {usd(data.quote)} per tBNB</p>
      <div className="row">50% pool · 50% distribution <b>{data.minimum} tBNB</b></div>
      <div className="row">100% pool · control <span>{data.fullPool.minimum} tBNB</span></div>
      <p>Two read-only calls offer 1 wei each to reveal the required minimum. No funds move.</p>
      <code>{data.selector} · {data.revert}</code>
     </article>
     <article>
      <label>PUBLIC RPC · FLAP POOL LAUNCH</label>
      <h2>Portal {data.version}</h2>
      {address(data.portal)}
      <div className="row">Runtime code <b>{data.portalBytes.toLocaleString('en-US')} bytes</b></div>
      <div className="row">Feature flags <b>{data.flags}</b></div>
      <div className="row">Salt lock fee <b>{data.saltFee} tBNB</b></div>
      <p>These reads check the default floor. Factory settings are listed below with each deployed factory.</p>
     </article>
    </section>
    <Records data={data}/>
   </>}
   <article className="amber">
    <label>LOCAL FORK ONLY · {evidence.version}</label>
    <h2>Did the factories need approval?</h2>
    <p>Test 12 created a launcher and settled Book B at 3 tBNB with both factories disabled (10,000 bps each). No admin action was needed on this fork.</p>
    <p>A separate relayer submitted the token claim and two dividend claims. The three recipients kept nonce zero. These results come from a simulation. Live issuance remains untested.</p>
   </article>
   <JudgeEvidence/>
 </main>
}
