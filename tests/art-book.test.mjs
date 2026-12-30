import test from 'node:test'
import assert from 'node:assert/strict'
import { readArtBook, artBytes, artLimits } from '../src/author/index.ts'
import { library } from './art-helper.mjs'

test('两个对象只保留一份图像。按发布页转义后的 UTF-8 字节计算上限', () => {
  const art = library()
  const next = readArtBook(art)
  assert.equal(next.sources[0].asset, art.sources[0].asset)
  assert.deepEqual(art, readArtBook(JSON.parse(JSON.stringify(art))))
  assert.notEqual(next.sources, art.sources)
  assert.equal(artBytes(art), Buffer.byteLength(JSON.stringify(art).replaceAll('<', '\\u003c')))
  next.bindings['enemy/0'].aliases.hurt = '高兴'
  assert.equal(art.bindings['enemy/0'].aliases.hurt, '挨打')
  next.sources[0].name = '改名后'
  assert.equal(art.sources[0].name, '熊蜂')
})
test('拒绝缺失图集、非法映射与危险尺寸，不对外部输入执行脚本', () => {
  const a = library()
  for (const [patch, reason] of [
    [{ source: 'missing' }, /source/],
    [{ aliases: { hurt: '消失' } }, /aliases/],
    [{ flip: 2 }, /flip/],
    [{ rate: 0 }, /rate/],
    [{ scale: 300 }, /scale/],
    [{ dy: -30000 }, /dy/],
    [{ dx: Infinity }, /dx/],
  ]) {
    assert.throws(() => readArtBook({ ...a, bindings: { one: { source: 'art-1', ...patch } } }), reason)
  }
  assert.throws(() => readArtBook({ ...a, sources: [...a.sources, ...a.sources] }), /id/)
  assert.throws(() => readArtBook({ ...a, sources: new Array(artLimits.sources + 1) }), /sources/)
  assert.throws(
    () =>
      readArtBook({
        ...a,
        bindings: Object.fromEntries(Array.from({ length: artLimits.bindings + 1 }, (_, i) => [i, {}])),
      }),
    /bindings/,
  )
  const b = JSON.parse(JSON.stringify(a))
  b.bindings['walker/lan'].callback = 'alert(1)'
  const read = readArtBook(b)
  assert.ok(!JSON.stringify(read).includes('alert(1)'))
  assert.equal(Object.getPrototypeOf(read.bindings), null)
})
