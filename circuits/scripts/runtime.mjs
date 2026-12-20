import {Noir} from '@noir-lang/noir_js'
import {Barretenberg,BackendType,UltraHonkBackend} from '@aztec/bb.js'
import {readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {engine} from './engine.mjs'
export const api=await Barretenberg.new({backend:BackendType.Wasm,threads:1,crsPath:resolve('../tools/crs'),srsSize:131072})
export const artifacts=Object.fromEntries(readdirSync('artifacts').filter(x=>x.endsWith('.json')).map(x=>[x.slice(0,-5),JSON.parse(readFileSync('artifacts/'+x))]))
export const e=engine(api,artifacts,Noir,UltraHonkBackend)
