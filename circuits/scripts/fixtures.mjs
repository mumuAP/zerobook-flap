import {api,e} from './runtime.mjs'
import {seed} from './engine.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dirs=['../contracts/test/fixtures','../web/public/fixtures']
for(const d of dirs)mkdirSync(d,{recursive:true})
try{
for(const label of (process.argv.slice(2).length?process.argv.slice(2):['A','B','C'])){
 const id={A:101,B:102,C:103}[label]
 const bids=[], secrets=[]
 for(let i=0;i<32;i++){
    const secret=await seed('ZeroBook DEMO '+label+i)
    secrets.push(secret)
    let p=i+1,q=10
    if(label==='B'){
        p=i<20?2+(i*13)%19:i<24?30:[32,34,36,38,39,40,41,42][i-24]
        q=i<20?3+(i*7)%15:[8,10,12,10,7,8,9,10,11,12,13,10][i-20]
    }
    if(label==='C')p=Math.max(1,p-13)
    const input=await e.bid(p,q,secret,await seed('ZeroBook DEMO nonce '+label+i),id)
    const bid=await e.prove('bid_validity',input)
    assert.equal(bid.pi.length,11)
    bids.push(bid)
    if(i%8===0)console.log(label,i,bid.ms)
 }
 const state=await e.open(bids,id)
 const clearing=await e.prove('clearing',state.input)
 assert.deepEqual(clearing.result.map(BigInt),[BigInt(state.raised),BigInt(state.sold),BigInt(state.root)])
 const claim=async(i,addr,epoch=0,fee=0)=>e.prove(epoch?'dividend':'claim',await e.spend(state,i,secrets[i],addr,epoch,fee))
 const winner=await claim(31,'0xc0de2001',0,100000000000000n)
 const loser=await claim(0,'0xc0de2002')
 const marginal=await claim(label==='B'?20:22,'0xc0de2003')
 const first=await claim(31,'0xc0de3001',1)
 const second=await claim(31,'0xc0de3002',2)
 const data={id,bids,clearing,winner,loser,marginal,first,second}
 if(label==='A'){
    data.omitted=await e.prove('clearing',(await e.open(bids.slice(0,31),id)).input)
    const p=clearing.proof
    data.forged={...clearing,proof:p.slice(0,202)+(parseInt(p.slice(202,204),16)^1).toString(16).padStart(2,'0')+p.slice(204)}
 }
 console.log(label,state.P,state.sold,state.raised,[bids[0],clearing,winner,first].map(p=>[p.ms,(p.proof.length-2)/2,p.pi.length]))
 for(const d of dirs)writeFileSync(d+'/'+label+'.json',JSON.stringify(data)+'\n')
}
}finally{await api.destroy()}
