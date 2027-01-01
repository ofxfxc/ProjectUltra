/** @file 只通过公开页面、下载和重建后的 HTML 检验发行插件。 */
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { firefox } from 'playwright-core'
import { unzipSync } from 'fflate'
import { openChrome } from '../tools/chrome.mjs'
import { npm } from '../tools/npm.mjs'
import { artworkBrowser } from './artwork-browser.mjs'
import { tourBrowser } from './tour-browser.mjs'
import { contributionsBrowser } from './contributions-browser.mjs'
import { guideBrowser } from './launch-browser.mjs'
import { nextInputStep } from './input-step.mjs'

export const file = (name, code) => ({ name, buffer: Buffer.from(code), mimeType: 'text/javascript' })
export const client = file(
  'first.mjs',
  [
    '// Source notice. This survives packing. </ScRiPt><div>Do not interpret</div>',
    'export default async ({engine}) => { await Promise.resolve();return {',
    'id:"check/customer",api:engine.pluginAPI,requires:["check/shop"],setup(api){',
    'const service=api.use("colour");api.on("game:start",({data:{game}})=>{',
    'if(game.role==="story")document.documentElement.dataset.receipt=service+" "+game.project.id',
    '});}}}',
  ].join('\n'),
)
export const provider = file(
  'store.mjs',
  'export default {id:"check/shop",api:1,setup(api){api.provide("colour","海青")}}',
)
export const triple = file('multi.mjs', 'export default ["a","b","c"].map(id=>({id,api:1,setup(){}}))')

export async function offline(run) {
  const dir = await mkdtemp(join(tmpdir(), 'ultra-shipping-'))
  const browser = await (process.env.USE_FIREFOX ? firefox.launch() : openChrome())
  const page = await browser.newPage({ viewport: { width: 1220, height: 860 } })
  page.setDefaultTimeout(20000)
  const problems = []
  page.on('pageerror', (err) => problems.push(err.message))
  page.on('request', (r) => {
    if (!/^(file:|data:|blob:|https:\/\/package\.invalid\/)/.test(r.url()))
      problems.push(r.url().slice(0, 80))
  })
  let body,
    iteration = 0
  await page.route('https://package.invalid/**', (request) =>
    request.fulfill({ body, contentType: 'text/html; charset=utf-8' }),
  )
  await page.context().setOffline(true)
  const open = async (data) => {
    body = data
    const name = 'p' + ++iteration + '.html'
    const dest = join(dir, name)
    if (process.env.USE_FIREFOX) await writeFile(dest, body)
    await page.goto(
      process.env.USE_FIREFOX ? pathToFileURL(dest).href : 'https://package.invalid/' + name,
    )
  }
  const download = async (selector) => {
    const [f] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
    return readFile(await f.path())
  }
  const boot = async (data, stage = 'ready') => {
    await open(data)
    await page.waitForSelector('html[data-boot="ready"],html[data-boot="failed"]')
    assert.equal(
      await page.getAttribute('html', 'data-boot'),
      stage,
      (await page.textContent('body')).trim().slice(0, 200),
    )
    if (stage === 'ready') {
      const id = await page.getAttribute('html', 'data-receipt')
      assert.match(id, /^海青 .*\+plugins\["check\/customer","check\/shop"\]$/)
      return id
    }
  }
  try {
    await run({ dir, page, open, download, boot })
    assert.deepEqual(problems, [])
  } finally {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  }
}

async function maker({ page, dir, open, download, boot }) {
  const source = await readFile('maker.html')
  await open(source)
  const dialog = async () => {
    await page.click('#export')
    if (!(await page.locator('#modules').evaluate((e) => e.open))) await page.click('#modules summary')
  }
  const choose = async (files) => {
    await page.setInputFiles('#modules-file', files)
    await page.waitForSelector('#modules-add:enabled')
  }
  const send = (key) => download('dialog [data-download="' + key + '"]')
  // 只通过发布窗口给原作装一份实际扩展。游戏进度与插件源码均不得回流到编辑器。
  await page.click('[data-tab=story]')
  await page.click('#stitch-open')
  await dialog()
  await choose([file('rehearsal.mjs', await readFile('addons/rehearsal.mjs'))])
  await page.waitForSelector('#modules-list li')
  const training = await send('html')
  if (!process.env.USE_FIREFOX) {
    await tourBrowser(page.context().browser(), training)
    await guideBrowser(page.context().browser())
    await artworkBrowser(page.context().browser())
    await contributionsBrowser(page.context().browser())
  }
  await open(training)
  await page.waitForSelector('html[data-boot="ready"] main[data-focus="new"]')
  const press = async (...input) => {
    for (const k of input) {
      await page.keyboard.press(k)
      await page.evaluate(nextInputStep)
    }
  }
  await press('ArrowDown', 'ArrowDown', 'z')
  await page.waitForSelector('main[data-focus="study/0"]')
  assert.match(await page.textContent('#title-status'), /扣子排成行/)
  await press('ArrowUp')
  await page.waitForSelector('main[data-focus="study/9"]')
  await press('z', 'z')
  await page.waitForSelector('canvas[data-activity="rehearsal"]')
  await press('c')
  await page.waitForSelector('main[data-focus="begin"]')
  await press('x', 'x')
  await page.waitForSelector('main[data-focus="rehearsal"]')
  console.log('PASS 真实单页插件从标题进入最后一张弹谱，离开后返回原命令')
  await open(source)
  await dialog()
  await choose([client, file('draft.json', '{}')])
  assert.equal(await page.locator('#modules-list li').count(), 0)
  assert.ok(await page.isVisible('#modules-error'))
  await choose([client, provider, triple])
  await page.waitForSelector('#modules-list li:nth-child(3)')
  await page.locator('#modules-list button').last().click()
  assert.equal(await page.locator('#modules-list li').count(), 2)
  assert.ok(!(await page.isVisible('#modules-error')))
  assert.equal(await page.getAttribute('html', 'data-receipt'), null)
  const html = await send('html')
  const draft = await download('header [data-download=json]')
  assert.ok(!draft.includes('check/customer'))
  assert.ok(html.includes('Source notice.'))
  assert.ok(!html.includes('multi.mjs'))
  await dialog()
  const zip = unzipSync(await send('zip'))
  assert.deepEqual(Buffer.from(zip['index.html']), html)
  assert.deepEqual(Buffer.from(zip['plugins/001.mjs']), client.buffer)
  await page.setInputFiles('#file', file('story.html', html))
  await page.waitForSelector('#modules-list li', { state: 'detached' })
  await dialog()
  assert.equal(await page.locator('#modules-list li').count(), 0)
  const clean = await send('html')
  assert.ok(!clean.includes('Source notice.'))
  await dialog()
  await choose([client])
  const missing = await send('html')
  await dialog()
  await choose([
    file('crash.mjs', 'export default {id:"fail",api:1,setup(){throw Error("synthetic setup")}}'),
  ])
  const bad = await send('html')
  await boot(missing, 'failed')
  assert.match(await page.locator('[role=alert]').innerText(), /check\/shop/)
  await boot(bad, 'failed')
  assert.match(await page.locator('[role=alert]').innerText(), /synthetic setup/)
  const id = await boot(html)
  await page.waitForSelector('canvas[data-state="map"]')
  await page.click('[data-store="save"]')
  if (!process.env.USE_FIREFOX)
    assert.ok(await page.evaluate((k) => localStorage.getItem('ultra:' + k), id.slice(3)))
  console.log('PASS 成品按依赖安装、异步工厂、首帧事件、独立存档和错误提示。导入不夹带旧脚本')
  if (process.env.USE_FIREFOX) return
  const folder = join(dir, 'fresh project')
  for (const [path, data] of Object.entries(zip)) {
    assert.ok(!path.split('/').includes('..') && !path.startsWith('/') && !path.includes('\\'))
    const target = join(folder, path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, data)
  }
  npm(['ci', '--no-audit', '--no-fund', '--prefer-offline'], folder)
  npm(['run', 'build', '--', '--inline=auto'], folder)
  const rebuilt = await readFile(join(folder, 'index.html'))
  assert.equal(await boot(rebuilt), id)
  await page.waitForSelector('canvas[data-state="map"]')
  console.log('PASS 含两个插件的独立 ZIP 重新编译，优化版单页保持相同存档地址')
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await offline(maker)
