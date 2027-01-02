import {Noir} from '@noir-lang/noir_js'
import {Barretenberg,BackendType,UltraHonkBackend} from '@aztec/bb.js'
import {engine,seed,random,hex} from '../../circuits/scripts/engine.mjs'
import {
  buildClaimPackages,decryptClaimPackage,verifyPublishedPackages,wrapKeyBackup,unwrapKeyBackup
} from '../../circuits/scripts/packages.mjs'
const load=async file=>{
 const r=await fetch(new URL(import.meta.env.BASE_URL+file,self.location.origin))
 if(!r.ok)throw Error(file+' HTTP '+r.status)
 return r.json()
}
let api,e,book,state,secret,nonce,item,live=false,active=31,packages=null,restored=null
const used=new Set()
const fresh=()=>hex(crypto.getRandomValues(new Uint8Array(20)))
async function setup(){
 if(e)return
 book=await load('fixtures/B.json')
 const artifacts={}
 await Promise.all(['keygen','encrypt','decrypt','bid_validity','clearing','claim','dividend'].map(async n=>{
   artifacts[n]=await load('artifacts/'+n+'.json')
 }))
 api=await Barretenberg.new({backend:BackendType.Wasm,threads:1,srsSize:131072})
 e=engine(api,artifacts,Noir,UltraHonkBackend)
}
async function clear(){
 if(!state)state=await e.open([...book.bids.slice(0,31),item||book.bids[31]],102)
 return state
}
async function ensurePackages(){
 const s=await clear()
 if(packages)return packages
 const bids=[...book.bids.slice(0,31),item||book.bids[31]]
 const nonces=[]
 for(let i=0;i<31;i++)nonces.push(await seed('ZeroBook DEMO nonce B'+i))
 nonces.push(nonce||await seed('ZeroBook DEMO nonce B31'))
 packages=await buildClaimPackages(api,e,bids,s,nonces)
 packages.nonces=nonces
 return packages
}
async function action({op,price,qty,fee,index,passphrase,backup,pack}){
 await setup()
 if(op==='secret'){
   secret=random();nonce=random()
   return {message:'Secret generated · held in this worker. Download an encrypted backup before leaving this browser.'}
 }
 if(op==='backup'){
   if(!secret)throw Error('Generate a key first')
   if(!passphrase||passphrase.length<8)throw Error('Use a passphrase of at least 8 characters')
   nonce??=random()
   const file=await wrapKeyBackup(secret,nonce,passphrase,{auctionId:102,slot:31})
   return {message:'Encrypted key backup ready · simulated ledger',backup:file}
 }
 if(op==='import'){
   const restoredKey=await unwrapKeyBackup(backup,passphrase)
   secret=restoredKey.secret;nonce=restoredKey.nonce
   if(pack){
     restored=await decryptClaimPackage(api,pack,nonce)
     if(BigInt(restored.commitment)!==BigInt(pack.commitment))throw Error('Imported package does not match this key')
   }
   return {message:restored?'Backup and claim package restored · simulated ledger':'Key backup restored · simulated ledger',plain:restored}
 }
 if(op==='packages'){
   const built=await ensurePackages()
   const commits=Array.from({length:32},(_,i)=>(i===31&&item?item:book.bids[i]).pi[0])
   const secrets=[]
   for(let i=0;i<31;i++)secrets.push(await seed('ZeroBook DEMO B'+i))
   secrets.push(secret||await seed('ZeroBook DEMO B31'))
   const checked=await verifyPublishedPackages({api,packages:built.packages,hashes:built.hashes,root:built.root,allocRoot:built.allocRoot,commits,nonces:built.nonces,secrets,engine:e})
   if(!checked.ok)throw Error(checked.problems.join(', '))
   return {message:'32 encrypted claim packages committed locally · missing or tampered packages would block settlement',packageRoot:built.root,pack:built.packages[31],summary:await clear().then(s=>({P:s.P,raised:s.raised,sold:s.sold,left:s.left,marginal:s.marginal,alloc:s.alloc,price:s.input.price,qty:s.input.qty}))}
 }
 if(op==='tamperPackage'){
   const built=await ensurePackages()
   const bad=structuredClone(built.packages)
   bad[31].blob=bad[31].blob.slice(0,-2)+(bad[31].blob.endsWith('00')?'01':'00')
   const commits=Array.from({length:32},(_,i)=>(i===31&&item?item:book.bids[i]).pi[0])
   const checked=await verifyPublishedPackages({api,packages:bad,hashes:built.hashes,root:built.root,allocRoot:built.allocRoot,commits})
   if(checked.ok)throw Error('Unexpected acceptance')
   return {message:'Rejected · tampered claim package detected before settlement',rejected:true}
 }
 if(op==='bid'){
   if(live)throw Error('Reset to start another auction')
   secret??=random();nonce??=random()
   const input=await e.bid(price,qty,secret,nonce,102)
   item=await e.prove('bid_validity',input)
   live=true;state=null;packages=null
   return {proof:item,kind:'bid_validity'}
 }
 if(op==='tamper'){
   const bad=structuredClone(item||book.bids[31])
   bad.pi[6]=hex(Uint8Array.from(bad.pi[6].slice(2).match(/../g),(x,i)=>parseInt(x,16)^(i===31?1:0)))
   if(await e.verify('bid_validity',bad))throw Error('Unexpected acceptance')
   return {message:'Rejected · ciphertext changed',rejected:true}
 }
 if(op==='restoreClaim'||op==='restoreDividend'){
   if(!secret||!restored)throw Error('Import a key backup and claim package first')
   const epoch=op==='restoreDividend'?Number(index||1):0
   const kind=epoch?'dividend':'claim'
   const key=kind+'restored'+(epoch||'')
   if(used.has(key))return {rejected:true,message:'Rejected · nullifier already used'}
   const recipient=fresh()
   const input=await e.spendFromPackage(restored,secret,recipient,epoch,fee||0)
   const proof=await e.prove(kind,input)
   const id=input.nullifier||input.epoch_nullifier
   used.add(id);used.add(key)
   return {proof,kind,id,recipient,active:restored.slot,epoch,message:'Claim proved from the restored package · simulated ledger'}
 }
 const s=await clear()
 const summary={P:s.P,raised:s.raised,sold:s.sold,left:s.left,marginal:s.marginal,alloc:s.alloc,price:s.input.price,qty:s.input.qty}
 if(op==='verify'||op==='reprove'){
   const start=performance.now()
   const proof=op==='verify'?book.clearing:await e.prove('clearing',s.input)
   if(op==='verify'&&!await e.verify('clearing',proof))throw Error('Rejected')
   const matches=BigInt(proof.pi[40])===BigInt(s.root)&&s.input.commits.every((x,i)=>BigInt(x)===BigInt(proof.pi[i]))
   if(op==='reprove'&&!matches)throw Error('Book mismatch')
   return {proof:{...proof,ms:Math.round(performance.now()-start)},summary,kind:'clearing',matches}
 }
 if(op==='open')return {summary,message:'32 openings checked · operator view'}
 if(op==='double'){
    if(!used.has('claim'+active))throw Error('Claim first')
    return {rejected:true,message:'Rejected · nullifier already used'}
 }
 if(op==='claim')active=index
 const kind=op==='claim'?'claim':'dividend'
 const epoch=kind==='claim'?0:Number(op)
 if(!s.alloc[active]&&epoch)throw Error('Select a winning note to receive dividends')
 const key=kind+active+(epoch||'')
 if(used.has(key))return {rejected:true,message:'Rejected · nullifier already used'}
 const note=live&&active===31?secret:await seed('ZeroBook DEMO B'+active)
 const recipient=fresh()
 const input=await e.spend(s,active,note,recipient,epoch,fee||0)
 const proof=await e.prove(kind,input)
 const id=input.nullifier||input.epoch_nullifier
 if(used.has(id))return {rejected:true,message:'Rejected · nullifier already used'}
 used.add(id);used.add(key)
 return {proof,kind,id,recipient,summary,active,epoch}
}
self.onmessage=async({data})=>{
 try{self.postMessage({op:data.op,...await action(data)})}
 catch(error){self.postMessage({op:data.op,error:String(error)})}
}
