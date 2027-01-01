/** @file 直接核对浏览器下载的玩家包和内部核对包。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { unzipSync, strFromU8 } from 'fflate'

/** @brief 使用当前稿导出两份 ZIP，分别验证公开范围与字节摘要。 */
export async function publish(p, shot = async () => {}) {
  const hash = (b) => createHash('sha256').update(b).digest('hex')
  const get = async (what) => {
    await p.click('#export')
    if (!(await p.isVisible('#release-tools button[data-download=web]')))
      await p.click('#release-tools summary')
    await shot(what, p)
    const [dl] = await Promise.all([
      p.waitForEvent('download'),
      p.click('dialog [data-download=' + what + ']'),
    ])
    assert.ok(dl.suggestedFilename().endsWith('-' + what + '.zip'))
    return readFile(await dl.path())
  }
  const web = await get('web'),
    review = await get('review')
  const files = unzipSync(web),
    internal = unzipSync(review)
  assert.deepEqual(Object.keys(files), ['index.html', 'CREDITS.txt', 'NOTICES.txt'])
  const record = JSON.parse(strFromU8(internal['manifest.json']))
  assert.equal(record.upload.sha256, hash(web))
  for (const row of record.web) assert.equal(hash(files[row.path]), row.sha256)
  assert.ok(internal['rights.csv'])
  const script = JSON.parse(strFromU8(internal['script.json']))
  assert.equal(script.project, record.project)
  assert.deepEqual(script.languages, record.languages)
  for (const [field, path] of [
    ['text', 'text.csv'],
    ['cues', 'routes.csv'],
  ]) {
    assert.equal(record.script[field], script[field].length)
    assert.equal(strFromU8(internal[path]).trim().split('\n').length, script[field].length + 1)
    assert.ok(!files[path])
  }
  assert.ok(!files['script.json'])
  assert.ok(!internal['index.html'])
  assert.ok(await p.isHidden('#share-dialog'))
  await p.evaluate(() => (document.querySelector('#release-tools').open = false))
  console.log('PASS 网页上传包与内部清单逐文件一致', record.title, record.entries.length)
  return { web, review, html: strFromU8(files['index.html']) }
}
