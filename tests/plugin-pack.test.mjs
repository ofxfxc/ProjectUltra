/** @file 脚本只通过专用发行入口进入成品。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { pluginTag } from '../src/player/index.ts'

test('保留 UTF-8 源码和许可，HTML 结束标记与替换元字符不打开新节点', () => {
  const code =
    '/* © 夜 */\nexport default { api:1, id:"meter", setup() { /* </ScRiPt><script>alert()</script> */ } }\n// $& $1 $\x60'
  const input = [{ name: '光谱.mjs', ids: ['meter'], code, ignored: 'draft.txt' }]
  const html = pluginTag(input)
  assert.equal((html.match(/<script/gi) ?? []).length, 1)
  assert.equal((html.match(/<\/script/gi) ?? []).length, 1)
  const [file] = JSON.parse(html.slice(html.indexOf('>') + 1, html.lastIndexOf('<')))
  assert.deepEqual(file, { name: '光谱.mjs', code, ids: ['meter'] })
})

test('空集合不增加发行节点，拒绝空脚本、路径和无效 ID 清单', () => {
  assert.equal(pluginTag([]), '')
  for (const name of ['../a.mjs', 'a\\b.js', 'a.js\n', 'x.json', false]) {
    assert.throws(() => pluginTag([{ name, code: 'export default []' }]))
  }
  for (const ids of [null, [], [''], [3]]) {
    assert.throws(() => pluginTag([{ name: 'a.js', ids, code: 'export default []' }]))
  }
  assert.throws(() => pluginTag([{ name: 'a.mjs', code: '  ' }]))
})
test('读取文件不执行模块，保留字节序标记且不悄悄转换坏编码', async () => {
  const { readPluginSource } = await import('../src/player/index.ts')
  const code = '\uFEFFthrow Error("never run")'
  const file = await readPluginSource(new File([code], '声.js'))
  assert.equal(file.code, code)
  await assert.rejects(() => readPluginSource(new File([new Uint8Array([0xf0, 0x80])], 'bad.js')))
  await assert.rejects(() => readPluginSource(new File(['{}'], 'map.json')))
})
