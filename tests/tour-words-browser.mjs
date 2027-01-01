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
    for (const file of ['words.json', 'words.csv']) {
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
