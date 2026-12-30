import { Interface } from 'ethers/abi'
import { getAddress } from 'ethers/address'
import { id } from 'ethers/hash'
import { formatEther, toBeHex, toQuantity } from 'ethers/utils'

export const portal = '0x000042108465206185A077Edc3F3fd2b49060000'
export const endpoints = [
  'https://bsc-testnet-rpc.publicnode.com',
  'https://bsc-testnet-dataseed.bnbchain.org',
  'https://data-seed-prebsc-1-s1.bnbchain.org:8545'
]
const zero = '0x' + '0'.repeat(40)
const wad = 10n ** 18n
const abi = new Interface([
  'function verify(bytes,bytes32[]) view returns(bool)',
  'function version() view returns(string)',
  'function featureFlags() view returns(uint256)',
  'function SALT_LOCK_FEE() view returns(uint256)',
  'function launchQuoteConfig(uint8,address) view returns(bool,uint256)',
  'function launcherFactoryMultiplier(address) view returns(bool,uint16)',
  'function vaultFactoryMultiplier(address) view returns(bool,uint16)',
  'function getLauncher(address) view returns(address)',
  'function getLaunchVault(address) view returns(address,address)',
  'function launchTaxTokenV2((string,string,string,uint256,bytes32,address,uint8,uint256,uint256,uint16,uint16,uint32,uint32,(uint8,uint16,bytes)[],uint8,uint32,address[],uint256,bytes32,bytes,address),(uint8,address,uint128,bytes),(uint256,bytes))',
  'error LaunchLiquidityTooLow(uint256 quoteUsd,uint256 requiredUsd)',
  'function factorySpecVersion() view returns(string)',
  'function launcherFactory() view returns(address)',
  'function pairedVaultFactory() view returns(address)',
  'function verifiers(uint256) view returns(address)',
  'function token() view returns(address)',
  'function balanceOf(address) view returns(uint256)'
])

const methods = new Set(['eth_chainId','eth_getBlockByNumber','eth_getCode','eth_call',
  'eth_getTransactionReceipt','eth_getTransactionByHash','eth_getTransactionCount','eth_getBalance'])

export function reader(endpoint, request = fetch) {
  let sequence = 0
  return async (method, params = []) => {
    if (!methods.has(method)) throw Error('Read-only RPC')
    const tag = ++sequence
    const response = await request(endpoint, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0', id:tag, method, params}),
      signal:AbortSignal.timeout(14000)
    })
    if (!response.ok) throw Error('HTTP ' + response.status)
    const reply = await response.json()
    if (reply.id !== tag || reply.jsonrpc !== '2.0') throw Error('Unexpected RPC response')
    if (reply.error) throw Object.assign(new Error(reply.error.message), {data:reply.error.data})
    if (!('result' in reply)) throw Error('Missing RPC result')
    return reply.result
  }
}

// A direct V2 call under the default floor. No signature, wallet, salt lock or state override.
// The public salt gives a 7777 clone suffix for the current testnet token implementation.
export function floorCall(half = true) {
  const salt = toBeHex(BigInt(id('ZeroBook Portal read-only check 97 Dec 28')) + 78927n,32)
  const supply = 1000000n * wad
  // Match the 50% EXPLICIT distribution. The 100% pool is a control only.
  const strategy = '0x000051353ef814e4779b692cb2bb3a6cb3710000'
  const pool = half ? supply/2n : supply
  const params = ['ZeroBook','TEST','meta',supply,salt,zero,0,1,pool,300,500,2592000,86400,
    [[1,10000,'0x']],0,0,[],0,toBeHex(0,32),'0x',zero]
  return {to:portal, value:'0x1', data:abi.encodeFunctionData('launchTaxTokenV2',
    [params,half?[1,strategy,supply-pool,'0x']:[0,zero,0,'0x'],[0,'0x']])}
}

export function parseFloor(data, price) {
  if (typeof data !== 'string' || !/^0xa32ef056[0-9a-f]{128}$/i.test(data))
    throw Error('Unexpected Portal revert ' + (typeof data === 'string' ? data.slice(0,10) : 'without data'))
  const [quoted,required] = abi.decodeErrorResult('LaunchLiquidityTooLow',data)
  if (price <= 0n || quoted !== price / wad || required <= quoted) throw Error('Inconsistent floor or quote')
  const minimum = (required * wad + price - 1n) / price
  return {minimum:formatEther(minimum), usd:formatEther(required), quote:formatEther(price),
    selector:data.slice(0,10), revert:'LaunchLiquidityTooLow('+quoted+', '+required+')'}
}

export async function snapshot(rpc) {
  if (BigInt(await rpc('eth_chainId')) !== 97n) throw Error('Expected BSC Testnet (97)')
  const head = await rpc('eth_getBlockByNumber',['latest',false])
  if (!head?.number || !head.hash || !head.timestamp) throw Error('No latest block')
  const block = head.number
  const read = async (address,name,args=[],at=block) => {
    const data = abi.encodeFunctionData(name,args)
    const result = await rpc('eth_call',[{to:address,data},at])
    return abi.decodeFunctionResult(name,result)
  }
  const code = async address => {
    const hex = await rpc('eth_getCode',[getAddress(address),block])
    if (!/^0x([0-9a-f]{2})+$/i.test(hex)) throw Error('Missing code at '+address)
    return (hex.length-2)/2
  }
  const [portalBytes,[version],[flags],[fee],[enabled,price]] = await Promise.all([
    code(portal),read(portal,'version'),read(portal,'featureFlags'),read(portal,'SALT_LOCK_FEE'),
    read(portal,'launchQuoteConfig',[0,zero])
  ])
  if (!enabled) throw Error('Native quote disabled')
  async function probe(half) {
    try { await rpc('eth_call',[floorCall(half),block]) }
    catch (err) {
      if (!err.data) throw err
      return parseFloor(err.data,price)
    }
    throw Error('No floor revert. Check Portal rules.')
  }
  const [floor,fullPool] = await Promise.all([probe(true),probe(false)])
  return {rpc, read, code, block, info:{
    chainId:97, height:Number(BigInt(block)), hash:head.hash, time:new Date(Number(BigInt(head.timestamp))*1000).toISOString(),
    portal,portalBytes,version,flags:flags.toString(),saltFee:formatEther(fee),...floor,fullPool
  }}
}

export async function readPortal() {
  const failures=[]
  for (const endpoint of endpoints) {
    try {
      const state=await snapshot(reader(endpoint))
      return {...state,endpoint}
    } catch (error) {
      failures.push(new URL(endpoint).host+' · '+error.message)
    }
  }
  throw Error(failures.join(' / '))
}
