import test from 'node:test'
import assert from 'node:assert/strict'
import { encodePng, reviseSprite, importAseprite, spritePixels } from '../src/author/index.ts'
import { library } from './art-helper.mjs'
import { readArtwork } from '../src/maker/art/files.ts'
import { sequence, cut, inspectGrid } from '../src/maker/art/grid.ts'

const sheet = library().sources[0].asset
const png = async () => new File([await encodePng(spritePixels(sheet))], '白 夜.PNG')
const json = (data) => new File([JSON.stringify(data)], '灯.json')
const frame = (x) => ({ frame: { x, y: 0, w: 1, h: 1 }, duration: 60 + x * 30 })
const clip = {
  frames: [frame(0), frame(3)],
  meta: {
    image: 'missing.png',
    size: { w: 4, h: 1 },
    frameTags: [{ name: '笑', direction: 'pingpong_reverse', from: 0, to: 1 }],
  },
}
test('选择一个文件或一对，不使用元数据里的文件名。保留反转、时长和往返', async () => {
  const bitmap = await png()
  const { asset, name, grid } = await readArtwork([json(clip), bitmap])
  assert.equal(name, '白 夜')
  assert.equal(grid, false)
  assert.equal(asset.pixels, sheet.pixels)
  assert.equal(asset.clips.笑.frames[0].value.x, 3)
  assert.equal(asset.clips.笑.frames[1].duration, 0.06)
  assert.equal(asset.clips.笑.pingPong, true)
  assert.equal(inspectGrid(asset, '笑'), undefined)
  assert.deepEqual((await readArtwork([json(asset)])).asset, asset)
  assert.deepEqual((await readArtwork([json(library())])).book, library())
  await assert.rejects(readArtwork([json(clip)]), /art.pair/)
  await assert.rejects(readArtwork([bitmap, bitmap]), /art.files/)
  await assert.rejects(
    readArtwork([bitmap, json({ ...clip, meta: { size: { w: 5, h: 2 } } })]),
    /art.mismatch/,
  )
  await assert.rejects(readArtwork([new File(['<svg/>'], 'fake.png')]), /png.file/)
  await assert.rejects(readArtwork([new File(['<svg/>'], 'x.svg')]), /art.files/)
})
test('导入重叠动画标签前预留实际引用数量，不先展开巨大的范围', () => {
  const limits = { frames: 2, tags: 2 }
  const tags = [...clip.meta.frameTags, { name: 'idle', from: 0, to: 0 }]
  assert.throws(
    () => importAseprite({ ...clip, meta: { frameTags: tags } }, {}, limits),
    /sprite.frames/,
  )
  assert.throws(
    () => importAseprite({ ...clip, meta: { frameTags: tags } }, {}, { ...limits, tags: 1 }),
    /sprite.tags/,
  )
  assert.throws(() => importAseprite(clip, {}, { ...limits, frames: 1 }), /sprite.frames/)
})
test('按行切片、单次、往返、倒放与重复格。只替换一个标签，未映射的角色不会把整页当成一帧', async () => {
  const input = await readArtwork([await png()])
  assert.equal(input.grid, true)
  const edit = { columns: 4, rows: 1, fps: 8, order: '1-4, 3、2，4-2', loop: false, ping: true }
  const src = reviseSprite(input.asset, { credit: 'A' })
  const asset = cut(src, 'walk.left', edit)
  assert.equal(src.clips.idle.frames[0].value.w, 4)
  assert.equal(asset.clips.idle.frames[0].value.w, 1)
  assert.equal(asset.credit, 'A')
  assert.equal(asset.pixels, src.pixels)
  assert.equal(reviseSprite(asset, { credit: undefined }).credit, undefined)
  assert.deepEqual(inspectGrid(asset, 'walk.left'), { ...edit, order: '1,2,3,4,3,2,4,3,2' })
  assert.deepEqual(sequence(edit.order, 4), [0, 1, 2, 3, 2, 1, 3, 2, 1])
  assert.throws(() => cut(src, 'oops', { ...edit, columns: 3 }), /grid/)
  for (const s of ['', '-1', '1-4,0', '1-5', '4,', '1.5', '0-3', '2--2', '1-900000000'])
    assert.throws(() => sequence(s, 4), /order/)
  assert.throws(() => sequence('1-2049', 4000), /order/)
  assert.ok(Object.hasOwn(cut(src, '__proto__', edit).clips, '__proto__'))
})
