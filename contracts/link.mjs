// Prepare deployment records without assuming addresses for either linked library.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
for(const label of ['Bid','Clearing','Claim','Dividend']){
 const n=label+'Verifier'
 const read=x=>JSON.parse(readFileSync('proof-out/'+n+'.sol/'+x+'.json')).bytecode
 const {object,linkReferences}=read(n)
 let code=object.slice(2)
 const libs=[]
 for(const [name,refs] of Object.entries(Object.values(linkReferences)[0])){
   assert.equal(refs.length,1)
   const [{start,length}]=refs
   assert.equal(length,20)
   const lib=read(name)
   assert.equal(Object.keys(lib.linkReferences).length,0)
   libs.push({code:lib.object,start})
   code=code.slice(0,2*start)+'0'.repeat(40)+code.slice(2*start+40)
 }
 assert.equal(libs.length,2)
 assert.match(code,/^[0-9a-f]+$/)
 writeFileSync('proof-out/'+label+'.json',JSON.stringify({code:'0x'+code,libs}))
}

// Keep fork fixture reads small on Forge versions that charge for each JSON buffer.
for (const label of ['A','B','C','D2','D3','D6','D8']) {
  const file='test/fixtures/'+label+'.json'
  if(!existsSync(file))continue
  const {id,bids}=JSON.parse(readFileSync(file,'utf8'))
  assert.ok(bids.length>0 && bids.length<=32)
  bids.forEach((bid,i)=>{
    assert.equal(BigInt(bid.pi[9]),BigInt(id))
    writeFileSync('proof-out/book-'+id+'-'+i+'.json',JSON.stringify(bid))
  })
}
