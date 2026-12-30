/** @file 作者侧图集与公开协作包的往返。Node 下不需要 DOM。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { iris, unit } from '../src/maker/art/iris/index.ts'
import { decodePng, spritePixels, readSpriteAsset } from '../src/author/index.ts'
import { spriteArchive } from '../src/maker/art/package.ts'
import { readArtwork } from '../src/maker/art/files.ts'

test('原画每一格均有留白，静态脚底与播放中的身体分开定位，所有动作都可读', () => {
  const asset = iris()
  assert.equal(asset, iris())
  assert.equal(Object.keys(asset.clips).length, 32)
  const { width, height, data } = spritePixels(asset)
  assert.equal(width, 8 * unit)
  assert.equal(height, 13 * unit)
  for (let y = 0; y < height; y += unit)
    for (let x = 0; x < width; x += unit) {
      let count = 0
      for (let j = 0; j < unit; j++)
        for (let i = 0; i < unit; i++) {
          if (!data[4 * ((y + j) * width + x + i) + 3]) continue
          count++
          assert.ok(i > 0 && j > 0 && i < unit - 1 && j < unit - 1)
        }
      assert.ok(count > 610)
    }
})
test('协作包可重现，PNG 与动作标签能按对导回，单文件格式精确还原', async () => {
  const asset = iris()
  const zip = await spriteArchive(asset, 'Iris')
  assert.deepEqual(await spriteArchive(asset, 'Iris'), zip)
  const parts = unzipSync(zip)
  const raw = await decodePng(parts['Iris.png'])
  const raster = spritePixels(asset)
  assert.equal(Buffer.compare(raw.data, Buffer.from(raster.data)), 0)
  const copy = readSpriteAsset(JSON.parse(strFromU8(parts['Iris.sprite.json'])))
  assert.equal(JSON.stringify(copy), JSON.stringify(asset))
  const imported = await readArtwork(
    ['Iris.png', 'Iris.json'].map((name) => new File([parts[name]], name)),
  )
  assert.equal(imported.asset.pixels, asset.pixels)
  assert.deepEqual(Object.keys(imported.asset.clips), Object.keys(asset.clips))
  for (const [key, clip] of Object.entries(asset.clips)) {
    const next = imported.asset.clips[key]
    assert.deepEqual(
      next.frames.map((f) => f.value),
      clip.frames.map((f) => f.value),
    )
    for (const [i, f] of next.frames.entries())
      assert.ok(Math.abs(f.duration - clip.frames[i].duration) <= 0.00050001)
  }
})
