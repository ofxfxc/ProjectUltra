/** @file 舞台美术可以整本复用，也能只拿其中一张画。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { theatreArchive, weatherArchive, rooftopArchive } from '../tools/maker/theatre.mjs'
import { sewingArchive } from '../tools/maker/sewing.mjs'
import { stitch } from '../src/maker/examples/stitch/index.ts'
import { stationArchive } from '../tools/maker/station.mjs'
import { further } from '../src/maker/examples/rail/index.ts'
import { marketArchive } from '../tools/maker/market.mjs'
import { marketArt } from '../src/maker/examples/market-art.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readChartFile } from '../src/chart/index.ts'
import { Palette } from '../src/maker/editor/chart/palette.ts'
import { inspectTake } from '../src/maker/recording.ts'
import { holidayArt } from '../src/maker/examples/holiday-art.ts'
import { depthArt } from '../src/maker/examples/depth-art.ts'
import { theatreArt } from '../src/maker/examples/duet-art.ts'
import { readArtBook } from '../src/author/index.ts'
import { readArtwork } from '../src/maker/art/files.ts'

for (const [name, archive, create, count, extra = 0] of [
  ['Needlework', sewingArchive, (tag) => stitch(tag).art, 26, 20],
  ['Duskwing', stationArchive, (tag) => further(tag).art, 27, 16],
  ['NightMarket', marketArchive, marketArt, 23, 22],
  ['Theatre', theatreArchive, theatreArt, 5],
  ['Rooftop', rooftopArchive, holidayArt, 22],
  ['Weather', weatherArchive, depthArt, 13],
])
  test(name + ' 画册完整往返，PNG 和标签、独立角色包分别还原同一对象', async () => {
    const contents = unzipSync(await archive())
    assert.equal(Object.keys(contents).length, count * 4 + 3 + extra)
    assert.ok(contents.LICENSE.byteLength > 256)
    if (extra) verifyRoutes(contents, extra / 2)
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

function verifyRoutes(contents, count) {
  const files = Object.keys(contents).filter((file) => file.endsWith('.chart.json'))
  assert.equal(files.length, count)
  const d = fresh('en')
  const json = (file) => JSON.parse(new TextDecoder().decode(contents[file]))
  for (const file of files) {
    const src = readChartFile(json(file))
    const palette = new Palette(d)
    const chart = palette.receive(src)
    assert.ok(chart.cues.every((c) => !c.send))
    d.waves[0] = { ...src.backing, chart }
    palette.commit(d, chart)
    const route = json(file.replace('.chart.', '.route.'))
    const result = inspectTake(d, 0, route)
    assert.equal(result.status, 'clear', file + ' ' + result)
    assert.equal(result.tape.wave, 0)
    assert.equal(result.tape.project, d.id)
    assert.ok(result.tape.frames > 170)
    assert.equal(result.tape.result.hits, 0)
  }
  assert.equal(d.art.sources.length, 1)
}
