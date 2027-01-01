/** @file 旧路线回放时，探针不能影响输入、状态或截图。失败时不输出看似完整的核对表。 */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { record } from '../tools/tour/output.mjs'
import { digest } from '../tools/tour/runner.mjs'

export async function wordsBrowser(browser, packed, plan, baseline) {
  const root = await mkdtemp(join(tmpdir(), 'tour-words-'))
  try {
    const { dir, run, words } = await record(browser, packed, plan, root, { words: true })
    assert.deepEqual(run, baseline)
    const read = (file) => readFile(join(dir, file), 'utf8')
    const manifest = await read('SHA256SUMS')
    const index = await read('index.html')
    for (const file of ['words.json', 'words.csv', 'words.html']) {
      assert.ok(manifest.includes(digest(await read(file)) + '  ' + file + '\n'))
      assert.ok(index.includes('href="' + file + '"'))
    }
    const data = JSON.parse(await read('words.json'))
    assert.equal(data.html, run.html)
    assert.equal(data.frames, run.frame)
    assert.equal(words.calls, data.calls)
    assert.equal(words.records, data.records.length)
    assert.ok(data.calls > run.frame)
    assert.ok(data.records.every((r) => r.language === 'ja' && r.first >= 1 && r.last <= run.frame))
    assert.ok(data.records.some((r) => r.first === 1 && r.size > 0 && /[ぁ-んァ-ン一-龯]/u.test(r.text)))
    await checkPage(browser, dir, data)
    const failed = await record(
      browser,
      packed,
      { ...plan, steps: [{ frames: 2, expect: { stage: 'wrong' } }] },
      root,
      { words: true },
    )
    assert.match(failed.run.error, /wrong/)
    assert.equal(failed.words, undefined)
    assert.equal(
      (await readdir(failed.dir)).some((s) => s.startsWith('words.')),
      false,
    )
    assert.doesNotMatch(await readFile(join(failed.dir, 'index.html'), 'utf8'), /href="words[.]/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
  console.log('PASS 画布文字与原始输入及画面一致，失败时不发布文字表')
}

/** @brief 词典的输入、正文和键只当数据。核对截图锚点和错误后清空词典。 */
async function checkPage(browser, dir, data) {
  const p = await browser.newPage({ viewport: { width: 320, height: 800 } })
  const errors = []
  try {
    const url = 'https://words.invalid/'
    p.on('pageerror', (e) => errors.push(e.message))
    await p.context().setOffline(true)
    await p.route('**/*', (r) => {
      const file = r.request().url().slice(url.length)
      if (r.request().url().startsWith(url) && /^(?:words[.]html|screens\/[0-9]{3}[.]png)$/.test(file))
        return r.fulfill({ path: join(dir, file) })
      errors.push(file)
      return r.abort()
    })
    await p.goto(url + 'words.html')
    await p.waitForSelector('#list button')
    const row = data.records.find((r) => r.example && r.text.trim().length > 1)
    assert.ok(row)
    for (const lang of ['zh-CN', 'en', 'ja']) {
      await p.selectOption('#lang', lang)
      assert.equal(await p.getAttribute('html', 'lang'), lang)
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
    }
    const supply = (body) =>
      p.setInputFiles('#script', {
        name: 'script.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(body)),
      })
    const key = 'test.key</code><img src=x>'
    await supply({
      format: 'ultra.script/1',
      project: 'words',
      text: [{ key, locale: row.language, plain: row.text }],
    })
    await p.waitForSelector('#same')
    await p.click('#clear')
    await p.selectOption('#same', 'exact')
    await p.fill('#find', 'test.key')
    await p.waitForSelector('#matches code')
    assert.equal(await p.textContent('#matches code'), key)
    assert.equal(await p.getAttribute('#image', 'href'), 'index.html#s' + row.example)
    await p.waitForFunction(() => document.getElementById('still').naturalWidth === 768)
    await supply({ format: 'unknown' })
    await p.waitForSelector('#file.error')
    assert.equal(await p.isVisible('#same'), false)
    await p.click('#clear')
    assert.ok((await p.textContent('#count')).startsWith(data.records.length + ' / '))
    assert.deepEqual(errors, [])
  } finally {
    await p.close()
  }
}
