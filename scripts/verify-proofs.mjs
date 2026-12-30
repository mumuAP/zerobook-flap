import {readFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
import {readPortal} from '../web/src/protocol/chain97.mjs'

const json = async path => JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'))
const {contracts,chainId}=await json('../web/src/protocol/deployment97.json')
const book=await json('../contracts/test/fixtures/B.json')
const samples={BidVerifier:book.bids[0],ClearingVerifier:book.clearing,
  ClaimVerifier:book.winner,DividendVerifier:book.first}
assert.equal(chainId,97)
const state=await readPortal()
const results=[]
for(const [name,{proof,pi}] of Object.entries(samples)){
  const {address}=contracts[name]
  await state.code(address)
  const [valid]=await state.read(address,'verify',[proof,pi])
  assert.equal(valid,true,name+' rejected the original proof')
  // Flip the low bit of byte 100, leaving the length and all public inputs intact.
  const bytes=Buffer.from(proof.slice(2),'hex')
  assert(bytes.length>100)
  bytes[100]^=1
  let invalid
  try {
    const [accepted]=await state.read(address,'verify',['0x'+bytes.toString('hex'),pi])
    assert.equal(accepted,false,name+' accepted a modified proof')
    invalid='false'
  } catch(error) {
    if(!/execution reverted/i.test(error.message))throw error
    invalid='revert'
  }
  results.push({name,address,valid,invalid})
}
const head=await state.rpc('eth_getBlockByNumber',[state.block,false])
assert.equal(head.hash,state.info.hash,'Block changed during proof checks')
console.log(JSON.stringify({chainId,method:'eth_call',block:state.info.height,
  blockHash:head.hash,time:state.info.time,results},null,2))
