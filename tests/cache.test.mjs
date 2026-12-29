import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { openChrome, executablePath } from '../tools/chrome.mjs'
import { SpriteCache } from '../src/player/index.ts'

test('画布按访问顺序回收，未命中才绘制；绘制异常时不缓存半帧', () => {
  const original = globalThis.document
  let allocations = 0,
    draws = 0,
    clears = 0
  globalThis.document = {
    createElement() {
      const canvas = { id: ++allocations }
      return Object.assign(canvas, {
        getContext: () => ({
          canvas,
          save() {},
          beginPath() {},
          restore() {},
          clearRect() {
            clears++
          },
        }),
      })
    },
  }
  try {
    assert.throws(() => new SpriteCache(0, 1, 1))
    const cache = new SpriteCache(8, 16, 2)
    const order = []
    const paint = (key, fail = false) =>
      cache.draw(
        {
          drawImage(image, x, y) {
            order.push([image.id, x, y])
          },
        },
        key,
        2,
        4,
        () => {
          draws++
          if (fail) throw Error('test')
        },
      )
    paint('a')
    paint('b')
    paint('a')
    paint('c')
    paint('a')
    assert.equal(draws, 3)
    assert.equal(allocations, 2)
    assert.equal(clears, 1)
    assert.equal(cache.size, 2)
    assert.deepEqual(order, [
      [1, 2, 4],
      [2, 2, 4],
      [1, 2, 4],
      [2, 2, 4],
      [1, 2, 4],
    ])
    assert.throws(() => paint('d', true))
    assert.equal(cache.size, 1)
    paint('d')
    assert.equal(draws, 5)
    cache.clear()
    assert.equal(cache.size, 0)
  } finally {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  }
})

test(
  '队员姿势、首领装甲和表情的缓存帧与直接绘制逐像素一致',
  { skip: !executablePath && '请设置 CHROME_PATH' },
  async () => {
    const { outputFiles } = await build({
      stdin: {
        contents: `
 import {SpriteCache} from './src/player/cache.ts'
 import {drawParty} from './src/example/party.ts'
 import {drawMaestro} from './src/example/maestro.ts'
 import {drawWarden} from './src/example/warden.ts'
 import {drawEnemy} from './src/example/moth.ts'
 window.art={drawParty,drawWarden,drawMaestro,drawEnemy,SpriteCache}`,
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
        const { SpriteCache, ...art } = window.art
        const image = document.createElement('canvas')
        image.width = 320
        image.height = 250
        const c = image.getContext('2d', { willReadFrequently: true })
        c.imageSmoothingEnabled = false
        const cached = SpriteCache.prototype.draw
        function direct(target, _key, x, y, paint) {
          target.save()
          target.translate(x, y)
          paint(target)
          target.restore()
        }
        const poses = ['idle', 'walk', 'guard', 'cast', 'attack', 'item', 'act', 'victory', 'ko', 'hit']
        let checks = 0
        function compare(name, ...args) {
          const [raw, frame] = [direct, cached].map((draw) => {
            c.clearRect(0, 0, image.width, image.height)
            SpriteCache.prototype.draw = draw
            art[name](c, ...args)
            return new Uint32Array(c.getImageData(0, 0, image.width, image.height).data.buffer)
          })
          for (let i = 0; i < raw.length; i++)
            if (raw[i] !== frame[i])
              throw Error(
                [name, ...args, 'position', i % image.width, Math.floor(i / image.width)].join(' '),
              )
          checks++
        }
        for (let i = 0; i < 22; i++) {
          const t = i * 0.117
          compare('drawWarden', 160, 122, t, i % 2 ? 0 : 80, i % 4 === 0)
          compare(
            'drawMaestro',
            160,
            122,
            t,
            i % 5 === 0 ? 100 : 34,
            i % 4 === 0,
            i % 2 === 0,
            i % 3 === 0,
          )
          compare('drawEnemy', 0, 160, 122, t, i % 2 ? 80 : 0, i % 4 === 0, i % 3 === 0)
          for (let n = 0; n < 3; n++) compare('drawParty', n, 160, 126, t, poses[i % poses.length])
        }
        return checks
      })
      assert.equal(result, 132)
    } finally {
      await browser.close()
    }
  },
)
