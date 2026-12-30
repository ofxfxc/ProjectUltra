import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { openChrome, executablePath } from '../tools/chrome.mjs'

test(
  '密集弹幕合批保留圆弹像素、颜色与覆盖顺序。特殊画笔、预警或调试保持逐发绘制',
  { skip: !executablePath && '请设置 CHROME_PATH' },
  async () => {
    const { outputFiles } = await build({
      stdin: {
        contents: `
        import {Arena} from './src/engine/index.ts'
        import {rasterize} from './src/player/arena/raster.ts'
        import {drawArena} from './src/player/arena/view.ts'
        import {wrapProjectile,brushes} from './src/player/arena/brushes.ts'
        window.ultra={Arena,rasterize,drawArena,wrapProjectile,brushes}
      `,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
    })
    const browser = await openChrome()
    try {
      const page = await browser.newPage()
      await page.addScriptTag({ content: outputFiles[0].text })
      const result = await page.evaluate(() => {
        const { Arena, rasterize, drawArena } = window.ultra
        const canvas = document.createElement('canvas')
        canvas.width = 768
        canvas.height = 432
        const c = canvas.getContext('2d', { willReadFrequently: true })
        c.imageSmoothingEnabled = false
        const a = new Arena({ box: { left: 21, top: 12, right: 747, bottom: 418 }, duration: 3 })
        for (let i = 0; i < 600; i++) {
          a.emit({
            x: Math.floor(12 + a.random() * 744),
            y: Math.floor(2 + a.random() * 428),
            dx: 0,
            dy: 0,
            radius: 1 + (i % 16),
            kind: ['gold', 'ice', 'normal'][i % 3],
            rule: ['moving', 'still', 'heal', 'always', 'always'][i % 5],
          })
        }
        const can = rasterize(c, a, () => {})
        function copy(opts) {
          c.clearRect(0, 0, 768, 432)
          drawArena(c, a, opts)
          return new Uint32Array(c.getImageData(0, 0, 768, 432).data.buffer)
        }
        function difference() {
          const original = copy({ batch: false })
          const optimized = copy({ batch: true })
          let changed = 0
          for (let i = 0; i < optimized.length; i++) if (original[i] !== optimized[i]) changed++
          return changed
        }
        const circleDiff = difference()
        let brushCount = 0
        const stop = window.ultra.wrapProjectile(a.scope, 'seal', ({ c, bullet }) => {
          c.fillStyle = '#fd58ac'
          c.fillRect(bullet.x - 10, bullet.y - 10, 20, 20)
          brushCount++
        })
        const one = a.bullets[411]
        Object.assign(one, { kind: 'seal', x: 130, y: 76 })
        const mixed = rasterize(c, a, () => {}, undefined, window.ultra.brushes(a.events))
        const blended = difference()
        stop()
        one.kind = 'normal'
        const rect = a.emit({
          x: 42,
          y: 218,
          dx: 0,
          dy: 0,
          shape: { type: 'rect', width: 24, height: 6 },
          kind: 'gold',
        })
        const rectDiff = difference()
        rect.angle = 1.13
        const rotatedDiff = difference()
        const custom = () => rasterize(c, a, () => {}, ['gold'])
        const reject = custom()
        let painted = 0
        copy({
          drawBullet: () => {
            painted++
            return false
          },
        })
        let debug = 0
        copy({
          hitboxes: true,
          customKinds: [],
          drawBullet: () => {
            debug++
            return false
          },
        })
        rect.warning = 0.2
        const warning = rasterize(c, a, () => {})
        return {
          mixed,
          blended,
          brushCount,
          can,
          circleDiff,
          rectDiff,
          rotatedDiff,
          reject,
          painted,
          debug,
          warning,
        }
      })
      assert.equal(result.can, 600)
      assert.equal(result.mixed, 411)
      assert.equal(result.blended, 0)
      assert.equal(result.brushCount, 2)
      assert.equal(result.circleDiff, 0)
      assert.equal(result.rectDiff, 0)
      assert.ok(result.rotatedDiff <= 100, result.rotatedDiff + ' pixels at the rotated silhouette')
      assert.equal(result.reject, 0)
      assert.equal(result.warning, 600)
      assert.ok(result.painted > 500)
      assert.equal(result.debug, result.painted)
    } finally {
      await browser.close()
    }
  },
)
