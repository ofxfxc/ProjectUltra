import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { openChrome, executablePath } from '../tools/chrome.mjs'
import { Animator, spriteGrid } from '../src/engine/index.ts'
import { importAseprite } from '../src/author/index.ts'
import { loadSprite } from '../src/player/index.ts'

function exportData() {
  const frames = [100, 50, 150].map((duration, i) => ({
    frame: { x: 4 * i, y: 0, w: 4, h: 6 },
    duration,
    trimmed: true,
    rotated: false,
    sourceSize: { w: 12, h: 12 },
    spriteSourceSize: { x: 3 + i, y: 6, w: 4, h: 6 },
  }))
  return {
    frames,
    meta: {
      size: { w: 12, h: 6 },
      image: 'ignored.png',
      frameTags: [
        { name: 'walk', from: 0, to: 2, direction: 'pingpong' },
        { name: 'hit', from: 0, to: 2, direction: 'reverse', repeat: '1' },
        { name: 'rest', from: 0, to: 2, direction: 'pingpong_reverse' },
      ],
    },
  }
}

test('Aseprite 导入支持两种 JSON 顺序、反向往返、有限播放和绝对时间采样', () => {
  const raw = exportData()
  const clips = importAseprite(raw, { 1: 'step' })
  const hash = { ...raw, frames: { b: raw.frames[0], a: raw.frames[1], c: raw.frames[2] } }
  assert.deepEqual(importAseprite(hash, { 1: 'step' }), clips)
  assert.equal(importAseprite({ frames: hash.frames }).default.frames.length, 3)
  const a = new Animator(clips, 'walk')
  const before = a.save()
  assert.deepEqual(
    [-0.1, 0.099, 0.1, 0.15, 0.3, 0.35, 35.15].map((t) => a.sample('walk', t).x),
    [0, 0, 4, 8, 4, 0, 8],
  )
  assert.deepEqual(
    [0, 0.15, 0.2, 2].map((t) => a.sample('hit', t).x),
    [8, 4, 0, 0],
  )
  assert.deepEqual(
    [0, 0.15, 0.2, 0.3, 0.35].map((t) => a.sample('rest', t).x),
    [8, 4, 0, 4, 8],
  )
  assert.deepEqual(a.save(), before)
  assert.deepEqual(
    a.update(0.36).map((e) => [e.cue, e.frame]),
    [
      ['step', 1],
      ['step', 1],
    ],
  )
  assert.throws(() => a.sample('none', 1), RangeError)
  assert.throws(() => a.sample('hit', NaN), RangeError)
  for (const key of ['walk', 'hit', 'rest']) {
    const clock = new Animator(clips, key)
    for (let i = 0; i < 800; i++) {
      assert.deepEqual(clock.sample(key, i / 120), clock.value)
      clock.update(1 / 120)
    }
  }
})

test('网格图集保留动作顺序、帧间距、边距，拒绝不可能的尺寸', () => {
  const g = { w: 21, h: 30, columns: 4, margin: 2, spacing: 1 }
  const walk = spriteGrid(g, [0, 6, 0], 10)
  assert.deepEqual(walk.frames[1], { duration: 0.1, value: { x: 46, y: 33, w: 21, h: 30 } })
  assert.throws(() => spriteGrid(g, [-1]), RangeError)
  assert.throws(() => spriteGrid({ ...g, columns: 0 }, [1]), RangeError)
  assert.throws(() => spriteGrid(g, [], 0), RangeError)
})

test('图集错误定位到具体帧或标签，不请求外部图像', async () => {
  for (const [change, expected] of [
    [
      (f) => {
        f.frames[1].frame.x = 16
      },
      /frames\[1\]/,
    ],
    [
      (f) => {
        f.frames[2].duration = 0
      },
      /duration/,
    ],
    [
      (f) => {
        f.frames[0].rotated = true
      },
      /旋转/,
    ],
    [
      (f) => {
        f.frames[0].spriteSourceSize.y = 9
      },
      /spriteSourceSize/,
    ],
    [
      (f) => {
        f.meta.frameTags[0].to = 4
      },
      /frameTags/,
    ],
    [
      (f) => {
        f.meta.frameTags[0].repeat = '-4'
      },
      /repeat/,
    ],
    [
      (f) => {
        f.meta.frameTags[1].name = 'walk'
      },
      /重复/,
    ],
  ]) {
    const f = exportData()
    change(f)
    assert.throws(() => importAseprite(f), expected)
  }
  await assert.rejects(loadSprite('https://invalid.example/atlas.png'), /内嵌/)
})

test(
  '浏览器按完整原帧定位脚底。透明裁切、镜像、受击换帧和缩放后的像素逐个对齐',
  {
    skip: !executablePath && '请设置 CHROME_PATH',
  },
  async () => {
    const { outputFiles } = await build({
      stdin: {
        contents:
          "import {drawSprite,loadSprite} from './src/player/sheet.ts';window.ultra={drawSprite,loadSprite}",
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
    })
    const browser = await openChrome()
    try {
      const page = await browser.newPage()
      await page.addScriptTag({ content: outputFiles[0].text })
      const poses = importAseprite(exportData()).walk.frames
      const result = await page.evaluate(async (frames) => {
        const { drawSprite, loadSprite } = window.ultra
        const source = document.createElement('canvas')
        source.width = 12
        source.height = 6
        const p = source.getContext('2d')
        p.fillStyle = '#ff275a'
        p.fillRect(0, 0, 12, 6)
        const texture = await loadSprite(source.toDataURL('image/png'))
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 64
        const c = canvas.getContext('2d', { willReadFrequently: true })
        const errors = []
        for (const { value: f } of frames)
          for (const flipX of [false, true])
            for (const scale of [1, 2, 3]) {
              c.clearRect(0, 0, 64, 64)
              drawSprite(c, texture, f, 32, 40, { scale, flipX })
              const pixels = c.getImageData(0, 0, 64, 64).data
              const left = 32 + (flipX ? 6 - f.trim.x - f.w : f.trim.x - 6) * scale
              for (let x = 0; x < 64; x++)
                for (let y = 0; y < 64; y++) {
                  const inside = x >= left && x < left + f.w * scale && y < 40 && y >= 40 - f.h * scale
                  if (pixels[4 * (x + y * 64) + 3] !== (inside ? 255 : 0))
                    errors.push([x, y, scale, flipX])
                }
              if (!c.imageSmoothingEnabled || !c.getTransform().isIdentity) errors.push('state')
            }
        return errors.slice(0, 5)
      }, poses)
      assert.deepEqual(result, [])
    } finally {
      await browser.close()
    }
  },
)
