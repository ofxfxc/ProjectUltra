/** @file 离线单页显式导入本地 ESM。通过公开控件与诊断下载检验，不读取私有游戏变量。 */
import { openChrome } from '../tools/chrome.mjs'
import { firefox } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const browser = process.env.USE_FIREFOX ? await firefox.launch() : await openChrome()
const mod = (name, code) => ({ name, mimeType: 'text/javascript', buffer: Buffer.from(code) })
const probe = mod(
  'probe.mjs',
  `
export default ({layers,engine})=>({
 id:'sample/check',api:engine.pluginAPI,requires:['ultra/afterglow'],
 setup(api){
  api.forBattles((battle,life)=>{
    life.on('menu:before',e=>{
      e.cancel('sealed')
      life.emit('user:thunder',{x:1},'west')
    },{once:true,target:'attack'})
    layers.enemy.wrap(life,()=>{throw Error('paint failure')})
  })
 }
})`,
)
const demo = fileURLToPath(new URL('../addons/afterglow.mjs', import.meta.url))
const events = []
try {
  const page = await browser.newPage({ viewport: { width: 1330, height: 806 } })
  page.setDefaultTimeout(14500)
  page.on('pageerror', (e) => events.push('error ' + e.message))
  const url = new URL('../index.html?debug=1&lang=en', import.meta.url)
  if (!process.env.USE_FIREFOX) {
    const content = await readFile(url)
    url.href = 'http://127.0.0.1/standalone?debug=1&lang=en'
    await page.route(url.href, (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: content }),
    )
  }
  page.on('request', (r) => {
    if (r.url() !== url.href && !/^(blob:|data:)/.test(r.url())) events.push(r.url())
  })
  await page.goto(url.href)
  await page.context().setOffline(true)
  await page.click('#events summary')
  await page.check('#trace-run')
  await page.click('#addons summary')
  const load = (files) => page.setInputFiles('#addon-file', files)
  const status = (part) => page.locator('#addon-message').filter({ hasText: part }).waitFor()
  await load([mod('wrong.js', 'export default {id:"wrong", api:2, setup(){}}')])
  await status('plugin-api')
  await load(demo)
  await status('ultra/afterglow')
  await load(probe)
  await status('sample/check')
  await page.locator('#trace-errors').filter({ hasText: 'paint failure' }).waitFor()
  await page.click('#tools-close')
  await page.keyboard.press('z')
  await page.keyboard.press('F3')
  await page.fill('#trace-filter', 'thunder')
  await page.locator('#trace-chain').filter({ hasText: 'user:thunder' }).waitFor()
  assert.match(await page.textContent('#trace-chain'), /menu:before.*sealed/)
  assert.equal(await page.locator('#trace-events option').count(), 1)
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#trace-export')])
  const data = JSON.parse(await readFile(await file.path(), 'utf8'))
  const parent = data.events.find((r) => r.type === 'menu:before')
  assert.equal(data.events.find((r) => r.type === 'user:thunder').parent, parent.id)
  assert.ok(data.issues.some((e) => e.owner === 'sample/check' && e.site === 'enemy' && e.count === 1))
  assert.deepEqual(data.plugins, ['ultra/afterglow', 'sample/check'])
  assert.ok(!data.events.some((e) => 'data' in e || e.type === 'battle:step'))
  const remove = page.locator('#addon-active button')
  await remove.first().click()
  await status('depend on')
  assert.equal(await remove.count(), 2)
  await remove.last().click()
  await remove.first().click()
  assert.equal(await remove.count(), 0)
  await page.click('#trace-clear')
  await page.locator('#trace-errors[data-empty]').waitFor()
  await page.click('#tools-close')
  await page.keyboard.press('z')
  await page.waitForSelector('#screen[data-state^="battle/target/"]')
  assert.deepEqual(events, [])
  console.log(
    'PASS ' +
      browser.browserType().name() +
      ' · 离线加载扩展、API 校验、战斗热装、可撤销错误、事件因果链和导出诊断',
  )
} finally {
  await browser.close()
}
