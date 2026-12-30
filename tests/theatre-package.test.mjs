/** @file 舞台美术可以整本复用，也能只拿其中一张画。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { theatreArchive, weatherArchive, rooftopArchive } from '../tools/maker/theatre.mjs'
import { holidayArt } from '../src/maker/examples/holiday-art.ts'
import { depthArt } from '../src/maker/examples/depth-art.ts'
import { theatreArt } from '../src/maker/examples/duet-art.ts'
import { readArtBook } from '../src/author/index.ts'
import { readArtwork } from '../src/maker/art/files.ts'

for (const [name, archive, create, count] of [
  ['Theatre', theatreArchive, theatreArt, 5],
  ['Rooftop', rooftopArchive, holidayArt, 22],
  ['Weather', weatherArchive, depthArt, 13],
])
  test(name + ' 画册完整往返，PNG 和标签、独立角色包分别还原同一对象', async () => {
    const contents = unzipSync(await archive())
    assert.equal(Object.keys(contents).length, count * 4 + 3)
    assert.ok(contents.LICENSE.byteLength > 256)
    const manifest = name + '.art.json'
    const { book } = await readArtwork([new File([contents[manifest]], manifest)])
    assert.equal(book.sources.length, count)
    assert.deepEqual(book, readArtBook(create('zh-CN')))
    for (const row of book.sources) {
      const file = (suffix) => {
        const name = 'Sprite.' + suffix
        return new File([contents[row.id + '/' + name]], name)
      }
      const restored = await readArtwork([file('sprite.json')])
      assert.deepEqual(restored.asset, row.asset)
      const pair = await readArtwork([file('png'), file('json')])
      assert.equal(pair.asset.pixels, row.asset.pixels)
      for (const [key, clip] of Object.entries(row.asset.clips))
        assert.deepEqual(
          pair.asset.clips[key].frames.map((f) => f.value),
          clip.frames.map((f) => f.value),
        )
    }
  })
