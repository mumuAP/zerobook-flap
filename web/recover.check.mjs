import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync, readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const server = await preview({preview: {host: '127.0.0.1', port: 4192, strictPort: true}})
const url = 'http://127.0.0.1:4192/zerobook-flap/'
const dir = join(tmpdir(), 'zerobook-recover')
mkdirSync(dir, {recursive: true})
const browser = await chromium.launch({channel: 'chrome', headless: true})
const errors = []

async function session() {
  const context = await browser.newContext({acceptDownloads: true, viewport: {width: 1280, height: 720}})
  const page = await context.newPage()
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(180000)
  return {context, page}
}

const wait = async (page, text) => {
  await page.waitForFunction(x => document.body.innerText.includes(x) || document.querySelector('[role=status].warn'), text)
  assert.ok((await page.locator('body').innerText()).includes(text), await page.locator('[role=status]').innerText())
}

try {
  const first = await session()
  assert.equal((await first.page.goto(url + '?step=2')).status(), 200)
  await first.page.getByRole('button', {name: 'Generate secret', exact: true}).click()
  await wait(first.page, 'Secret generated')
  const backupWait = first.page.waitForEvent('download')
  await first.page.getByRole('button', {name: 'Download encrypted key backup', exact: true}).click()
  const backupPath = join(dir, 'zerobook-key-backup.json')
  await (await backupWait).saveAs(backupPath)
  await first.page.getByRole('button', {name: 'Encrypt & prove', exact: true}).click()
  await wait(first.page, '✓ Verified')
  await first.page.keyboard.press('4')
  await first.page.locator('[data-step="4"]').waitFor()
  await first.page.getByRole('button', {name: 'Commit claim packages', exact: true}).click()
  await wait(first.page, 'encrypted claim packages committed')
  const packWait = first.page.waitForEvent('download')
  await first.page.getByRole('button', {name: 'Download encrypted claim package', exact: true}).click()
  const packPath = join(dir, 'zerobook-claim-package.json')
  await (await packWait).saveAs(packPath)
  await first.page.getByRole('button', {name: 'Tamper package', exact: true}).click()
  await wait(first.page, 'tampered claim package detected')
  assert.ok(readFileSync(backupPath, 'utf8').includes('PBKDF2-SHA-256'))
  assert.ok(readFileSync(packPath, 'utf8').includes('"blob"'))
  await first.context.close()

  const second = await session()
  assert.equal((await second.page.goto(url + '?recover=1')).status(), 200)
  await second.page.getByText('simulated ledger').first().waitFor()
  await second.page.getByLabel('Key backup').setInputFiles(backupPath)
  await second.page.getByLabel('Claim package').setInputFiles(packPath)
  await second.page.getByRole('button', {name: 'Import backup and package', exact: true}).click()
  await wait(second.page, 'Backup and claim package restored')
  await second.page.getByRole('button', {name: 'Prove restored claim', exact: true}).click()
  await wait(second.page, '✓ Verified')
  await wait(second.page, 'Claim proved from the restored package')
  console.log('two-session recover and claim OK')
  await second.context.close()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
