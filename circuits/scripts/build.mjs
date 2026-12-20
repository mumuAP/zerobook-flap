import {compile} from './compiler.mjs'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {Barretenberg,BackendType,UltraHonkBackend} from '@aztec/bb.js'
import assert from 'node:assert/strict'
const check=process.argv.includes('--check')
const api=await Barretenberg.new({backend:BackendType.Wasm,threads:1,crsPath:resolve('../tools/crs'),srsSize:131072})
const dest='../contracts/src/verifiers'
for(const dir of ['artifacts','../web/public/artifacts',dest])mkdirSync(dir,{recursive:true})
try {
 for(const name of ['keygen','encrypt','decrypt','hashes','bid_validity','clearing','claim','dividend']){
    const contract=({bid_validity:'Bid',clearing:'Clearing',claim:'Claim',dividend:'Dividend'})[name]
    const {program:p}=await compile(contract?name:'helpers/'+name)
    const artifact={noir_version:p.noir_version,abi:p.abi,bytecode:p.bytecode,debug_symbols:p.debug_symbols,file_map:{}}
    for(const dir of ['artifacts','../web/public/artifacts']){
      const file=dir+'/'+name+'.json'
      if(check)assert.deepEqual(JSON.parse(readFileSync(file)),artifact)
      else writeFileSync(file,JSON.stringify(artifact)+'\n')
    }
    if(contract){
      const [gates]=await api.acirGetCircuitSizes(gunzipSync(Buffer.from(p.bytecode,'base64')),true,false)
      console.log(name,gates,'gates')
      const b=new UltraHonkBackend(p.bytecode,api), opts={verifierTarget:'evm'}
      const sol=(await b.getSolidityVerifier(await b.getVerificationKey(opts),opts)).replace('contract HonkVerifier ', 'contract '+contract+'Verifier ')
      const out=dest+'/'+contract+'Verifier.sol'
      if(check)assert.equal(readFileSync(out,'utf8'),sol)
      else writeFileSync(out,sol)
    }
 }
}finally{await api.destroy()}
