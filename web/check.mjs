import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const online=!!process.argv[2]
const server=online?null:await preview({preview:{host:'127.0.0.1',port:4191,strictPort:true}})
const url=process.argv[2]||'http://127.0.0.1:4191/zerobook-flap/'
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],codes=new Map()
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
page.on('pageerror',e=>errors.push(e.message.slice(0,180)))
page.on('requestfailed',r=>errors.push([r.url().split('?')[0],r.failure()]))
page.on('response',r=>{if(/json|crs\.aztec/.test(r.url()))codes.set(r.url(),r.status());if(r.status()>=400)errors.push(r.url()+' '+r.status())})
page.setDefaultTimeout(online?300000:100000)
const click=name=>page.getByRole('button',{name,exact:true}).click()
const wait=async text=>{
 await page.waitForFunction(x=>document.body.innerText.includes(x)||document.querySelector('[role=status].warn'),text)
 assert.ok((await page.locator('body').innerText()).includes(text),await page.locator('[role=status]').innerText())
}
const key=async n=>{
 await page.locator('[data-step]').waitFor()
 for(let attempt=0;attempt<4;attempt++){
  const target=page.locator('[data-step="'+n+'"]')
  if(await target.isVisible())return
  await page.keyboard.press(String(n))
  try{await target.waitFor({timeout:5000});return}
  catch(e){if(attempt===3)throw e}
 }
}
const dir=online?'../tools/live':'../screenshots'
mkdirSync(dir,{recursive:true})
const snap=async n=>{
 await page.waitForTimeout(450)
 console.log(n,await page.locator('.result').allInnerTexts(),await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]))
 await page.screenshot({path:dir+'/'+n+'.png'})
}
try{
 console.log('HTTP',(await page.goto(url)).status(),'isolated',await page.evaluate(()=>crossOriginIsolated))
 assert.equal(await page.evaluate(()=>crossOriginIsolated),false)
 await page.locator('tbody tr').first().waitFor()
 await snap('01-overview')
 await click('Next →')
 await click('Generate secret');await wait('Secret generated')
 await click('Encrypt & prove');await wait('✓ Verified');await snap('02-bid')
 await click('Tamper with ciphertext');await wait('Rejected · ciphertext');console.log('tamper rejected')
 await key(3);await click('Verify reference');await wait('✓ Verified');console.log('reference verified')
 await click('Re-prove live');await wait('Proof bound');await snap('03-clearing')
 await key(4);await click('Prove claim');await wait('✓ Verified');await snap('04-claim')
 await click('Double-claim');await wait('Rejected · nullifier');console.log('double rejected')
 await key(5);await click('Prove epoch 1');await wait('✓ Verified');await click('Prove epoch 2');await page.locator('.result').nth(1).waitFor();await snap('05-dividends')
 await key(6);await snap('06-evidence')
 await page.goto(url+'?demo=step',{waitUntil:'networkidle'})
 await page.locator('[data-step="1"]').waitFor()
 for(let i=1;i<=6;i++)await key(i)
 await key(1)
 for(let i=2;i<=6;i++){await click('Next →');await page.locator('[data-step="'+i+'"]').waitFor()}
 await page.waitForFunction(()=>!document.querySelector('.pulse'))
 const operations=[]
 page.on('console',m=>{if(m.text().includes('Generated proof for circuit'))operations.push(m.text())})
 await page.goto(url+'?demo=auto&speed=fast')
 await page.locator('[data-step="6"]').waitFor()
 await page.waitForFunction(()=>document.querySelector('.progress').style.width==='100%')
 console.log('step and autoplay reached closing card',operations.length,'proof messages')
 assert.equal(operations.length,5,'autoplay proof count')
 await page.setViewportSize({width:390,height:844})
 for(let i=1;i<=6;i++){await key(i);await page.waitForTimeout(400);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 console.log('mobile widths OK')
 assert.ok([...codes.keys()].some(x=>x.includes('crs.aztec')))
 assert.ok([...codes.values()].every(x=>[200,206,304].includes(x)))
 assert.deepEqual(errors,[])
}finally{
 console.log('responses',Object.fromEntries(codes),'errors',errors)
 console.log('status',await page.locator('[role=status]').allTextContents())
 await browser.close();await server?.close()
}
