import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const files=execFileSync('git',['ls-files','--cached','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)
const hits=[],words={}
for(const file of files){
 if(/(^|\/)(\.env[^/]*|[^/]*\.(pem|p12|key))$/i.test(file))hits.push(file)
 if(/^contracts\/lib\/[^/]+$/.test(file)||file.endsWith('.png'))continue
 const s=readFileSync(file,'utf8')
 if(/(?:[A-Z]:[\\/](?:Users|work)[\\/]|gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY|(?:mnemonic|private[_ -]?key|access[_ -]?token)\s*[:=]\s*['"][^'"]{10,})/i.test(s))hits.push(file)
 const matches=s.match(/(?<![a-f0-9])(?:0x)?[a-f0-9]{64}(?![a-f0-9])/gi)||[]
 if(matches.length)words[file]=matches.length
 if(matches.length&&!/(fixtures|src\/verifiers|artifacts)\//.test(file))hits.push(file)
}
console.log('Indexed entries',files.length,'64-hex locations (counts only)',words)
if(hits.length){console.log('Review files:',hits);process.exit(1)}
console.log('No unclassified hits')
