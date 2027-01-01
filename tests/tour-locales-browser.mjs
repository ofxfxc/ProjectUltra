/** @file 以不同语速、一个分歧和一次未命中检查验证离线对照及人工记录。 */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { verify } from '../tools/tour/verify/build.mjs'
import { parallel } from '../tools/tour/locales/build.mjs'
import { digest } from '../tools/tour/runner.mjs'

const html =
  Buffer.from(`<!doctype html><html><main><canvas width="768" height="432"></canvas></main><script>
const locale=document.documentElement.lang=navigator.language
let f=0
function draw(){
 const el=document.querySelector('canvas')
 f++
 el.dataset.stage=f>=(locale==='en'?4:2)?'wave':'speech'
 el.dataset.room=f>=6?'east':'start'
 el.getContext('2d').fillText(locale,10,20)
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
</script></html>`)
const title = '</script><img id=bad src=x>'
function plan(locale, limit) {
  return {
    format: 'ultra.tour/1',
    locale,
    title,
    steps: [
      { until: { stage: 'wave', language: locale }, limit },
      { shot: title, note: '=7+2', frames: 2 },
      { shot: 'Another', keys: ['Z'] },
    ],
  }
}
export async function localesBrowser(browser) {
  const root = await mkdtemp(join(tmpdir(), 'languages-'))
  const ctx = await browser.newContext({ offline: true })
  try {
    const dirs = []
    for (const lang of ['fr', 'en']) {
      const { dir } = await verify(browser, html, [plan(lang, 8), plan(lang, 2)], root)
      dirs.push(dir)
    }
    const { dir, failed, data } = await parallel(dirs, root)
    assert.ok(failed)
    assert.deepEqual(
      data.routes.map((r) => [r.compared, r.waits, r.changed, r.stopped]),
      [
        [3, 1, 2, false],
        [0, 0, 0, true],
      ],
    )
    assert.equal(data.rows.length, 6)
    assert.equal(data.rows[3].cells[1].picture, 'screens/2-02-0001.png')
    assert.equal(data.rows[4].cells[1].frame, undefined)
    const files = new Map()
    for (const line of (await readFile(join(dir, 'SHA256SUMS'), 'utf8')).trimEnd().split('\n')) {
      const [hash, name] = line.split('  ')
      assert.match(name, /^(index\.html|review\.csv|screens\/[12]-0[12]-000[123]\.png)$/)
      const bytes = await readFile(join(dir, name))
      assert.equal(digest(bytes), hash)
      files.set(name, bytes)
    }
    assert.equal(files.size, 9)
    const page = await ctx.newPage()
    const base = 'https://parallel.invalid/'
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(10000)
    await page.route('**/*', (r) => {
      const url = r.request().url()
      const name = url.slice(base.length)
      if (!url.startsWith(base) || !files.has(name)) {
        errors.push(url)
        return r.abort()
      }
      return r.fulfill({
        body: files.get(name),
        contentType: name.endsWith('.png') ? 'image/png' : 'text/html;charset=utf-8',
      })
    })
    await page.goto(base + 'index.html')
    await page.waitForSelector('#cards img')
    assert.equal(await page.locator('#bad').count(), 0)
    assert.equal(await page.locator('#jump option').count(), 5)
    for (const [lang, width] of [
      ['en', 320],
      ['ja', 800],
      ['zh-CN', 1280],
    ]) {
      await page.selectOption('#lang', lang)
      await page.setViewportSize({ width, height: 860 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    }
    await page.locator('#cards img').first().click()
    assert.ok(await page.isVisible('dialog[open]'))
    await page.keyboard.press('Escape')
    await page.selectOption('#group', 'waits')
    assert.equal(await page.locator('#jump option').count(), 1)
    await page.selectOption('#group', 'alerts')
    assert.equal(await page.locator('#jump option').count(), 3)
    await page.click('#reset')
    const note = page.locator('textarea').first()
    await note.fill('=1+2')
    await page.locator('#cards select').first().selectOption('fix')
    await page.selectOption('#group', 'fix')
    const save = async (id) => {
      const [download] = await Promise.all([page.waitForEvent('download'), page.click(id)])
      return readFile(await download.path())
    }
    assert.ok((await save('#excel')).toString().includes("'=1+2"))
    const notes = await save('#save')
    await page.locator('#cards select').first().selectOption('ok')
    assert.equal(await page.locator('#jump option').count(), 0)
    await page.reload()
    await page.setInputFiles('#file', {
      name: 'record.json',
      mimeType: 'application/json',
      buffer: notes,
    })
    await page.waitForFunction(() => document.querySelector('textarea')?.value === '=1+2')
    assert.deepEqual(errors, [])
    await assert.rejects(() => parallel([dirs[0], dirs[0]], root), /不同的起始语言/)
    await writeFile(join(dirs[1], '01/screens/001.png'), 'stale')
    await assert.rejects(() => parallel(dirs, root), /SHA256SUMS/)
  } finally {
    await ctx.close()
    await rm(root, { force: true, recursive: true })
  }
}
