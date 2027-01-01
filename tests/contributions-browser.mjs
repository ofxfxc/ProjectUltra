/** @file 贡献核对页在断网浏览器中比对实际源文件，更新、回退和换版。 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdtemp, rm, mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { gather } from '../tools/records/files.mjs'
import { sourcePages, ranges } from '../tools/records/pages.mjs'
import { reviewPage } from '../tools/records/review/build.mjs'

/** @brief 选择源码与凭据只留摘要。测试名称和正文不得出现在下载文件。 */
export async function contributionsBrowser(browser) {
  const { info, sheets } = await gather('engine')
  const { page: body, data } = await reviewPage({
    ...info,
    programFiles: sheets.length,
    title: '核对用 <程序>',
    pages: sourcePages(sheets).entries.map(ranges),
  })
  const ctx = await browser.newContext({
    viewport: { width: 320, height: 760 },
    acceptDownloads: true,
    serviceWorkers: 'block',
  })
  const folder =
    browser.browserType().name() === 'firefox'
      ? await mkdtemp(join(tmpdir(), 'ultra-contributions-'))
      : null
  const f = folder && join(folder, 'review.html')
  const url = f ? pathToFileURL(f).href : 'https://contributions.invalid/'
  try {
    if (f) await writeFile(f, body)
    const p = await ctx.newPage()
    p.setDefaultTimeout(6500)
    const problems = []
    p.on('pageerror', (err) => problems.push(err.message))
    await ctx.route('**/*', (r) => {
      if (r.request().url() === url && r.request().isNavigationRequest())
        return r.fulfill({ body, contentType: 'text/html;charset=utf-8' })
      problems.push(r.request().url())
      return r.abort()
    })
    await ctx.setOffline(true)
    const text = (id) => p.textContent('#' + id)
    const val = (id) => p.inputValue('#' + id)
    const select = (id, value) => p.selectOption('#' + id, value)
    const click = (id) => p.click('#' + id)
    const ask = async (id) => {
      const [file] = await Promise.all([p.waitForEvent('download'), click(id)])
      return readFile(await file.path(), 'utf8')
    }
    const read = async (data) =>
      p.setInputFiles('#read', {
        name: 'previous.json',
        buffer: Buffer.from(JSON.stringify(data)),
        mimeType: 'application/json',
      })
    const wait = async (test) => p.waitForFunction(test)
    await p.goto(url)
    await p.waitForSelector('#rows .file')
    assert.equal(await text('product'), '核对用 <程序>')
    for (const lang of ['en', 'ja', 'zh-CN']) {
      await select('lang', lang)
      assert.equal(await p.getAttribute('html', 'lang'), lang)
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
    }
    await select('filter', 'sampled')
    const n = data.files.filter((x) => x.pages.length).length
    assert.equal(await text('count'), n + ' / ' + data.files.length)
    await select('filter', 'all')
    await click('next')
    assert.equal(await text('name'), data.files[14].path)
    await click('prev')
    const source = await readFile(data.files[0].path)
    const project = await mkdtemp(join(tmpdir(), 'ultra-folder-'))
    try {
      for (const [index, item] of data.files.slice(0, 2).entries()) {
        const dst = join(project, item.path)
        await mkdir(dirname(dst), { recursive: true })
        await writeFile(dst, index === 0 ? source : 'modified')
      }
      // Chrome 158 在小于 400 × 300 的顶层窗口取消目录选择。仅在选择时放宽窗口。
      await p.setViewportSize({ width: 680, height: 760 })
      await p.setInputFiles('#folder', project)
      await p.setViewportSize({ width: 320, height: 760 })
      await wait(() => document.getElementById('local-count').textContent.includes('本机一致 1'))
      await p.dispatchEvent('#folder', 'cancel')
      assert.match(await text('message'), /放大浏览器/)
      assert.match(await text('local-count'), /本机一致 1/)
      await select('filter', 'localChanged')
      assert.equal(await text('name'), data.files[1].path)
      assert.equal(await text('count'), '1 / ' + data.files.length)
      await select('filter', 'localMissing')
      assert.equal(await text('count'), data.files.length - 2 + ' / ' + data.files.length)
      await click('remove-scan')
      assert.equal(await text('local-count'), '')
      assert.equal(await val('filter'), 'all')
      await select('group', 'engine')
      await select('group', 'all')
      assert.equal(await text('name'), data.files[0].path)
    } finally {
      await rm(project, { recursive: true, force: true })
    }
    const input = (id, buffer) =>
      p.setInputFiles('#' + id, { name: 'private-name.txt', buffer, mimeType: 'text/plain' })
    await input('source-file', source)
    await wait(() => document.getElementById('message').textContent.includes('一致'))
    await input('source-file', Buffer.alloc(source.length))
    await wait(() => document.getElementById('message').textContent.includes('不同'))
    await select('status', 'logged')
    await click('apply')
    assert.match(await text('message'), /留档前/)
    await select('origin', 'joint')
    await select('ai', 'assisted')
    await p.fill('#owner', '=sample')
    await select('lang', 'ja')
    assert.equal(await val('owner'), '=sample')
    await select('lang', 'zh-CN')
    await p.locator('#rows .file').nth(1).click()
    assert.match(await text('message'), /尚未/)
    assert.equal(await text('name'), data.files[0].path)
    const proof = Buffer.from('not a real agreement or public text')
    await input('evidence-file', proof)
    await wait(() => document.getElementById('proof').textContent.length === 64)
    const digest = createHash('sha256').update(proof).digest('hex')
    assert.equal(await text('proof'), digest)
    for (const name of ['contribution', 'evidence', 'rights', 'limits'])
      await p.fill('#' + name, 'Test ' + name)
    await click('apply')
    await wait(() => document.getElementById('undo').disabled === false)
    const raw = await ask('save')
    assert.ok(!raw.includes('private-name') && !raw.includes(proof.toString()))
    const json = JSON.parse(raw)
    assert.equal(json.files[0].note.proof, digest)
    const csv = await ask('csv')
    assert.match(csv, /"'=sample"/)
    await click('batch')
    await p.waitForSelector('#confirm[open]')
    await p.keyboard.press('Escape')
    await p.waitForSelector('#confirm', { state: 'hidden' })
    assert.equal(await p.locator('#rows .logged').count(), 1)
    await click('batch')
    await click('replace')
    await wait(() => document.querySelectorAll('#rows .logged').length > 1)
    await click('undo')
    assert.equal(await p.locator('#rows .logged').count(), 1)
    await read({ ...json, scope: 'editor' })
    await wait(() => document.getElementById('message').textContent.includes('分开'))
    await read({ ...json, files: [...json.files, json.files[0]] })
    await wait(() => document.getElementById('message').textContent.includes('无法读取'))
    assert.equal(await text('proof'), digest)
    json.files[0].sha256 = '0'.repeat(64)
    await read(json)
    await p.waitForSelector('#confirm[open]')
    await click('replace')
    await wait(() => document.getElementById('status').value === 'review')
    assert.equal(await text('proof'), '')
    assert.equal(await val('owner'), '=sample')
    await select('filter', 'changed')
    assert.equal(await text('count'), '1 / ' + data.files.length)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
    assert.deepEqual(problems, [])
    console.log('PASS 程序贡献清单、三语窄屏、核对源文件、凭据摘要、批量取消与撤销、异作及换版')
  } finally {
    await ctx.close()
    if (folder) await rm(folder, { recursive: true, force: true })
  }
}
