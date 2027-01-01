/** @file 用同一玩家页分别产生中断、无检查与通过记录，确认相册与页面互相对应。 */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { digest } from '../tools/tour/runner.mjs'
import { verify } from '../tools/tour/verify/build.mjs'

const html =
  Buffer.from(`<!doctype html><html lang="zh-CN"><body><main><canvas data-stage="map" width="768" height="432"></canvas><button data-store="save">Save</button></main>
<script>
const a=document.querySelector('canvas')
a.dataset.room=localStorage.getItem('loaded')?'dirty':'start'
localStorage.setItem('loaded','yes')
const c=a.getContext('2d')
function frame(){
 c.fillText('A line',16,24)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
</script></body></html>`)

export async function verifyBrowser(browser) {
  const root = await mkdtemp(join(tmpdir(), 'verify tours-'))
  const title = '</script><img id=bad src=x>' + 'Long'.repeat(20)
  const route = {
    format: 'ultra.tour/1',
    locale: 'zh-CN',
    title,
    steps: [{ shot: '起点', expect: { room: 'start' } }],
  }
  const other = {
    ...route,
    title: '停止',
    steps: [{ until: { room: 'next' }, limit: 5 }, { expect: { room: 'here' } }],
  }
  const blank = { ...route, title: '没有检查', steps: [{ frames: 2 }] }
  const ctx = await browser.newContext({ offline: true })
  try {
    const many = {
      ...route,
      title: '最后一段',
      steps: Array.from({ length: 25 }, (_, i) => ({
        chapter: '序章',
        shot: i === 1 ? title : '留图 ' + i,
      })),
    }
    const { dir, failed, data } = await verify(browser, html, [other, blank, route, many], root, {
      words: true,
      timeline: true,
    })
    assert.equal(data.html, digest(html))
    assert.equal(failed, true)
    assert.deepEqual(
      data.routes.map((r) => r.status),
      ['failed', 'observed', 'passed', 'observed'],
    )
    assert.equal(data.routes[0].shots[0].stopped, true)
    assert.equal(data.routes[0].words, undefined)
    assert.ok(data.routes[2].words.calls)
    const files = new Map()
    for (const line of (await readFile(join(dir, 'SHA256SUMS'), 'utf8')).trim().split('\n')) {
      const [hash, file] = line.split('  ')
      assert.ok(!file.includes('..'))
      const bytes = await readFile(join(dir, file))
      assert.equal(hash, digest(bytes))
      files.set(file, bytes)
    }
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(r.url()))
    page.setDefaultTimeout(10000)
    const base = 'https://verification.invalid/'
    await page.route('**/*', (request) => {
      const url = request.request().url()
      const name = url.slice(base.length)
      const bytes = files.get(name)
      if (!url.startsWith(base) || !bytes) return request.abort()
      return request.fulfill({
        body: bytes,
        contentType: name.endsWith('.png') ? 'image/png' : 'text/html;charset=utf-8',
      })
    })
    await page.goto(base + 'index.html')
    await page.waitForSelector('#frames button')
    const count = () => page.locator('#frames button').count()
    assert.equal(await count(), 24)
    await page.click('#more')
    assert.equal(await count(), 27)
    await page.click('#routes [data-id="02"]')
    assert.equal(await count(), 0)
    assert.ok(await page.isVisible('#empty'))
    await page.click('#routes [data-id="03"]')
    assert.equal(await page.getAttribute('#route a:last-child', 'href'), '03/words.html')
    await page.click('#reset')
    await page.check('#stop')
    assert.equal(await count(), 1)
    await page.click('#frames button')
    await page.waitForSelector('#viewer[open]')
    assert.ok(await page.isDisabled('#next'))
    assert.equal(await page.getAttribute('#context a', 'href'), '01/index.html#s1')
    await page.keyboard.press('Escape')
    await page.click('#reset')
    await page.fill('#search', '留图 2')
    assert.equal(await count(), 6)
    await page.click('#reset')
    await page.click('summary')
    for (const [lang, width] of [
      ['en', 320],
      ['zh-CN', 768],
      ['ja', 1250],
    ]) {
      await page.setViewportSize({ width, height: 730 })
      await page.selectOption('#lang', lang)
      assert.equal(await page.getAttribute('html', 'lang'), lang)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      if (width < 761) {
        await page.selectOption('#compact', '04')
        assert.equal(await page.textContent('#count'), '25 / 25')
        await page.selectOption('#compact', '')
        assert.equal(await page.textContent('#count'), '27 / 27')
      }
      await page.locator('#frames button').nth(2).click()
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.textContent('#heading'), title)
      assert.equal(await page.locator('#bad').count(), 0)
      assert.ok(await page.locator('#viewer').evaluate((d) => d.scrollWidth <= d.clientWidth))
      await page.locator('#photo').evaluate((img) => img.decode())
      assert.equal(await page.getAttribute('#photo', 'src'), '04/screens/002.png')
      await page.click('#prev')
      assert.equal(await page.getAttribute('#photo', 'src'), '04/screens/001.png')
      await page.click('#close')
    }
    assert.ok(data.timeline)
    assert.ok(files.has('timeline.csv'))
    await page.click('#timeline')
    await page.waitForSelector('.entry')
    const tally = () => page.textContent('#stats dd')
    assert.equal(await tally(), '33')
    assert.equal(await page.locator('#list article').count(), 4)
    await page.selectOption('#route', '01')
    assert.equal(await tally(), '5')
    assert.equal(await page.getAttribute('.still', 'href'), '01/screens/001.png')
    await page.locator('#values input').first().check()
    await page.selectOption('#field', 'room')
    await page.locator('#values input').first().check()
    assert.equal(await page.locator('#active button').count(), 2)
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')])
    assert.equal(download.suggestedFilename(), 'timeline-room.csv')
    const exported = await readFile(await download.path(), 'utf8')
    assert.ok(exported.includes(data.html))
    assert.ok(exported.includes('"01","failed"'))
    assert.ok(!exported.includes('"02","observed"'))
    for (const [lang, width] of [
      ['zh-CN', 320],
      ['en', 780],
      ['ja', 1320],
    ]) {
      await page.selectOption('#lang', lang)
      await page.setViewportSize({ width, height: 800 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.equal(await tally(), '5')
    }
    await page.click('#reset')
    assert.equal(await tally(), '33')
    assert.equal(await page.locator('#bad').count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS 多条路线独立运行、中途停止、可见证据、浏览器离线核对、原图与三语窄屏')
  } finally {
    await ctx.close()
    await rm(root, { recursive: true, force: true })
  }
}
