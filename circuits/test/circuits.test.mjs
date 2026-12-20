import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {api,e,artifacts} from '../scripts/runtime.mjs'
import {seed} from '../scripts/engine.mjs'
after(()=>api.destroy())
const read=file=>readFileSync(file,'utf8')
const A=JSON.parse(read('../contracts/test/fixtures/A.json'))
const sec=await seed('ZeroBook DEMO A31')
const bid=await e.bid(32,10,sec,await seed('ZeroBook DEMO nonce A31'),101)
const book=await e.open(A.bids,101)
const w=await e.spend(book,31,sec,'0xc0de2001',0,100000000000000n)
const div=await e.spend(book,31,sec,'0xc0de3001',1)
test('demo parameters agree with Solidity fixtures',()=>{
 const c=read('../contracts/test/Fixtures.sol').replaceAll(/\s/g,'').replaceAll('1e15','1000000000000000')
 const params=JSON.parse(read('../web/src/protocol/params.ts').match(/{.*}/)[0])
 for(const [k,v] of Object.entries(params))assert.ok(c.includes('c.'+k+'='+v+(k==='lotSize'?'ether':'')+';'))
})
test('ABI order matches browser labels',()=>{
 const labels=JSON.parse(read('../web/src/protocol/publicInputs.ts').split(' = ')[1].split(' as const')[0])
 for(const [name,list] of Object.entries(labels)){
 const keys=artifacts[name].abi.parameters.filter(p=>p.visibility==='public').flatMap(p=>p.type.kind==='array'?Array.from({length:p.type.length},(_,i)=>p.name+'['+i+']'):p.name)
 if(name==='clearing')keys.push('raised','sold','alloc_root')
 assert.deepEqual(keys,list)
 }
})
test('Poseidon2 sponge lengths 2..5',async()=>{
 const values=await e.run('hashes',{})
 for(let i=0;i<4;i++)assert.equal(BigInt(values[i]),BigInt(await e.hash(...[1,2,3,4,5].slice(0,i+2))))
})
for(const [name,input,p] of [['bid_validity',bid,A.bids[31]],['clearing',book.input,A.clearing],['claim',w,A.winner],['dividend',div,A.first]]){
 test(name+' witness and proof',async()=>{await e.run(name,input);assert.ok(await e.verify(name,p))})
}
test('A: 32 decryptions and uniform clearing',()=>assert.deepEqual([book.P,book.raised,book.sold],[23,2300,100]))
test('B: marginal fills',async()=>{const b=JSON.parse(read('../contracts/test/fixtures/B.json'));assert.deepEqual((await e.open(b.bids,b.id)).alloc.slice(20,24),[4,5,6,5])})
test('reserve and empty slots',async()=>{const b=await e.open([A.bids[31]],101);assert.equal(b.P,5);assert.equal(b.sold,10);await e.run('clearing',b.input)})
function invalid(label,n,x,change){
 test(label,async()=>{const input=structuredClone(x);change(input);await assert.rejects(e.run(n,input))})
}
invalid('over budget','bid_validity',bid,x=>x.deposit_ticks='319')
invalid('bad ciphertext','bid_validity',bid,x=>x.ct[1]='0')
invalid('omitted opening','clearing',book.input,x=>x.commits[0]='0')
invalid('duplicate tag','clearing',book.input,x=>{for(const k of ['price','qty','tag','commits'])x[k][1]=x[k][0]})
for(const n of [22,24])invalid('wrong P '+n,'clearing',book.input,x=>x.clearing_price=String(n))
for(const i of [38,40])test('mutated settlement input '+i,async()=>{const p=structuredClone(A.clearing);p.pi[i]=p.pi[0];assert.equal(await e.verify('clearing',p),false)})
invalid('wrong path','claim',w,x=>x.path[2]='0')
invalid('wrong nullifier','claim',w,x=>x.nullifier='0')
invalid('tag cannot replace secret','claim',w,x=>x.secret=book.input.tag[31])
invalid('zero allocation dividend','dividend',div,x=>x.alloc='0')
test('epoch separation',()=>assert.notEqual(A.first.pi[3],A.second.pi[3]))
test('fresh recipient binding',async()=>{const p=structuredClone(A.winner);p.pi[4]=p.pi[5];assert.equal(await e.verify('claim',p),false)})
