/** @file 离线单页显式导入本地 ESM。通过公开控件与诊断下载检验，不读取私有游戏变量。 */
import { openChrome } from '../tools/chrome.mjs'
import { pluginKit, styles } from '../src/player/index.ts'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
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
  await page.keyboard.press('F3')
  await page.click('#bubbles summary')
  await page.selectOption('#bubble-target', { label: 'Reel · relay #2' })
  const sample = 'Test dialogue never exported. '
  await page.fill('#bubble-line', sample.repeat(6))
  await page.fill('#bubble-size', '26')
  await page.fill('#bubble-font', 'Cormorant Garamond')
  assert.ok(await page.isChecked('#bubble-balance'))
  await page.uncheck('#bubble-balance')
  await page.selectOption('#bubble-align', 'right')
  await page.fill('#bubble-fg', '#fffefa')
  assert.match(await page.textContent('#bubble-contrast'), /1.00/)
  await page.fill('#bubble-fg', '#180078')
  assert.equal(await page.textContent('#bubble-contrast'), '')
  assert.match(await page.textContent('#bubble-page'), /^1 \/ .*26px/)
  await page.click('#bubble-next')
  assert.match(await page.textContent('#bubble-page'), /^2 \//)
  await page.click('#bubble-prev')
  assert.equal(await page.isDisabled('#bubble-prev'), true)
  await page.check('#bubble-live')
  await page.locator('#addon-active').filter({ hasText: 'workshop/preview-bubble' }).waitFor()
  const [design] = await Promise.all([page.waitForEvent('download'), page.click('#bubble-export')])
  assert.match(design.suggestedFilename(), /^ultra-bubble-\d+\.mjs$/)
  const source = await readFile(await design.path(), 'utf8')
  assert.ok(!source.includes(sample))
  await page.click('#bubble-reset')
  assert.equal(await page.isChecked('#bubble-live'), false)
  assert.equal(await page.inputValue('#bubble-font'), '')
  assert.ok(await page.isChecked('#bubble-balance'))
  await page.waitForSelector('#addon-active button', { state: 'detached' })
  await load(mod(design.suggestedFilename(), source))
  await status('bubble/design-')
  assert.equal(await remove.count(), 1)
  const author = await import('data:text/javascript,' + encodeURIComponent(source))
  const game = new Game(project)
  const battle = game.encounter('relay')
  const [id] = game.plugins.install(author.default(pluginKit()))
  const apply = (source, b = battle) =>
    styles.bubble.resolve(b.events, { size: 16 }, { battle: b, line: { source } })
  assert.deepEqual(apply(0), { size: 16 })
  assert.equal(apply(1).size, 26)
  assert.equal(apply(1).align, 'right')
  assert.equal(apply(1).font, '"Cormorant Garamond"')
  assert.equal(apply(1).balance, false)
  assert.equal(apply(1).color, '#180078')
  assert.deepEqual(apply(1, game.encounter('warden')), { size: 16 })
  assert.ok(game.plugins.uninstall(id))
  assert.deepEqual(apply(1), { size: 16 })
  game.dispose()
  await remove.first().click()
  // 同名第三方脚本不能被预览按钮覆盖或误卸载。
  await load(mod('same-id.mjs', 'export default {id:"workshop/preview-bubble",api:1,setup(){}}'))
  await status('workshop/preview-bubble')
  await page.click('#bubble-live')
  await page.locator('#bubble-error').filter({ hasText: 'workshop/preview-bubble' }).waitFor()
  assert.equal(await page.isChecked('#bubble-live'), false)
  await page.click('#bubble-reset')
  assert.equal(await remove.count(), 1)
  await remove.first().click()
  await load(
    mod(
      'words.mjs',
      `
  export default {id:'sample/words',api:1,setup(api){
    api.translations({fr:{'bubble.font':'Police de dialogue'},en:{'bubble.font':'Installed typeface'}})
  }}`,
    ),
  )
  await status('sample/words')
  const fontCaption = page.locator('[data-i18n="bubble.font"]')
  await fontCaption.filter({ hasText: 'Installed typeface' }).waitFor()
  await page.click('#options')
  await page.selectOption('#language', 'fr')
  await page.keyboard.press('Escape')
  await fontCaption.filter({ hasText: 'Police de dialogue' }).waitFor()
  await remove.first().click()
  await page.waitForSelector('#language option[value="fr"]', { state: 'detached' })
  await page.click('#options')
  await page.selectOption('#language', 'en')
  await page.keyboard.press('Escape')
  assert.equal(await fontCaption.textContent(), 'Local font')
  await load(
    ['intercom', 'field-notes'].map((name) =>
      fileURLToPath(new URL('../addons/' + name + '.mjs', import.meta.url)),
    ),
  )
  await status('ultra/field-notes')
  assert.equal(await remove.count(), 2)
  await page.click('#tools-close')
  await page.click('[data-mode=world]')
  await page.click('#bag')
  const at = (stage) => page.waitForSelector('#screen[data-stage="' + stage + '"]')
  await at('bag')
  await page.keyboard.press('z')
  await at('user:field-notes/index')
  await page.keyboard.press('z')
  await at('user:field-notes/room/pier')
  await page.keyboard.press('F3')
  await page
    .locator('[data-metric="scene"][data-code="user:field-notes/room/pier"]')
    .filter({ hasText: 'Starlit Pier' })
    .waitFor()
  await remove.last().click()
  await remove.first().click()
  await page.click('#tools-close')
  await at('bag')
  await page.keyboard.press('x')
  await at('map')
  assert.deepEqual(events, [])
  console.log(
    'PASS ' +
      browser.browserType().name() +
      ' · 离线加载扩展、API 校验、战斗热装、可撤销错误、事件因果链、导出诊断、气泡插件、热载语言、卸载时退出手记',
  )
} finally {
  await browser.close()
}
