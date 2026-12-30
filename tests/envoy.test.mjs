/** @file 一支长队从行走到对话不会从第四位开始缺图。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { walkerFrame, drawPortrait } from '../src/kit/walkers.ts'
import { partyPalette } from '../src/kit/party.ts'

function context() {
  const pixels = []
  return {
    pixels,
    save() {},
    restore() {},
    translate() {},
    scale() {},
    fillRect(x, y) {
      pixels.push([this.fillStyle, x, y])
    },
  }
}

test('访客的地图帧与肖像使用战斗配色，四向、眨眼、说话与倒地各有可用画面', () => {
  const original = globalThis.document
  try {
    globalThis.document = {
      createElement: () => {
        const c = context()
        return { getContext: () => c }
      },
    }
    for (let i = 3; i <= 9; i++) {
      const palette = partyPalette(i)
      const speak = (talk, mood) => {
        const c = context()
        drawPortrait(c, i, 0.2, talk, mood)
        assert.ok(c.pixels.some(([v]) => v === palette.m))
        return c.pixels
      }
      assert.notDeepEqual(speak(true), speak(false))
      assert.notDeepEqual(speak(true, 'angry'), speak(true, 'sad'))
      const frames = []
      for (const dir of ['left', 'right', 'up', 'down']) {
        const actor = { x: 0, y: 0, dir, walk: 0.03, running: true }
        const frame = walkerFrame(i, actor, 0.41)
        assert.ok(frame.getContext().pixels.length > 150)
        assert.ok(frame.getContext().pixels.some(([v]) => v === palette.b))
        frames.push(frame)
        const down = walkerFrame(i, actor, 0.41, true)
        assert.notEqual(frame, down)
      }
      assert.equal(new Set(frames).size, 3)
      assert.notDeepEqual(frames[2].getContext().pixels, frames[3].getContext().pixels)
    }
    const side = { x: 0, y: 0, dir: 'left', walk: -1 }
    assert.equal(walkerFrame(3, side, 1.9), walkerFrame(6, side, 1.9))
  } finally {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  }
})

test('显式指定的队员颜色优先，未覆盖的访客按可选配色表循环', async () => {
  const { memberInk } = await import('../src/player/battle/colors.ts')
  const { createTheme } = await import('../src/kit/index.ts')
  const theme = createTheme()
  assert.equal(memberInk(theme, 0), theme.colors[0])
  assert.notEqual(memberInk(theme, 3), memberInk(theme, 4))
  assert.equal(memberInk(theme, 3), memberInk(theme, 9))
  assert.equal(memberInk({ colors: ['red', 'blue'], extraColors: ['gold'] }, 1), 'blue')
  assert.equal(memberInk({ colors: ['red', 'blue'], extraColors: ['gold'] }, 2), 'gold')
  assert.equal(memberInk({ colors: ['#fff'] }, 2), undefined)
})
