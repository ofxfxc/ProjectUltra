/** @file 在 UTF-8、网页标记、编辑取消与大文件的交界处复查剧本读入。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { importFile, readSource } from '../src/maker/files.ts'
import { fresh } from '../src/maker/defaults.ts'
const block = 128 * 1024,
  head = '<script type="application/json" id="ultra-pier">',
  suffix = '</script>'
const d = fresh()
d.lines['zh-CN'].title = '夜市🌸'
const json = JSON.stringify(d)
const content = head + json + suffix
test('起止标签或多字节字符落在读块之间，导入在数据岛结束时停止', async () => {
  for (const edge of [
    5,
    head.length - 1,
    Buffer.byteLength(content.split('🌸')[0]) + 1,
    Buffer.byteLength(content) - 3,
  ]) {
    const padding = '<!--' + 'x'.repeat(block - edge - 7) + '-->'
    const source = padding + content
    const page = new Blob([source, '<script>', 'x'.repeat(4 * block), suffix])
    let end = 0
    const part = await readSource({
      size: page.size,
      slice(i, stop) {
        end = stop
        return page.slice(i, stop)
      },
    })
    assert.ok(end <= 2 * block)
    assert.equal(part, source)
    assert.deepEqual(importFile(part), d)
  }
})
test('纯 JSON 中保留疑似脚本字符。读入超过旧窗口时不能截断后接受损坏的文件', async () => {
  const full = structuredClone(d)
  full.lines.en.title = suffix
  const source = '\ufeff' + JSON.stringify(full) + ' '.repeat(8 * 1024 * 1024)
  const a = await readSource(new Blob([source]))
  assert.deepEqual(importFile(a), full)
  assert.throws(() => importFile(a + '!'))
  const long = { size: 1024 ** 3, slice: (start, end) => new Blob(['{', ' '.repeat(end - start - 1)]) }
  await assert.rejects(readSource(long), /size/)
})
test('取消读取后不再请求下一块，截断网页不会覆盖剧本', async () => {
  let n = 0
  const partial = new Blob([head, 'x'.repeat(3 * block)])
  const task = {
    size: partial.size,
    slice(i, j) {
      n++
      return partial.slice(i, j)
    },
  }
  assert.equal(await readSource(task, () => n < 1), '')
  assert.equal(n, 1)
  const incomplete = await readSource(partial)
  assert.throws(() => importFile(incomplete), /size|format/)
})
