import {compile} from './compiler.mjs'
import {Noir} from '@noir-lang/noir_js'
import {Barretenberg, BackendType, UltraHonkBackend} from '@aztec/bb.js'
import {resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const {program} = await compile('spike_clearing')
console.log('Noir',program.noir_version)
const api = await Barretenberg.new({threads:1,backend:BackendType.Wasm,crsPath:resolve('../tools/crs'),srsSize:131072})
const hex=b=>Buffer.from(b).toString('hex')
const word=n=>Buffer.from(BigInt(n).toString(16).padStart(64,'0'),'hex')
const dir=resolve('../tools/smoke')
mkdirSync(dir+'/src',{recursive:true})
mkdirSync(dir+'/test',{recursive:true})
try {
 const [gates,dyadic]=await api.acirGetCircuitSizes(gunzipSync(Buffer.from(program.bytecode,'base64')),true,false)
 console.log({gates,dyadic})
 const price=Array.from({length:32},(_,i)=>String(i+1)),qty=price.map(()=>'10'),secret=price.map((_,i)=>String(1000+7*i))
 const commits=[]
 for(const [i,p] of price.entries()){
   const {hash}=await api.pedersenHash({inputs:[p,qty[i],secret[i]].map(word),hashIndex:0})
   commits.push('0x'+hex(hash))
 }
 const t=performance.now()
 const {witness,returnValue}=await new Noir(program).execute({price,qty,secret,commits,clearing:'23',supply:'100',deposit:'1000'})
 const witnessMs=Math.round(performance.now()-t)
 assert.equal(BigInt(returnValue[0]),2300n)
 const backend=new UltraHonkBackend(program.bytecode,api),options={verifierTarget:'evm'}
 const start=performance.now()
 const pd=await backend.generateProof(witness,options)
 const proveMs=Math.round(performance.now()-start)
 assert.equal(pd.publicInputs.length,37)
 assert.equal(await backend.verifyProof(pd,options),true)
 console.log({raised:Number(returnValue[0]),witnessMs,proveMs,bytes:pd.proof.length,inputs:pd.publicInputs.length,verified:true})
 const vk=await backend.getVerificationKey(options)
 writeFileSync(dir+'/src/SmokeVerifier.sol',await backend.getSolidityVerifier(vk,options))
 writeFileSync(dir+'/foundry.toml','[profile.default]\nsolc_version="0.8.30"\nevm_version="cancun"\noptimizer=true\noptimizer_runs=1\nvia_ir=false\n')
 writeFileSync(dir+'/test/Smoke.t.sol',`// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import {HonkVerifier} from "../src/SmokeVerifier.sol";
contract SmokeTest {
    event log_named_uint(string key, uint value);
    function rejects(HonkVerifier v, bytes memory proof, bytes32[] memory pi) private view {
        try v.verify(proof,pi) returns(bool ok){ require(!ok,"tamper accepted"); } catch {}
    }
    function testSmoke() external {
        HonkVerifier v=new HonkVerifier();
        emit log_named_uint("Verifier bytes",address(v).code.length);
        require(address(v).code.length<24576);
        bytes memory proof=hex"${hex(pd.proof)}";
        bytes32[] memory pi=new bytes32[](37);
        ${pd.publicInputs.map((x,i)=>'pi['+i+']=bytes32(uint256('+x+'));').join('\n        ')}
        uint start=gasleft();
        require(v.verify(proof,pi));
        emit log_named_uint("Verify gas",start-gasleft());
        proof[100]^=bytes1(uint8(1));
        rejects(v,proof,pi);
        proof[100]^=bytes1(uint8(1));
        pi[32]^=bytes32(uint256(1));
        rejects(v,proof,pi);
    }
}`)
} finally {await api.destroy()}
const forge=resolve('../tools/foundry/forge.exe'),solc=resolve('../tools/solc-verifier.exe')
execFileSync(existsSync(forge)?forge:'forge',['test','-vv',...(existsSync(solc)?['--use',solc]:[])],{cwd:dir,stdio:'inherit'})





