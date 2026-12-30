import {Interface} from 'ethers/abi'
import {getAddress} from 'ethers/address'
import {toQuantity} from 'ethers/utils'
import {portal,readPortal} from './chain97.mjs'

export const names=['BidVerifier','ClearingVerifier','ClaimVerifier','DividendVerifier',
  'ZeroBookLauncherFactory','ZeroBookVaultFactory']
const abi=new Interface([
  'function newLauncher(address,bytes)',
  'function settle(bytes,uint64,uint64,uint64,bytes32)',
  'function claim(bytes,bytes32,uint64,address,address,uint256)',
  'function claimDividend(bytes,uint256,bytes32,uint64,address,address,uint256)',
  'event Created(address indexed launcher,address indexed creator,uint256 indexed id)',
  'event Settled(uint64 price,uint64 raisedTicks,uint64 sold,bytes32 root,address token,address pool)',
  'event Paid(bytes32 indexed id,address indexed recipient,uint256 amount,uint256 fee)'
])
function check(ok,message) { if(!ok) throw Error(message) }

export async function source(address,request=fetch){
  const r=await request('https://sourcify.dev/server/v2/contract/97/'+getAddress(address),
    {signal:AbortSignal.timeout(12000)})
  if(r.status===404)return 'no record'
  if(!r.ok)throw Error('Sourcify HTTP '+r.status)
  const s=await r.json()
  check(Number(s.chainId)===97 && getAddress(s.address)===getAddress(address),'Wrong Sourcify record')
  return s.creationMatch==='exact_match' && s.runtimeMatch==='exact_match'
    ? 'exact_match' : 'creation '+(s.creationMatch??'unknown')+' / runtime '+(s.runtimeMatch??'unknown')
}

export async function receipt(state,hash){
  check(/^0x[0-9a-f]{64}$/i.test(hash),'Invalid transaction hash')
  const [r,tx]=await Promise.all([state.rpc('eth_getTransactionReceipt',[hash]),state.rpc('eth_getTransactionByHash',[hash])])
  check(r && tx && r.status==='0x1' && r.transactionHash===hash && tx.hash===hash &&
    tx.blockHash===r.blockHash && tx.blockNumber===r.blockNumber && tx.from===r.from && tx.to===r.to &&
    BigInt(r.blockNumber)<=BigInt(state.block) && BigInt(tx.chainId)===97n,'Unconfirmed or mismatched transaction')
  return {r,tx}
}
function event(r,emitter,name){
  const log=r.logs.find(l=>getAddress(l.address)===emitter && l.topics[0]===abi.getEvent(name).topicHash)
  check(log,'Missing '+name+' event')
  return abi.decodeEventLog(name,log.data,log.topics)
}
async function payment(state,token,args,r,tx){
  const [note,allocation,recipient,relayer,fee]=args.slice(-5)
  const paid=event(r,getAddress(tx.to),'Paid')
  check(getAddress(tx.from)===relayer && recipient!==relayer && paid.recipient===recipient &&
    paid.id===note && paid.fee===fee,'Unbound relayer or payment')
  const result={recipient,relayer,allocation:String(allocation),feeWei:String(fee),netWei:String(paid.amount-fee)}
  // Block boundaries are not transaction-level deltas. Historical state may be pruned.
  async function balances(at){
    const [nonce,balance,[tokens],code]=await Promise.all([
      state.rpc('eth_getTransactionCount',[recipient,at]),state.rpc('eth_getBalance',[recipient,at]),
      state.read(token,'balanceOf',[recipient],at),state.rpc('eth_getCode',[recipient,at])
    ])
    return {nonce:BigInt(nonce).toString(),wei:BigInt(balance).toString(),tokens:tokens.toString(),noCode:code==='0x'}
  }
  try {
    const before=await balances(toQuantity(BigInt(r.blockNumber)-1n))
    const after=await balances(r.blockNumber)
    return {...result,before,after,zeroNonce:[before,after].every(b=>b.nonce==='0' && b.noCode)}
  } catch {return {...result,history:'unavailable · zero nonce not established'}}
}

async function history(state,addresses,transactions){
  const records=[]
  let launcher,token,vault
  for(const method of ['newLauncher','settle','claim','claimDividend']){
    const hash=transactions[method]
    if(!hash)continue
    const {r,tx}=await receipt(state,hash)
    const target=method==='newLauncher'?portal:method==='claimDividend'?vault:launcher
    check(target && getAddress(tx.to)===target,'Wrong target or missing previous receipt')
    const args=abi.decodeFunctionData(method,tx.input)
    const record={method,hash,block:Number(BigInt(r.blockNumber))}
    if(method==='newLauncher'){
      const factory=addresses.ZeroBookLauncherFactory
      check(factory && args[0]===factory,'Unknown factory')
      launcher=event(r,factory,'Created').launcher
      check((await state.read(portal,'getLauncher',[launcher]))[0]===factory,'Launcher not registered')
      await state.code(launcher)
      record.launcher=launcher
    }else if(method==='settle'){
      token=event(r,launcher,'Settled').token
      const [v,f]=await state.read(portal,'getLaunchVault',[token])
      check(f===addresses.ZeroBookVaultFactory && (await state.read(launcher,'token'))[0]===token,'Wrong vault or token')
      await state.code(v)
      vault=v
      Object.assign(record,{token,vault})
    }else{
      check(token,'Missing settlement receipt')
      record.payment=await payment(state,token,args,r,tx)
    }
    records.push(record)
  }
  return records
}

export async function inspectDeployment(state,manifest){
  check(manifest.chainId===97,'Wrong deployment network')
  const addresses={},contracts=[]
  for(const key of Object.keys(manifest.contracts))check(names.includes(key),'Unknown contract '+key)
  for(const key of Object.keys(manifest.transactions))
    check(['newLauncher','settle','claim','claimDividend'].includes(key),'Unknown transaction '+key)
  for(const name of names){
    const entry=manifest.contracts[name]
    if(!entry)continue
    const address=getAddress(entry.address)
    check(!Object.values(addresses).includes(address),'Repeated address')
    addresses[name]=address
    const [bytes,sourceStatus,creation]=await Promise.all([
      state.code(address),source(address),entry.txHash?receipt(state,entry.txHash):null
    ])
    const record={name,address,bytes,source:sourceStatus}
    if(creation){
      const {r,tx}=creation
      check(tx.to===null && getAddress(r.contractAddress)===address,'Wrong creation receipt')
      record.txHash=entry.txHash
    }
    if(name.endsWith('Factory')){
      const isLauncher=name==='ZeroBookLauncherFactory'
      const [spec]=await state.read(address,'factorySpecVersion')
      check(spec===(isLauncher?'lf-v1':'pl-v1'),'Unexpected factory specification')
      const [enabled,bps]=await state.read(portal,isLauncher?'launcherFactoryMultiplier':'vaultFactoryMultiplier',[address])
      Object.assign(record,{spec,enabled,bps:Number(bps)})
    }
    contracts.push(record)
  }
  const lf=addresses.ZeroBookLauncherFactory, vf=addresses.ZeroBookVaultFactory
  if(lf && vf)check((await state.read(lf,'pairedVaultFactory'))[0]===vf &&
      (await state.read(vf,'launcherFactory'))[0]===lf,'Factories are not paired')
  if(lf)for(let i=0;i<4;i++){
    if(addresses[names[i]])check((await state.read(lf,'verifiers',[i]))[0]===addresses[names[i]],'Wrong verifier binding')
  }
  return {contracts,transactions:await history(state,addresses,manifest.transactions)}
}

export async function verifyLive(manifest){
  const state=await readPortal()
  const live=await inspectDeployment(state,manifest)
  return {endpoint:state.endpoint,...state.info,...live,
    status:live.contracts.length===names.length && live.contracts.every(c=>c.txHash && c.source==='exact_match')
      ? 'Six creation receipts confirmed. Both factories are paired and all four verifiers are bound. Sourcify matched creation and runtime code exactly.'
      : live.contracts.length?'Only listed records checked':'No ZeroBook deployment supplied. No Sourcify or receipt claim.'}
}
