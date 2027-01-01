import {Interface} from 'ethers/abi'
import {getAddress} from 'ethers/address'
import {readPortal} from './chain97.mjs'
import deployment from './deployment97.json' with {type:'json'}

// Read-only replay of the Book B proofs against the four verifiers deployed on BSC Testnet.
// Only eth_call is used: no wallet, no signature, no transaction, no funds.
const abi=new Interface(['function verify(bytes,bytes32[]) view returns(bool)'])
export const samples=[
  ['BidVerifier','bids[0]','Encrypted bid validity'],
  ['ClearingVerifier','clearing','Uniform clearing over all 32 slots'],
  ['ClaimVerifier','winner','Token and refund claim'],
  ['DividendVerifier','first','Epoch dividend claim']
]
const pick=(book,path)=>path==='bids[0]'?book.bids[0]:book[path]

export function tamper(proof){
  if(!/^0x([0-9a-f]{2})+$/i.test(proof))throw Error('Unexpected proof encoding')
  const bytes=proof.slice(2)
  if(bytes.length<=200)throw Error('Proof too short')
  // Flip the low bit of byte 100, as scripts/verify-proofs.mjs does.
  const flipped=(parseInt(bytes.slice(200,202),16)^1).toString(16).padStart(2,'0')
  return proof.slice(0,200)+flipped+proof.slice(202)
}

async function call(state,address,proof,pi){
  const data=abi.encodeFunctionData('verify',[proof,pi])
  try{
    const result=await state.rpc('eth_call',[{to:address,data},state.block])
    return abi.decodeFunctionResult('verify',result)[0]===true?'accepted':'rejected'
  }catch(error){
    if(/execution reverted/i.test(error.message))return 'reverted'
    throw error
  }
}

/** @type {(row:any)=>void} */
const noop=()=>{}
export async function checkProofs(book,onStep=noop){
  const state=await readPortal()
  const rows=[]
  for(const [name,path,what] of samples){
    const address=getAddress(deployment.contracts[name].address)
    await state.code(address)
    const {proof,pi}=pick(book,path)
    const original=await call(state,address,proof,pi)
    const modified=await call(state,address,tamper(proof),pi)
    const row={name,what,address,original,modified,proofBytes:(proof.length-2)/2,inputs:pi.length,
      pass:original==='accepted'&&modified!=='accepted'}
    rows.push(row)
    onStep(row)
  }
  const head=await state.rpc('eth_getBlockByNumber',[state.block,false])
  if(head.hash!==state.info.hash)throw Error('Block changed during the checks; run again')
  return {rows,height:state.info.height,time:state.info.time,endpoint:state.endpoint,
    passed:rows.filter(r=>r.pass).length,total:rows.length}
}
