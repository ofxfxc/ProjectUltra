/** @file 在断网 Chromium 里从解压后的字节检查入口、手册查找和实际跳转。 */
import assert from 'node:assert/strict'
import { openChrome } from '../chrome.mjs'
import { nextInputStep } from '../../tests/input-step.mjs'
import { posix } from 'node:path'
import { digest } from './archive.mjs'
import { sampleRoutes } from '../tour/attachments.mjs'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
}

/** @brief 只响应来自内存中文件映射的请求。浏览器不会接触站外或本地其他文件。 */
export async function checkReader(files) {
  const browser = await openChrome()
  try {
    const base = 'http://127.0.0.1/Creator%20Kit/'
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    await page.context().setOffline(true)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (r) => {
      const address = r.request().url()
      const url = new URL(address)
      const file = decodeURIComponent(url.pathname.slice('/Creator%20Kit/'.length))
      if (!address.startsWith(base) || !files.has(file)) {
        errors.push(address)
        return r.abort()
      }
      return r.fulfill({ body: Buffer.from(files.get(file)), contentType: types[posix.extname(file)] })
    })
    await page.goto(base + 'index.html')
    for (const width of [320, 390, 940, 1320]) {
      await page.setViewportSize({ width, height: 780 })
      for (const lang of ['zh-CN', 'ja', 'en']) {
        await page.selectOption('#lang', lang)
        assert.equal(await page.getAttribute('html', 'lang'), lang)
        const tour = page.locator('.intro a')
        assert.equal(await tour.getAttribute('href'), 'Intro.html?lang=' + lang)
        assert.ok(
          await tour.evaluate((a) => {
            const r = a.getBoundingClientRect()
            return (
              r.height >= 44 &&
              r.top >= 0 &&
              r.bottom <= innerHeight &&
              a.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
            )
          }),
          '互动介绍入口不可见 ' + width + ' ' + lang,
        )
        assert.equal(
          await page.evaluate(async () => {
            await document.fonts.ready
            await Promise.all(Array.from(document.images, (img) => img.decode()))
            return document.documentElement.scrollWidth
          }),
          width,
        )
      }
    }
    // 通过真正解压出的链接进入，确认离线导览沿用了刚选的语言。
    await page.click('.intro a')
    await page.waitForURL(base + 'Intro.html?lang=en', { waitUntil: 'load' })
    assert.equal(await page.getAttribute('html', 'lang'), 'en')
    assert.equal(await page.getAttribute('[data-lang="en"]', 'aria-pressed'), 'true')
    await page.goto(base + 'index.html#en')
    // 大型内嵌示例在 #ui 之后解析。等目标文档及初始化脚本加载完毕，再核对地址和两个语言状态。
    const enterRecorder = async (path, lang) => {
      const href = 'Tools/' + path + '.html?lang=' + lang
      await page.click('a[href="' + href + '"]')
      await page.waitForURL(base + href, { waitUntil: 'load' })
      assert.equal(await page.getAttribute('html', 'lang'), lang)
      assert.equal(await page.inputValue('#ui'), lang)
      assert.ok(await page.textContent('[data-t="app"]'))
    }
    await enterRecorder('Recorder-Stitch', 'en')
    await page.click('#sample')
    await page.waitForSelector('#presets')
    // 核对完整次序和索引，能发现等量替换、重复路线或错位。
    const routes = await sampleRoutes()
    assert.deepEqual(
      await page
        .locator('#presets option')
        .evaluateAll((items) => items.map((el) => [el.value, el.textContent])),
      routes.map((route, index) => [String(index), route.title]),
    )
    assert.equal(
      await page.getAttribute('#signature', 'title'),
      digest(files.get('Play/AStitchShort.html')),
    )
    await page.click('#inspect')
    await page.selectOption('#until', '1')
    await page.click('#confirm')
    await page.waitForFunction(
      () =>
        document.querySelector('#ticks')?.textContent?.startsWith('183f') &&
        document.body.getAttribute('aria-busy') !== 'true',
    )
    assert.equal(await page.locator('.photo').count(), 1)
    for (const lang of ['en', 'zh-CN', 'ja']) {
      await page.goto(base + 'index.html#' + lang)
      await enterRecorder('Recorder', lang)
      await page.waitForSelector('#choose')
      assert.equal(await page.isVisible('#sample'), false)
      if (lang === 'en') continue
      await page.goto(base + 'index.html#' + lang)
      await enterRecorder('Recorder-Stitch', lang)
      assert.equal(await page.isVisible('#sample'), true)
    }
    await page.goto(base + 'index.html#zh-CN')
    await page.click('a[href^="Tools/Planner.html"]')
    await page.waitForSelector('#setup')
    assert.equal(await page.isVisible('#workspace'), false)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/AStitchShort.html"]')
    await page.waitForSelector('main[data-cover][data-focus="new"]')
    await page.keyboard.press('z')
    await page.waitForSelector('main:not([data-cover]) canvas[data-stage="map"][data-room="pier"]')
    assert.equal(await page.title(), 'A Stitch Short')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/STITCH.html"]')
    await page.waitForURL('**/Manual/docs/STITCH.html?lang=en')
    assert.equal(await page.locator('article a[href*="Play/AStitchShort-Web.zip"]').count(), 1)
    await page
      .locator('article a[href*="AStitchShort.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/AStitchShort.html*')
    await page.locator('article a[href*="AStitchShort/src/supplies/cast.ts.html"]').first().click()
    await page.waitForURL('**/AStitchShort/src/supplies/cast.ts.html*')
    assert.match(await page.textContent('article'), /compileSupplies/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/MARKETS.html"]')
    assert.match(await page.textContent('article'), /records:us/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/OneStopFurther.html"]')
    await page.waitForSelector('canvas[data-state="map"][data-room="pier"]')
    assert.equal(await page.title(), 'One Stop Further')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/ONE_STOP.html"]')
    await page
      .locator('article a[href*="OneStopFurther.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/OneStopFurther.html*')
    await page.locator('article a[href*="OneStopFurther/src/movement.ts.html"]').first().click()
    await page.waitForURL('**/OneStopFurther/src/movement.ts.html*')
    assert.match(await page.textContent('article'), /NpcPlan/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/Whalelight.html"]')
    await page.waitForSelector('canvas[data-state="map"][data-room="pier"]')
    assert.equal(await page.title(), 'Whalelight Fair')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/WHALELIGHT.html"]')
    await page
      .locator('article a[href*="Whalelight.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/Whalelight.html*')
    await page.locator('article a[href*="Whalelight/src/mix.ts.html"]').first().click()
    await page.waitForURL('**/Whalelight/src/mix.ts.html*')
    assert.match(await page.textContent('article'), /arrangeLoop/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/PATTERNS.html"]')
    await page.waitForURL('**/Manual/docs/PATTERNS.html*')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/DayOff.html"]')
    const roof = page.locator('canvas[data-state="map"][data-room="pier"]')
    await roof.waitFor()
    assert.equal(await page.title(), 'A Day Off')
    assert.equal(await roof.getAttribute('data-camera'), 'sky')
    await page.keyboard.press('v')
    await page.waitForSelector('canvas[data-camera=diagonal]')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/DAY_OFF.html"]')
    await page
      .locator('article a[href*="DayOff.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/DayOff.html*')
    await page.locator('article a[href*="DayOff/src/logic/runtime.ts.html"]').first().click()
    await page.waitForURL('**/DayOff/src/logic/runtime.ts.html*')
    assert.match(await page.textContent('article'), /TriggerSet/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/OneMoreFrame.html"]')
    await page.waitForSelector('canvas[data-state=map]')
    assert.equal(await page.title(), 'One More Frame')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/FILM.html"]')
    await page
      .locator('article a[href*="OneMoreFrame.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/OneMoreFrame.html*')
    await page.click('article a[href*="OneMoreFrame/src/settlement.ts.html"]')
    await page.waitForURL('**/OneMoreFrame/src/settlement.ts.html*')
    assert.match(await page.textContent('article'), /verdict\.members/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/WeatherBelow.html"]')
    await page.waitForSelector('canvas[data-state=map]')
    assert.equal(await page.title(), 'The Weather Below')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/WEATHER.html"]')
    await page
      .locator('article a[href*="WeatherBelow.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/WeatherBelow.html*')
    await page.click('article a[href*="WeatherBelow/src/passage.ts.html"]')
    await page.waitForURL('**/WeatherBelow/src/passage.ts.html*')
    assert.match(await page.textContent('article'), /world\.landing/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/ApplauseForTwo.html"]')
    await page.waitForSelector('canvas[data-state=map]')
    assert.equal(await page.title(), 'Applause for Two')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/APPLAUSE.html"]')
    await page
      .locator('article a[href*="ApplauseForTwo.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/ApplauseForTwo.html*')
    await page.click('article a[href*="ApplauseForTwo/src/ensemble.ts.html"]')
    await page.waitForURL('**/ApplauseForTwo/src/ensemble.ts.html*')
    assert.match(await page.textContent('article'), /coordinate: conductor/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/ReturnPost.html"]')
    await page.waitForSelector('canvas[data-state=map]')
    assert.equal(await page.title(), 'To Me, All Grown Up')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/RETURN_POST.html"]')
    await page
      .locator('article a[href*="ReturnPost.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/ReturnPost.html*')
    await page.click('article a[href*="ReturnPost/src/performances.ts.html"]')
    await page.waitForURL('**/ReturnPost/src/performances.ts.html*')
    assert.match(await page.textContent('article'), /SpriteDirector/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/ART.html"]')
    await page.waitForURL('**/Manual/docs/ART.html*')
    assert.match(await page.textContent('article'), /bindSpriteTrack/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/MoonBowl.html"]')
    await page.waitForSelector('canvas[data-state=map]')
    assert.equal(await page.title(), 'A Bowl of Moonlight')
    await page.keyboard.press('z')
    await page.waitForSelector('canvas[data-state=dialogue]')
    await page.goto(base + 'index.html#ja')
    await page.click('a[href^="Manual/docs/MOON_BOWL.html"]')
    await page
      .locator('article a[href*="MoonBowl.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/MoonBowl.html*')
    await page.click('article a[href*="MoonBowl/src/ground-story.ts.html"]')
    await page.waitForURL('**/MoonBowl/src/ground-story.ts.html*')
    assert.match(await page.textContent('article'), /bindTiles/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Manual/docs/EIGHTH_BELL.html"]')
    await page
      .locator('article a[href*="EighthBell.html"]')
      .filter({ hasText: 'TypeScript' })
      .first()
      .click()
    await page.waitForURL('**/Manual/EighthBell.html*')
    await page.click('article a[href*="EighthBell/src/reactions.ts.html"]')
    await page.waitForURL('**/EighthBell/src/reactions.ts.html*')
    assert.match(await page.textContent('article'), /readFact/)
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/EighthBell.html"]')
    await page.waitForSelector('canvas[data-state=map]')
    assert.equal(await page.title(), 'The Eighth Bell')
    await page.selectOption('select', 'ja')
    assert.equal(await page.title(), '八つ目の鐘を待って')
    await page.selectOption('select', 'zh-CN')
    assert.equal(await page.title(), '等到第八声')
    await page.keyboard.press('z')
    await page.waitForSelector('canvas[data-state=dialogue]')
    // 对白可随字体换页。只在页面仍为对白时翻页，不能把多余的确认键传入战斗。
    for (let i = 0; i < 4 && (await page.locator('canvas[data-state=dialogue]').count()); i++) {
      await page.keyboard.press('x')
      await page.evaluate(nextInputStep)
      await page.keyboard.press('z')
      await page.evaluate(nextInputStep)
    }
    await page.waitForSelector('canvas[data-state=command]')
    await page.goto(base + 'index.html#en')
    await page.click('a[href^="Play/Nightline-plugins.html"]')
    await page.waitForSelector('html[data-boot="ready"] #begin')
    assert.equal(await page.locator('#inspector').count(), 0)
    await page.goto(base + 'index.html#en')
    await page.click('[data-guide]')
    await page.waitForURL('**/Manual/docs/QUICKSTART.en.html')
    await page.keyboard.press('/')
    await page.keyboard.type('menu:open')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/SIGNALS.html?lang=en#signal-menu-open')
    assert.equal(await page.getAttribute('html', 'lang'), 'en')
    assert.equal(await page.textContent('[aria-current]'), 'Event reference')
    const link = page.locator('#signal-menu-open + a')
    await page.setViewportSize({ width: 350, height: 780 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 350)
    await link.click()
    await page.waitForURL(/events\.ts\.html\?lang=en#L\d+$/)
    assert.match(await page.locator('span.line:target').textContent(), /'menu:open': MenuSelection/)
    await page.fill('#search', 'Arena')
    await page.locator('#ultra-search-results a').first().click()
    await page.waitForURL('**/API.html?lang=en#engine-Arena')
    await page.waitForFunction(() => {
      const y = document.getElementById('engine-Arena').getBoundingClientRect().top
      return y > 50 && y < 114
    })
    await page.fill('#search', 'state machines')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/BEHAVIOUR.html?lang=en#*')
    assert.equal(await page.getAttribute('.reading', 'lang'), 'zh-CN')
    assert.match(await page.textContent('#body-language'), /Chinese/)
    await page.click('#open')
    await page.selectOption('#ui-lang', 'ja')
    await page.waitForURL('**/BEHAVIOUR.html?lang=ja#toc')
    assert.equal(await page.textContent('[aria-current]'), '状態遷移と効用 AI')
    assert.equal(
      await page.getAttribute('#search', 'placeholder'),
      '見出し、イベント、API、ファイル名を検索　/',
    )
    await page.setViewportSize({ width: 320, height: 640 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    await page.locator('#toc a:last-child').scrollIntoViewIfNeeded()
    assert.ok(await page.locator('#toc').evaluate((el) => el.scrollTop > 0))
    await page.click('#close')
    await page.fill('#search', 'カメラ ３Ｄ')
    await page.keyboard.press('Enter')
    await page.waitForURL('**/CAMERA.html?lang=ja#*')
    assert.match(await page.getAttribute('.bar a:first-child', 'href'), /index\.html\?lang=ja$/)
    await page.click('.bar a:first-child')
    await page.waitForURL('**/index.html?lang=ja')
    assert.match(await page.getAttribute('.cover', 'href'), /Tidefold\.html\?lang=ja$/)
    await page.click('.cover')
    await page.waitForSelector('#begin')
    assert.match(await page.textContent('#begin'), /[ぁ-んァ-ン一-龯]/)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
