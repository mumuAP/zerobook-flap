import {Noir} from '@noir-lang/noir_js'
import {Barretenberg,BackendType,UltraHonkBackend} from '@aztec/bb.js'
import {engine,seed,random,hex} from '../../circuits/scripts/engine.mjs'
const load=async file=>{
 const r=await fetch(new URL(import.meta.env.BASE_URL+file,self.location.origin))
 if(!r.ok)throw Error(file+' HTTP '+r.status)
 return r.json()
}
let e,book,state,secret,item,live=false,active=31
const used=new Set()
const fresh=()=>hex(crypto.getRandomValues(new Uint8Array(20)))
async function setup(){
 if(e)return
 book=await load('fixtures/B.json')
 const artifacts={}
 await Promise.all(['keygen','encrypt','decrypt','bid_validity','clearing','claim','dividend'].map(async n=>{
   artifacts[n]=await load('artifacts/'+n+'.json')
 }))
 const api=await Barretenberg.new({backend:BackendType.Wasm,threads:1,srsSize:131072})
 e=engine(api,artifacts,Noir,UltraHonkBackend)
}
async function clear(){
 if(!state)state=await e.open([...book.bids.slice(0,31),item||book.bids[31]],102)
 return state
}
async function action({op,price,qty,fee,index}){
 await setup()
 if(op==='secret'){secret=random();return {message:'Secret generated · held in this worker'}}
 if(op==='bid'){
   if(live)throw Error('Reset to start another auction')
   secret??=random()
   const input=await e.bid(price,qty,secret,random(),102)
   item=await e.prove('bid_validity',input)
   live=true;state=null
   return {proof:item,kind:'bid_validity'}
 }
 if(op==='tamper'){
   const bad=structuredClone(item||book.bids[31])
   bad.pi[6]=hex(Uint8Array.from(bad.pi[6].slice(2).match(/../g),(x,i)=>parseInt(x,16)^(i===31?1:0)))
   if(await e.verify('bid_validity',bad))throw Error('Unexpected acceptance')
   return {message:'Rejected · ciphertext changed',rejected:true}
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
