/** @file 月池画笔的可重现性、相机外灯光、图集轮换，以及绘制成本的边界。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { openChrome } from '../tools/chrome.mjs'
import { gardenTiles, gardenId, gardenKind, gardenSolids } from '../src/kit/index.ts'

test('碰撞不绑定材质。Tiled 翻转位不改变名称，无效的格子不可伪装成已知图案', () => {
  assert.equal(gardenTiles.length, 16)
  for (const tile of gardenTiles) {
    const id = gardenId(tile),
      block = gardenId(tile, true)
    assert.equal(gardenKind(id), tile)
    assert.equal(gardenKind(block + 0xf0000000), tile)
    assert.equal(gardenSolids.includes(id), false)
    assert.equal(gardenSolids.includes(block), true)
  }
  for (const id of [0, -1, 1.25, Infinity, NaN, 0x100000001, 0x111, 0x100, 0x200])
    assert.equal(gardenKind(id), undefined)
  assert.throws(() => gardenId('missing'), RangeError)
})

test('离线按像素比较负坐标相机和全图裁切。图集轮转后静态帧不变，水岸与灯光会随时间变化', async () => {
  const { outputFiles } = await build({
    bundle: true,
    platform: 'browser',
    format: 'iife',
    globalName: 'Garden',
    write: false,
    stdin: {
      contents: "export {drawGarden,drawGardenTile,gardenTiles} from './src/kit/index.ts'",
      resolveDir: process.cwd(),
    },
  })
  const browser = await openChrome()
  try {
    const p = await browser.newPage()
    await p.context().setOffline(true)
    await p.addScriptTag({ content: outputFiles[0].text })
    const data = await p.evaluate(() => {
      const { drawGarden, drawGardenTile, gardenTiles } = globalThis.Garden
      const paint = (w, h) => {
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const c = canvas.getContext('2d', { willReadFrequently: true })
        c.fillStyle = '#ff00ff'
        c.imageSmoothingEnabled = false
        return c
      }
      // 对照有遮挡裁剪与全量绘制，所有格子仍参与收边和大于一格的余晖。
      const screen = paint(336, 216)
      const masked = paint(336, 216)
      const field = (i, j) =>
        i === 6 && j === 2
          ? 'light'
          : i === 7 && j === 4
            ? 'star'
            : i === 4
              ? 'hedge'
              : j < 3
                ? 'bloom'
                : j < 6
                  ? 'grass'
                  : i < 7
                    ? 'pool'
                    : 'deep'
      const covered = (i, j) => i === 0 || i === 1 || i === 7 || j === 2 || j === 8
      let tested = 0
      let equal = true
      const sources = new Set()
      const original = screen.drawImage.bind(screen)
      screen.drawImage = (image, ...args) => {
        if (args.length === 8) sources.add(image)
        original(image, ...args)
      }
      for (let f = 0; f < 8; f++) {
        drawGarden(screen, field, f / 5)
        drawGarden(masked, field, f / 5, undefined, (id, i, j) => {
          if (id !== field(i, j)) throw new Error('wrong tile')
          tested++
          return !covered(i, j)
        })
        for (let i = 0; i < 14; i++)
          for (let j = 0; j < 9; j++)
            if (covered(i, j)) for (const c of [screen, masked]) c.clearRect(i * 24, j * 24, 24, 24)
        if (screen.canvas.toDataURL() !== masked.canvas.toDataURL()) equal = false
      }
      const tiles = paint(384, 24)
      gardenTiles.forEach((id, i) => drawGardenTile(tiles, id, 24 * i, 0))
      const before = tiles.canvas.toDataURL()
      const opaque = tiles.getImageData(0, 0, 384, 24).data.every((v, i) => i % 4 !== 3 || v === 255)
      const sample = paint(24, 24)
      for (const id of ['grass', 'hedge', 'deep', 'pool'])
        for (let i = 0; i < 1024; i++)
          drawGardenTile(sample, id, 0, 0, { edges: i & 15, variant: (i >> 4) & 7, time: (i >> 7) / 5 })
      gardenTiles.forEach((id, i) => drawGardenTile(tiles, id, 24 * i, 0))
      const after = tiles.canvas.toDataURL()
      const full = paint(576, 312),
        sub = paint(195, 127)
      let calls = 0
      function read(col, row) {
        calls++
        if (col === -4 && row === -2) return 'light'
        if (col === 5 && row === 1) return 'star'
        if (row >= 0 && row < 4) return 'pool'
        return gardenTiles[(Math.abs(col) * 7 + Math.abs(row) * 5) % gardenTiles.length]
      }
      drawGarden(full, read, 1.7, { x: -240, y: -144 })
      calls = 0
      drawGarden(sub, read, 1.7, { x: -68, y: -59 })
      const count = calls
      const a = full.getImageData(172, 85, 195, 127).data,
        b = sub.getImageData(0, 0, 195, 127).data
      let mismatches = 0,
        delta = 0
      for (let i = 0; i < a.length; i++)
        if (a[i] !== b[i]) {
          mismatches++
          delta = Math.max(delta, Math.abs(a[i] - b[i]))
        }
      drawGarden(sub, read, 2.5, { x: -68, y: -59 })
      const d = sub.getImageData(0, 0, 195, 127).data
      return {
        pages: sources.size,
        largest: Math.max(...[...sources].map((c) => c.width * c.height)),
        equal,
        tested,
        same: before === after,
        opaque,
        count,
        mismatches,
        delta,
        style: sub.fillStyle,
        blend: sub.globalCompositeOperation,
        changed: b.filter((v, i) => v !== d[i]).length,
      }
    })
    assert.equal(data.tested, 8 * 14 * 9)
    assert.ok(data.equal)
    assert.ok(data.pages > 1 && data.largest <= 192 * 192)
    assert.ok(data.opaque && data.same)
    assert.equal(data.style, '#ff00ff')
    assert.equal(data.blend, 'source-over')
    assert.ok(data.count < 280)
    assert.ok(data.changed > 150)
    assert.equal(data.mismatches, 0, JSON.stringify(data))
  } finally {
    await browser.close()
  }
})
