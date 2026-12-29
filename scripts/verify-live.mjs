import {readFile} from 'node:fs/promises'
import {verifyLive} from '../web/src/protocol/verify97.mjs'
const file = new URL('../web/src/protocol/deployment97.json', import.meta.url)
try {
  const result = await verifyLive(JSON.parse(await readFile(file,'utf8')))
  console.log(JSON.stringify(result,null,2))
  if(process.argv.includes('--require-deployed') &&
    (result.contracts.length !== 6 || result.contracts.some(c=>c.source!=='exact_match' || !c.txHash))) {
    throw Error('Six deployment receipts and exact source matches are required')
  }
} catch(error) {
  console.error(error.message)
  process.exitCode=1
}
