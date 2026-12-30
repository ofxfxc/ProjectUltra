/** @file 舞台美术可以整本复用，也能只拿其中一张画。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { theatreArchive } from '../tools/maker/theatre.mjs'
import { theatreArt } from '../src/maker/examples/duet-art.ts'
import { readArtBook } from '../src/author/index.ts'
import { readArtwork } from '../src/maker/art/files.ts'

test('画册完整往返，PNG 和标签、独立角色包分别还原同一对象', async () => {
  const contents = unzipSync(await theatreArchive())
  assert.equal(Object.keys(contents).length, 23)
  assert.ok(contents.LICENSE.byteLength > 256)
  const { book } = await readArtwork([new File([contents['Theatre.art.json']], 'Theatre.art.json')])
  assert.deepEqual(book, readArtBook(theatreArt('zh-CN')))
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
