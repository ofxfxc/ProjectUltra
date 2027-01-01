/** @file 测试作品实际画笔、三语离线校样、用户入口和不完整素材的清理。 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { publishArtwork } from '../tools/artwork/output.mjs'

/** @brief 在浏览器实际解码图片，检查尺寸、摘要、小图和语言切换。 */
export async function reviewArtwork(browser, dir) {
  const read = (name) => readFile(join(dir, name))
  const data = JSON.parse(await read('artwork.json'))
  const sums = String(await read('SHA256SUMS'))
    .trim()
    .split('\n')
  assert.equal(data.images.length, 28)
  assert.equal(sums.length, 31)
  for (const line of sums) {
    const [expected, path] = line.split('  ')
    const hash = createHash('sha256')
      .update(await read(path))
      .digest('hex')
    assert.equal(hash, expected, path)
    const photo = data.images.find((p) => p.file === path)
    if (photo) assert.equal(photo.sha256, hash)
  }
  const page = await browser.newPage({ locale: 'ja', viewport: { width: 320, height: 690 } })
  const problems = []
  try {
    await page.context().setOffline(true)
    page.on('pageerror', (e) => problems.push(e.message))
    const allowed = new Set(['index.html', ...data.images.map((s) => s.file)])
    const local = browser.browserType().name() === 'firefox'
    if (!local)
      await page.route('**/*', (r) => {
        const url = new URL(r.request().url())
        const path = url.pathname.slice(1)
        if (url.host === 'press.invalid' && allowed.has(path))
          return r.fulfill({ path: join(dir, path) })
        problems.push(url.href)
        return r.abort()
      })
    await page.goto(
      local ? pathToFileURL(join(dir, 'index.html')).href : 'https://press.invalid/index.html',
    )
    assert.equal(await page.inputValue('#choice'), 'ja')
    for (const [i, tag] of ['zh-CN', 'en', 'ja'].entries()) {
      await page.selectOption('#ui', { index: i })
      assert.equal(await page.getAttribute('html', 'lang'), tag)
      await page.selectOption('#choice', tag)
      assert.equal(await page.locator('article:visible').count(), 12)
      assert.equal(await page.locator('[data-id=small]:visible .samples img').count(), 2)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    }
    await page.selectOption('#choice', '')
    const sizes = await page.locator('.board img').evaluateAll((images) =>
      Promise.all(
        images.map(async (i) => {
          i.loading = 'eager'
          await i.decode()
          return [i.naturalWidth, i.naturalHeight]
        }),
      ),
    )
    assert.deepEqual(
      sizes,
      data.images.map((p) => [p.width, p.height]),
    )
    await page.setViewportSize({ width: 1280, height: 780 })
    assert.equal(await page.locator('article:visible').count(), 28)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 1280)
    assert.deepEqual(problems, [])
  } finally {
    await page.close()
  }
}

export async function artworkBrowser(browser) {
  const root = await mkdtemp(join(tmpdir(), 'artwork-'))
  try {
    const { dir } = await publishArtwork(browser, 'tools/artwork/stitch/index.ts', undefined, root)
    await reviewArtwork(browser, dir)
    const entry = join(root, 'artist.ts')
    await writeFile(
      entry,
      "export default { languages:[{locale:'pl',suffix:'polish'}],draw({ctx,width,height}){ctx.fillStyle='blue';ctx.fillRect(0,0,width,height)} }",
    )
    const result = await publishArtwork(browser, entry, ['cover'], root)
    assert.equal(result.rows[0].file, 'itch/cover_polish.png')
    const before = await readdir(root)
    await assert.rejects(publishArtwork(browser, entry, ['header', 'logo'], root), /透明背景/)
    assert.deepEqual(await readdir(root), before)
    console.log('PASS 商店画笔、三语缩略图、自定义入口、透明画幅和失败清理')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
