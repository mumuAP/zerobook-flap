import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {reader,parseFloor,snapshot,portal,floorCall} from '../web/src/protocol/chain97.mjs'
import {inspectDeployment,source,receipt,names} from '../web/src/protocol/verify97.mjs'
const {Interface,toBeHex,getAddress}=createRequire(new URL('../web/package.json',import.meta.url))('ethers')
const wad=10n**18n
const address=n=>getAddress(toBeHex(n,20))
const hash=n=>toBeHex(n,32)
const low=(quote,required)=>'0xa32ef056'+hash(quote).slice(2)+hash(required).slice(2)
const empty={chainId:97,contracts:{},transactions:{}}

test('rejects writing methods before any request',async()=>{
 let calls=0
 const rpc=reader('unused',async()=>{calls++})
 await assert.rejects(rpc('eth_sendRawTransaction'),/Read-only/)
 assert.equal(calls,0)
})
test('rejects a wrong network before any contract read',async()=>{
 const calls=[]
 await assert.rejects(snapshot(async m=>{calls.push(m);return '0x1'}),/Testnet/)
 assert.deepEqual(calls,['eth_chainId'])
})
test('two distinct 1 wei read-only probes and exact rounding',()=>{
 assert.equal(floorCall().to,portal)
 assert.equal(floorCall().value,'0x1')
 assert.notEqual(floorCall().data,floorCall(false).data)
 assert.equal(parseFloor(low(600,1500n*wad),600n*wad).minimum,'2.5')
 assert.equal(parseFloor(low(600,750n*wad),600n*wad).minimum,'1.25')
 assert.equal(parseFloor(low(3,wad),3n*wad).minimum,'0.333333333333333334')
})
test('rejects unknown, truncated and inconsistent revert data',()=>{
 assert.throws(()=>parseFloor('0x12345678',wad),/Unexpected/)
 assert.throws(()=>parseFloor('0xa32ef056',wad),/Unexpected/)
 assert.throws(()=>parseFloor(low(600,1500n*wad),500n*wad),/Inconsistent/)
})
test('empty manifest cannot generate evidence',async()=>{
 assert.deepEqual(await inspectDeployment({},empty),{contracts:[],transactions:[]})
 await assert.rejects(inspectDeployment({},{...empty,chainId:1}),/network/)
 await assert.rejects(inspectDeployment({},{...empty,transactions:{other:'0x'}}),/Unknown/)
})
test('Sourcify requires address, network and both exact matches',async()=>{
 const exact={address:address(1),chainId:'97',creationMatch:'exact_match',runtimeMatch:'exact_match'}
 const fake=changes=>async()=>Response.json({...exact,...changes})
 assert.equal(await source(exact.address,fake({})),'exact_match')
 assert.notEqual(await source(exact.address,fake({creationMatch:'match'})),'exact_match')
 assert.notEqual(await source(exact.address,fake({runtimeMatch:null})),'exact_match')
 assert.equal(await source(exact.address,async()=>new Response(null,{status:404})),'no record')
 await assert.rejects(source(exact.address,fake({chainId:1})),/Wrong/)
 await assert.rejects(source(exact.address,fake({address:address(2)})),/Wrong/)
})
test('rejects failed receipts and mismatched blocks or chains',async()=>{
 const id=hash(1)
 const state=(status,blockHash,chainId)=>({block:'0x9',rpc:async m=>({
   from:address(3),to:address(4),blockNumber:'0x5',...(m==='eth_getTransactionReceipt'?
   {status,transactionHash:id,blockHash:hash(5)}:{hash:id,blockHash,chainId})
 })})
 await assert.rejects(receipt(state('0x0',hash(5),97),id),/mismatched/)
 await assert.rejects(receipt(state('0x1',hash(6),97),id),/mismatched/)
 await assert.rejects(receipt(state('0x1',hash(5),1),id),/mismatched/)
 await receipt(state('0x1',hash(5),97),id)
})

// In-memory ABI fixtures only. Nothing from this test enters the public manifest.
test('binds factory pair, transaction targets, relayer, recipient and balance history',async t=>{
 const abi=new Interface([
   'function newLauncher(address,bytes)','function settle(bytes,uint64,uint64,uint64,bytes32)',
   'function claim(bytes,bytes32,uint64,address,address,uint256)',
   'function claimDividend(bytes,uint256,bytes32,uint64,address,address,uint256)',
   'event Created(address indexed launcher,address indexed creator,uint256 indexed id)',
   'event Settled(uint64 price,uint64 raisedTicks,uint64 sold,bytes32 root,address token,address pool)',
   'event Paid(bytes32 indexed id,address indexed recipient,uint256 amount,uint256 fee)'
 ])
 const [lf,vf,l,v,token,relay,user,other]=Array.from({length:8},(_,i)=>address(i+100))
 const manifest={chainId:97,contracts:Object.fromEntries(names.map((name,i)=>[name,{address:[lf,vf][i-4]??address(i+20)}])),transactions:{}}
 t.mock.method(globalThis,'fetch',async url=>Response.json({address:url.split('/').pop(),chainId:97,creationMatch:'exact_match',runtimeMatch:'exact_match'}))
 const records=new Map()
 function add(method,to,args,emitter,event,values){
   const block=records.size+2,id=hash(block)
   const common={from:relay,to,blockNumber:toBeHex(block),blockHash:hash(block+100)}
   const log={address:emitter,...abi.encodeEventLog(event,values)}
   manifest.transactions[method]=id
   records.set(id,{tx:{...common,chainId:97,hash:id,input:abi.encodeFunctionData(method,args)},
     r:{...common,status:'0x1',transactionHash:id,logs:[log]}})
 }
 add('newLauncher',portal,[lf,'0x'],lf,'Created',[l,relay,1])
 add('settle',l,['0x',30,3000,100,hash(6)],l,'Settled',[30,3000,100,hash(6),token,address(12)])
 add('claim',l,['0x',hash(7),10,user,relay,5],l,'Paid',[hash(7),user,30,5])
 add('claimDividend',v,['0x',1,hash(8),10,other,relay,0],v,'Paid',[hash(8),other,10,0])
 let nonce='0x0'
 const state={block:'0x8',code:async()=>90,
   read:async(a,m,args)=>({
     factorySpecVersion:[a===lf?'lf-v1':'pl-v1'],launcherFactoryMultiplier:[false,10000],
     vaultFactoryMultiplier:[false,10000],pairedVaultFactory:[vf],launcherFactory:[lf],
     verifiers:[address(20+Number(args?.[0]??0))],getLauncher:[lf],getLaunchVault:[v,vf],token:[token],balanceOf:[50n]
   })[m],
   rpc:async(m,[id])=>{
     if(m==='eth_getTransactionByHash')return records.get(id).tx
     if(m==='eth_getTransactionReceipt')return records.get(id).r
     if(m==='eth_getCode')return '0x'
     if(m==='eth_getTransactionCount')return nonce
     if(m==='eth_getBalance')return '0x0'
     throw Error('unexpected method')
   }}
 const result=await inspectDeployment(state,manifest)
 assert.equal(result.contracts.length,6)
 assert.equal(result.transactions[2].payment.netWei,'25')
 assert.equal(result.transactions[3].payment.zeroNonce,true)
 nonce='0x1'
 assert.equal((await inspectDeployment(state,manifest)).transactions[2].payment.zeroNonce,false)
 const claim=records.get(manifest.transactions.claim)
 claim.tx.from=claim.r.from=other
 await assert.rejects(inspectDeployment(state,manifest),/Unbound/)
})
