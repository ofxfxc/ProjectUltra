/** @file 运行两份独立的小画布。画面边缘的一个像素和中途一帧的状态变化必须都能被找到。 */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compare } from '../tools/tour/compare/build.mjs'
import { digest } from '../tools/tour/runner.mjs'

const scene = (after) =>
  Buffer.from(`<!doctype html><html lang="zh-CN"><head></head>
<body><main><canvas width="768" height="432" data-stage="map" data-room="start"></canvas>
<button data-store="save">Save</button></main>
<script>
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
const next=${after}
let tick=-1,flip=false
addEventListener('keydown',()=>flip=next)
function frame(){
  tick++
  canvas.dataset.room=flip && tick===2?'other':'start'
  c.fillStyle='#182530'
  c.fillRect(0,0,768,432)
  if(next && tick===2){ c.fillStyle='white';c.fillRect(767,431,1,1) }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
</script></body></html>`)
export async function compareBrowser(browser) {
  const root = await mkdtemp(join(tmpdir(), 'compare test-'))
  const old = scene(false),
    next = scene(true)
  const route = {
    format: 'ultra.tour/1',
    locale: 'zh-CN',
    title: '<img src=x> 画面',
    sha256: digest(old),
    steps: [{ frames: 2, shot: '边缘' }, { shot: '恢复' }],
  }
  const other = {
    ...route,
    title: '临时事件' + 'LongTitle'.repeat(12),
    steps: [{ keys: ['Z'], frames: 4, expect: { room: 'start' } }],
  }
  const stopped = {
    ...route,
    title: '停止',
    steps: [{ keys: ['Z'], frames: 2, expect: { room: 'start' } }, { shot: '末帧' }],
  }
  const ctx = await browser.newContext({ offline: true })
  try {
    await assert.rejects(() => compare(browser, next, old, [route], root), /SHA-256/)
    const { dir, report, match } = await compare(browser, old, next, [route, other, stopped], root)
    assert.equal(match, false)
    const [pixels, event, stop] = report.comparisons
    assert.equal(pixels.status, 'pixels')
    assert.deepEqual(pixels.shots[0].change, {
      pixels: 1,
      rect: { x: 767, y: 431, width: 1, height: 1 },
      mask: 'pixels-1.png',
    })
    assert.equal(pixels.shots[1].change, undefined)
    assert.deepEqual(event.divergence, {
      step: 1,
      frame: 2,
      key: 'room',
      before: 'start',
      after: 'other',
    })
    assert.equal(event.shots.length, 0)
    assert.deepEqual(stop.steps, [2, 1])
    assert.equal(stop.status, 'flow')
    assert.equal(stop.shots[0].before, undefined)
    assert.equal(stop.shots[1].after, undefined)
    const files = new Map()
    for (const line of (await readFile(join(dir, 'SHA256SUMS'), 'utf8')).trim().split('\n')) {
      const [sum, file] = line.split('  ')
      assert.ok(!file.includes('..') && !files.has(file))
      const raw = await readFile(join(dir, file))
      assert.equal(digest(raw), sum)
      files.set(file, raw)
    }
    const read = (f) => JSON.parse(files.get(f))
    assert.equal(read('01/after/route.json').sha256, digest(next))
    assert.equal(read('01/before/route.json').sha256, route.sha256)
    assert.equal(read('03/after/walk.json').error.includes('other'), true)
    const p = await ctx.newPage()
    const errors = []
    p.setDefaultTimeout(8000)
    p.on('pageerror', (e) => errors.push(e.message))
    const base = 'https://offline.invalid/'
    await p.route('**/*', (r) => {
      const url = r.request().url()
      const key = url.slice(base.length)
      if (!url.startsWith(base) || !files.has(key)) {
        errors.push(key)
        return r.abort()
      }
      return r.fulfill({
        body: files.get(key),
        contentType: key.endsWith('.png') ? 'image/png' : 'text/html;charset=utf-8',
      })
    })
    await p.goto(base + 'index.html')
    await p.waitForSelector('#name:not(:empty)')
    assert.equal(await p.textContent('#name'), '边缘')
    assert.equal(await p.locator('#title img').count(), 0)
    await p.click('#diff')
    await p.waitForSelector('#mask')
    await p.check('#filter')
    assert.equal(await p.locator('#shots button').count(), 1)
    await p.click('#summary')
    await p.click('.license summary')
    assert.match(await p.textContent('.license pre'), /Permission is hereby granted/)
    for (const [w, lang] of [
      [320, 'en'],
      [345, 'ja'],
      [940, 'zh-CN'],
    ]) {
      await p.setViewportSize({ width: w, height: 740 })
      await p.selectOption('#lang', lang)
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w)
      assert.equal(
        await p.locator('#routes').evaluate((s) => s.clientWidth <= s.parentElement.clientWidth),
        true,
      )
    }
    await p.selectOption('#routes', '02')
    assert.equal(await p.isVisible('#empty'), true)
    assert.match(await p.textContent('#difference'), /room.*other/)
    assert.equal(await p.isVisible('#route'), false)
    await p.selectOption('#routes', '03')
    assert.equal(await p.isVisible('#left'), false)
    assert.equal(await p.isVisible('#right'), true)
    await p.click('#next')
    assert.equal(await p.isVisible('#left'), true)
    assert.equal(await p.isVisible('#right'), false)
    await p.selectOption('#routes', '01')
    assert.equal(await p.isVisible('#route'), true)
    assert.deepEqual(errors, [])
    console.log('PASS 网页对照、末像素、短暂事件、错位截图、三语断网报告、校验清单')
  } finally {
    await ctx.close()
    await rm(root, { recursive: true, force: true })
  }
}
