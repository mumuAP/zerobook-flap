import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {dirname,resolve,posix,parse} from 'node:path'
import {compileFunction} from 'node:vm'

// Keep the compiler's virtual file names POSIX on both platforms.
// Scope the path adapter to the pinned CommonJS wrapper, leaving the WASM untouched.
function loadCompiler(){
 const require=createRequire(import.meta.url)
 const name='@noir-lang/noir_wasm'
 if(process.platform!=='win32')return require(name)
 const file=require.resolve(name)
 const local=createRequire(file)
 const mod={exports:{}}
 const wrapper=compileFunction(readFileSync(file,'utf8'),['module','exports','require','__dirname','__filename'],{filename:file})
 wrapper(mod,mod.exports,id=>id==='path'?posix:local(id),dirname(file),file)
 return mod.exports
}
const {compile_program,createFileManager}=loadCompiler()
export async function compile(dir){
 let root=resolve(dir)
 if(process.platform==='win32')root='/'+root.slice(parse(root).root.length).replaceAll('\\','/')
 return compile_program(createFileManager(root))
}
