/** @file 浏览器操作创作页，全程封锁外网；导出文件用独立目录、独立浏览器验收。 */
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdtemp, mkdir, rm } from 'node:fs/promises'
import { join, dirname, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { openChrome } from '../tools/chrome.mjs'
import { npm } from '../tools/npm.mjs'
import { checkIntro } from './intro-browser.mjs'
import { makerTouch } from './pad-browser.mjs'
import { checkStrokes } from './stroke-browser.mjs'
import { authorChart, playChart } from './chart-browser.mjs'
import { recordWave } from './record-browser.mjs'
import { authorWorld } from './world-import-browser.mjs'
import { exampleCopy } from './example-browser.mjs'
import { authorFloor } from './floor-browser.mjs'
import { authorPieces } from './pieces-browser.mjs'
import { authorPhases } from './phases-browser.mjs'
import { authorSeries } from './series-browser.mjs'
import { authorActs } from './act-browser.mjs'
import { authorScene } from './scene-browser.mjs'
import { authorMix } from './music-browser.mjs'
import { authorLineups } from './lineups-browser.mjs'
import { authorSignals } from './signals-browser.mjs'
import { authorWires } from './wiring-browser.mjs'
import { authorHoliday } from './holiday-browser.mjs'
import { authorFilm } from './film-browser.mjs'
import { authorLens, playLens } from './lens-browser.mjs'
import { draftRecovery } from './cache-browser.mjs'
import { authorMessages } from './messages-browser.mjs'
import { authorLogic, playLogic } from './logic-browser.mjs'
import { checkShotFit } from './shot-fit-browser.mjs'
import { checkBackdrop } from './backdrop-browser.mjs'
import { authorCrew, playCrew } from './crew-browser.mjs'
import { authorCargo } from './cargo-browser.mjs'
import { authorOpening, playOpening } from './opening-browser.mjs'
import { identity } from './identity-browser.mjs'
import { publish } from './publishing-browser.mjs'
import { authorStore, playStore } from './shop-browser.mjs'
import { authorSupplies, playSupplies } from './supplies-browser.mjs'
import { authorMotion, playMotion } from './motion-browser.mjs'
import { authorReel } from './reel-browser.mjs'
import { authorSpeech } from './speech-browser.mjs'
import { authorAtlas } from './atlas-browser.mjs'
import { authorRoster } from './roster-browser.mjs'
import { authorRules } from './tactics-browser.mjs'
import { artBrowser } from './art-browser.mjs'
import { authorMoveLook } from './move-look-browser.mjs'
import { editLook } from './look-browser.mjs'
import { playStarter } from './starter.mjs'
import { nextInputStep } from './input-step.mjs'
import { importFile } from '../src/maker/files.ts'
import { maxWaves } from '../src/maker/project/limits.ts'
import { modes } from '../src/maker/project/draft.ts'

async function layouts(page) {
  // 外层允许裁剪时，只有 body.scrollWidth 会漏掉被切断的末列。
  for (const width of [320, 390, 768, 905, 1280]) {
    await page.setViewportSize({ width, height: 760 })
    for (const lang of ['en', 'ja', 'zh-CN']) {
      await page.selectOption('#lang', lang)
      const issues = await page.evaluate(async () => {
        const errors = []
        const buttons = Array.from(document.querySelectorAll('[data-tab], [data-look]')).flatMap((b) =>
          b.dataset.tab === 'battle'
            ? [b, document.querySelector('#rule-tab')]
            : b.dataset.tab === 'map'
              ? [
                  b,
                  document.querySelector('#route-tab'),
                  document.querySelector('#objects-tab'),
                  document.querySelector('#floor-tab'),
                ]
              : [b],
        )
        for (const tab of buttons) {
          tab.click()
          await new Promise((resolve) => requestAnimationFrame(resolve))
          const name = tab.dataset.tab || tab.dataset.look || tab.id
          const canvas = document.querySelector('#game')
          const fits =
            Math.round(canvas.getBoundingClientRect().width * devicePixelRatio) >= canvas.width
          if (getComputedStyle(canvas).imageRendering !== (fits ? 'pixelated' : 'auto'))
            errors.push([name, 'scale', canvas.style.imageRendering])
          const pane = document.querySelector('.desk').getBoundingClientRect()
          for (const e of document.querySelectorAll(
            'button, label, .pair, #matrix, select, #game, #frame, summary, .look-field input, #look-preview output, .look-field output, #rule-form input, #rule-form textarea',
          )) {
            if (!e.offsetWidth) continue
            const r = e.getBoundingClientRect()
            if (e.matches('#object-sheet select')) {
              const style = getComputedStyle(e)
              const ctx = document.createElement('canvas').getContext('2d')
              ctx.font = style.fontSize + ' ' + style.fontFamily
              const space =
                e.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 17
              for (const option of e.options) {
                const w = ctx.measureText(option.text).width
                if (w > space + 1) errors.push([e.id, option.text, Math.ceil(w), space])
              }
            }
            const left = e.closest('.desk') ? pane.left : 0
            const right = e.closest('.desk') ? pane.right : innerWidth
            if (r.left < left - 1 || r.right > right + 1)
              errors.push([name, e.id || e.dataset.cell || e.tagName, r.left, r.right])
            if (
              e.closest('#look, #rule-sheet, #object-sheet, #floor-sheet') &&
              e.tagName !== 'INPUT' &&
              e.scrollWidth > e.clientWidth + 1
            )
              errors.push([name, e.id || e.htmlFor || e.tagName, e.scrollWidth, e.clientWidth])
          }
        }
        if (innerWidth <= 550) {
          scrollTo(0, document.documentElement.scrollHeight)
          const canvas = document.querySelector('#game').getBoundingClientRect()
          const border = document.querySelector('#look-bubble-border-hex').getBoundingClientRect()
          if (canvas.top < 0 || border.top < canvas.bottom || border.bottom > innerHeight)
            errors.push(['bubble', 'sticky', canvas.top, canvas.bottom, border.top, border.bottom])
          scrollTo(0, 0)
        }
        return errors
      })
      assert.deepEqual(issues, [], lang + ' / ' + width + ' / ' + JSON.stringify(issues.slice(0, 4)))
    }
  }
  console.log('PASS 创作页三语各 5 个宽度，剧本、地图、战斗、弹幕和四个外观面板没有被裁切')
}

async function studio(page, html, root) {
  const errors = [],
    traffic = []
  page.setDefaultTimeout(24000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => {
    traffic.push(r.request().url())
    return r.request().url() === 'https://studio.invalid/'
      ? r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
      : r.abort()
  })
  await page.goto('https://studio.invalid/')
  await page.context().setOffline(true)
  const hit = (id) => page.locator('#' + id).click()
  const set = (id, val) => page.locator('#' + id).fill(String(val))
  const choose = (id, v) => page.selectOption('#' + id, v)
  const waitView = (name) => page.waitForSelector('#game[data-state="' + name + '"]')
  const tab = async (id) => {
    await page.click('[data-tab="' + id + '"]')
    await waitView('edit/' + id)
  }
  const frame = async (n) => {
    await page.waitForFunction((n) => document.querySelector('#frame').value === String(n), n)
  }
  const download = async (ext) => {
    if (ext !== 'json') await hit('export')
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.locator((ext === 'json' ? 'header' : 'dialog') + ' [data-download=' + ext + ']').click(),
    ])
    assert.ok(file.suggestedFilename().endsWith('.' + ext))
    return readFile(await file.path())
  }
  const open = async (name, buffer) => {
    const [file] = await Promise.all([page.waitForEvent('filechooser'), hit('open')])
    await file.setFiles({
      name,
      mimeType: name.endsWith('json') ? 'application/json' : 'text/html',
      buffer,
    })
  }

  await waitView('edit/story')
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => document.fonts.check('18px UltraPixel')))
  await authorFloor(page)
  await authorPieces(page)
  await authorWorld(page)
  await exampleCopy(page)
  await recordWave(page)
  const title = '明天启航 $&'
  await set('edit-title', title)
  await set('edit-hello', '十点的船。')
  assert.equal(await page.locator('#edit-voice option').count(), 16)
  await choose('edit-voice', '2')
  await hit('hearGuide')
  await page.waitForFunction(
    () => document.querySelector('#hearGuide').getAttribute('aria-pressed') === 'false',
  )
  await choose('edit-effect', 'gold')
  await hit('try')
  await waitView('world/dialogue/false')
  await page.keyboard.press('x')
  await page.evaluate(nextInputStep)
  await page.keyboard.press('z')
  await waitView('world/command/false')
  await hit('stop')
  await waitView('edit/story')
  await choose('lang', 'ja')
  await page.locator('#endings summary').click()
  await set('edit-safe', '灯りが帰ってきた。')
  await choose('lang', 'zh-CN')
  assert.equal(await page.inputValue('#edit-title'), title)
  await page.reload()
  await waitView('edit/story')
  assert.equal(await page.inputValue('#edit-title'), title)
  await set('edit-hello', '')
  await hit('export')
  assert.ok(await page.isDisabled('dialog [data-download=html]'))
  assert.ok(await page.isVisible('#invalid'))
  await hit('close')
  await hit('undo')
  assert.equal(await page.inputValue('#edit-hello'), '十点的船。')
  console.log('PASS 开场试听与存稿')
  await tab('map')
  assert.ok(await page.isHidden('[data-pin=turn]'))
  await choose('behavior', 'chase')
  await set('place-delay', 380)
  await set('place-reach', 232)
  await set('place-pace', 197)
  const rect = await page.locator('#game').boundingBox()
  const to = (x, y) => [rect.x + (x * rect.width) / 768, rect.y + (y * rect.height) / 432]
  await page.mouse.move(...to(604, 330))
  await page.mouse.down()
  await page.mouse.move(...to(493, 312), { steps: 6 })
  await page.mouse.up()
  assert.equal(await page.getAttribute('[data-pin=rover]', 'aria-pressed'), 'true')
  assert.ok(Math.abs(Number(await page.inputValue('#place-x')) - 493) <= 1)
  await hit('undo')
  assert.equal(await page.inputValue('#place-x'), '604')
  await page.locator('#place-y').press('ArrowLeft')
  assert.equal(await page.inputValue('#place-y'), '353')
  await hit('undo')
  await page.click('[data-pin=spawn]')
  await set('place-x', 343)
  assert.ok(await page.isVisible('#overlap'))
  assert.equal(await page.inputValue('#place-x'), '288')
  await page.click('[data-pin=turn]')
  await page.touchscreen.tap(...to(462, 374))
  assert.ok(Math.abs(Number(await page.inputValue('#place-x')) - 462) <= 2)
  await hit('try')
  await waitView('world/world/false')
  await waitView('world/command/false')
  await hit('stop')
  await waitView('edit/map')
  await choose('behavior', 'patrol')
  assert.ok(await page.isHidden('#pursuit'))
  console.log('PASS 地图拖动、键盘微调、触控落点、重叠保护、追击后进入战斗')
  // 带一个战后物件一起导出，确保 ZIP 内的脚本也注册了物件插件。
  await hit('objects-tab')
  await choose('piece-template', 'drop')
  await hit('piece-add')
  await set('piece-x', 138)
  await set('piece-y', 327)
  await choose('piece-show', 'done')
  await choose('piece-write', 'on')
  await tab('battle')
  await choose('edit-enemyVoice', '15')
  await hit('hearEnemy')
  assert.equal(await page.getAttribute('#hearEnemy', 'aria-pressed'), 'true')
  await hit('hearEnemy')
  assert.equal(await page.getAttribute('#hearEnemy', 'aria-pressed'), 'false')
  await choose('edit-menu', 'drift')
  await hit('try')
  await waitView('battle/command/false')
  await hit('stop')
  await choose('edit-menu', 'steady')
  await tab('waves')
  await checkStrokes(page)
  // 快速一笔跨过整行，撤回后重新出现原预设的示范按钮。
  const get = async (i) => page.locator('[data-cell="' + i + '"]').boundingBox()
  await page.locator('#matrix').scrollIntoViewIfNeeded()
  const a = await get(0),
    b = await get(7)
  await page.mouse.move(a.x + 5, a.y + 5)
  await page.mouse.down()
  await page.mouse.move(b.x + 5, b.y + 5)
  await page.mouse.up()
  assert.ok(await page.isHidden('#demo'))
  assert.equal(
    await page.locator('#matrix button').evaluateAll((nodes) =>
      nodes
        .slice(0, 8)
        .map((n) => n.dataset.ink)
        .join(''),
    ),
    '........',
  )
  await hit('undo')
  await page.locator('#demo').waitFor()
  await hit('demo')
  await waitView('practice/practice/false')
  await set('frame', 120)
  await waitView('practice/practice/true')
  await frame(120)
  await hit('step')
  await frame(121)
  await hit('take')
  await waitView('practice/practice/false')
  await page.keyboard.press(']')
  const then = await page.inputValue('#frame')
  await page.waitForFunction((n) => Number(document.querySelector('#frame').value) > n + 5, Number(then))
  await hit('pause')
  await waitView('practice/practice/true')
  await set('frame', 59)
  await frame(59)
  await hit('stop')
  await waitView('edit/waves')
  console.log('PASS 逐帧拖动与接管')
  for (const mode of modes) {
    await choose('edit-mode', mode)
    await hit('restore')
    await hit('demo')
    await waitView('practice/practice/false')
    await page.locator('#frame').evaluate((el) => {
      el.value = el.max
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await waitView('practice/practice/true')
    assert.ok(await page.isDisabled('#take'))
    assert.ok(await page.isDisabled('#step'))
    await hit('stop')
  }
  await choose('edit-mode', 'free')
  await hit('restore')
  console.log('PASS 七种演示的最后一帧')
  await hit('copy')
  await set('edit-speed', 112)
  await set('edit-tilt', 12)
  const count = () => page.locator('#wave option').count()
  assert.equal(await count(), 2)
  for (let n = 2; n < maxWaves; n++) {
    assert.ok(await page.isEnabled('#copy'))
    await hit('add')
    assert.equal(await count(), n + 1)
  }
  assert.ok(await page.isDisabled('#add'))
  assert.ok(await page.isDisabled('#copy'))
  for (let n = maxWaves; n > 2; n--) {
    await hit('remove')
    assert.equal(await count(), n - 1)
    assert.ok(await page.isEnabled('#add'))
    assert.ok(await page.isEnabled('#copy'))
  }
  console.log('PASS 实际添满 ' + maxWaves + ' 张谱，移除后恢复新增和复制')
  await page.locator('#matrix button').first().focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  assert.equal(await page.getAttribute('[data-cell="1"]', 'data-ink'), '.')
  await authorRules(page)
  const look = await editLook(page)
  const originalArt = await artBrowser(page)
  const draft = await download('json')
  const saved = importFile(draft.toString('utf8'))
  assert.equal(saved.pieces.length, 1)
  assert.equal(saved.pieces[0].act, 'drop')
  assert.equal(saved.pieces[0].show, 'done')
  assert.equal(saved.tactics.rules.length, 2)
  assert.equal(saved.tactics.rules[0].wave, 1)
  assert.equal(saved.tactics.rules[0].cooldown, 1)
  assert.equal(saved.tactics.rules[0].say['zh-CN'], '两个人都收起剑了？好，那就试试这样。')
  assert.deepEqual(saved.look, look)
  assert.deepEqual(saved.art, originalArt)
  assert.equal(saved.voice, 2)
  assert.equal(saved.enemyVoice, 15)
  assert.equal(saved.map.behavior, 'patrol')
  assert.equal(saved.map.delay, 380)
  assert.equal(saved.map.reach, 232)
  assert.equal(saved.map.pace, 197)
  assert.ok(Math.abs(saved.map.turn.x - 462) <= 2)
  assert.equal(saved.waves.length, 2)
  assert.equal(saved.waves[1].speed, 112)
  assert.equal(saved.waves[1].tilt, 12)
  assert.equal(saved.waves[1].columns[1][0], '.')
  await hit('new')
  await waitView('edit/story')
  assert.notEqual(await page.inputValue('#edit-title'), title)
  await open('script.json', draft)
  await page.waitForFunction((t) => document.querySelector('#edit-title').value === t, title)
  await open('invalid.json', Buffer.from('{"format":"future"}'))
  await page.locator('#note').filter({ hasText: '无法打开' }).waitFor()
  assert.equal(await page.inputValue('#edit-title'), title)
  await hit('export')
  await page.check('#multi')
  await hit('close')
  const file = await download('html')
  const zip = await download('zip')
  const back = importFile(file.toString('utf8'))
  assert.deepEqual(back, { ...saved, multilingual: true })
  await hit('new')
  await open('export.html', file)
  await page.waitForFunction((t) => document.querySelector('#edit-title').value === t, title)
  const entries = unzipSync(zip)
  const lock = JSON.parse(Buffer.from(entries['package-lock.json']).toString())
  const library = lock.packages['node_modules/project-ultra']
  const lib = entries[library.resolved.slice('file:'.length)]
  assert.equal(library.integrity, 'sha512-' + createHash('sha512').update(lib).digest('base64'))
  assert.deepEqual(Object.keys(lock.packages[''].devDependencies).sort(), ['esbuild', 'typescript'])
  for (const platform of ['darwin-arm64', 'win32-x64', 'linux-arm64', 'linux-x64'])
    assert.ok(lock.packages['node_modules/@esbuild/' + platform].integrity)
  assert.deepEqual(Buffer.from(entries['index.html']), file)
  assert.deepEqual(importFile(Buffer.from(entries['src/draft.json']).toString()), back)
  await unpack(root, entries)
  await layouts(page)
  await authorRoster(page)
  await authorAtlas(page)
  await authorSpeech(page)
  await authorReel(page)
  await authorMix(page)
  await authorScene(page)
  await authorLineups(page)
  await authorActs(page)
  await authorSeries(page)
  await authorPhases(page)
  await authorFilm(page)
  await authorHoliday(page)
  await authorMoveLook(page)
  await authorMessages(page)
  const shotChart = await authorChart(page)
  await playChart(page.context().browser(), shotChart)
  await authorWires(page)
  await authorSignals(page)
  const room = await authorLens(page)
  await playLens(page.context().browser(), room)
  const circuit = await authorLogic(page)
  await playLogic(page.context().browser(), circuit)
  const relay = await authorMotion(page)
  await playMotion(page.context().browser(), relay)
  const crewPage = await authorCrew(page)
  await playCrew(page.context().browser(), crewPage.html)
  const supplies = await authorSupplies(page)
  await playSupplies(page.context().browser(), supplies.html)
  const keeper = await authorStore(page)
  const publicPage = await publish(page)
  assert.equal(publicPage.html, keeper.html)
  await playStore(page.context().browser(), publicPage.html)
  await authorCargo(page)
  await page.click('[data-tab=story]')
  await page.click('#stitch-open')
  await authorOpening(page)
  const published = await identity(page)
  await playOpening(page.context().browser(), published.html)
  await writeFile(join(root, 'opening.zip'), published.raw)
  await page.click('#sample-back')
  assert.deepEqual(traffic, ['https://studio.invalid/', 'https://studio.invalid/'])
  assert.deepEqual(errors, [])
  console.log('PASS 三语创作、保存恢复、连续笔画、逐帧接手、七种预设、草稿与发行导入')
}

async function unpack(root, entries) {
  for (const [name, data] of Object.entries(entries)) {
    assert.ok(!name.includes('..') && /^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/i.test(name))
    const path = join(root, name)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, data)
  }
}

const tmp = await mkdtemp(join(tmpdir(), 'ultra-maker-test-'))
const html = await readFile(resolve(process.argv[2] ?? 'maker.html'), 'utf8')
assert.ok(
  html.includes('SIL OPEN FONT LICENSE') && html.includes('fflate') && html.includes('MIT License'),
)
try {
  const browser = await openChrome()
  try {
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 1340, height: 920 } })
    await checkIntro(browser, html)
    await makerTouch(browser, html)
    await studio(page, html, tmp)
    await draftRecovery(browser, html)
    await checkBackdrop(browser)
    await checkShotFit(browser)
  } finally {
    await browser.close()
  }
  const game = join(tmp, 'index.html')
  await playStarter(game, undefined, false, true)
  npm(['ci', '--no-audit', '--no-fund', '--prefer-offline'], tmp)
  npm(['run', 'build'], tmp)
  await playStarter(game, undefined, false, true)
  console.log('PASS 浏览器导出的单页与重新编译的两波工程均已离线通关')
  // 复用上面安装的同版本工具链，检查带有标题页和独立数据源的重编译结果。
  const archive = unzipSync(await readFile(join(tmp, 'opening.zip')))
  await unpack(tmp, archive)
  npm(['run', 'build', '--', '--inline=gzip'], tmp)
  const reader = await openChrome()
  try {
    await playOpening(
      reader,
      await readFile(game, 'utf8'),
      importFile(Buffer.from(archive['src/draft.json']).toString()),
    )
  } finally {
    await reader.close()
  }
} finally {
  await rm(tmp, { recursive: true, force: true })
}
