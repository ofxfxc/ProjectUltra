/** @file 地图提示按真实字宽排版，动静态障碍可替换，手动锚点优先。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { placePrompt, layoutPrompt, drawPrompt } from '../src/kit/index.ts'
import { Game } from '../src/engine/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { bowlOfMoonlight } from '../src/maker/examples/moon.ts'

const hit = (a, b) => a.x + a.w > b.x && a.y + a.h > b.y && a.x < b.x + b.w && a.y < b.y + b.h
const body = ({ x, y }) => ({ x: x - 24, y: y - 54, w: 48, h: 61 })
const check = (a) => assert.ok(a.x >= 8 && a.y >= 8 && a.x + a.w <= 760 && a.y + a.h <= 424)
function ink() {
  const stack = []
  return {
    font: 'original',
    measureText(t) {
      return { width: Array.from(t).length * parseInt(this.font) * 0.75 }
    },
    save() {
      stack.push(this.font)
    },
    restore() {
      this.font = stack.pop()
    },
  }
}

test('地图四周、狭窄过道和双人组均不会把提示框移出屏幕或压住交互对象', () => {
  for (let x of [0, 25, 156, 384, 625, 744, 768])
    for (let y of [0, 60, 115, 214, 335, 396, 432])
      for (let w of [80, 132, 220]) {
        const n = { x, y },
          hero = { x: x + 16, y: y + 38 },
          friend = { x: x - 21, y: y + 68 }
        const box = placePrompt(n, {}, w, 32, [hero, friend])
        check(box)
        for (const p of [n, hero, friend]) assert.ok(!hit(box, body(p)), JSON.stringify({ p, box }))
      }
  assert.deepEqual(placePrompt({ x: 128, y: 211 }, { promptX: 16, promptY: -50 }, 100, 32, []), {
    x: 94,
    y: 145,
    w: 100,
    h: 32,
  })
  check(placePrompt({ x: 1200, y: -1 }, { promptX: 325 }, 9999, 9999, []))
})
test('实测字符宽度、附近物件和指定避让区都参与布局，画布状态独立', () => {
  const c = ink(),
    g = new Game(makeGame(bowlOfMoonlight()))
  const a = layoutPrompt(c, g, { name: '灯' })
  assert.equal(c.font, 'original')
  assert.equal(a.npc.id, 'prop-market')
  const b = layoutPrompt(c, g, { name: '点灯之前请仔细阅读这块牌子上的字'.repeat(5), maxWidth: 135 })
  assert.ok(a.w < b.w && b.w <= 135)
  assert.ok(b.text.endsWith('…'))
  const shift = layoutPrompt(c, g, { name: '灯', avoid: [a] })
  assert.ok(!hit(shift, a))
  let count = 0
  drawPrompt(c, g, {
    key: '',
    name: '看牌',
    draw(ctx, layout, game) {
      assert.equal(game, g)
      assert.equal(layout.text, '看牌')
      assert.equal(layout.keyWidth, 0)
      count++
      ctx.font = 'changed'
    },
  })
  assert.equal(count, 1)
  assert.equal(c.font, 'original')
  assert.equal(g.world.dialogue, undefined)
  g.world.interact('prop-market')
  assert.equal(layoutPrompt(c, g), undefined)
  g.dispose()
})

test('镜头投影同时影响提示和队友避让，目标在镜头后不显示交互框', () => {
  const g = new Game(makeGame(bowlOfMoonlight()))
  const c = ink(),
    target = g.world.focus.npc,
    original = layoutPrompt(c, g)
  const focused = layoutPrompt(c, g, {
    project: (p) => (p.id === target.id ? { x: 146, y: 260, scale: 1.8 } : { x: 481, y: 240 }),
  })
  assert.equal(focused.npc.id, target.id)
  assert.ok(focused.y + focused.h <= 160)
  assert.ok(Math.abs(focused.x + focused.w / 2 - 146) < 1)
  assert.equal(layoutPrompt(c, g, { project: () => undefined }), undefined)
  assert.deepEqual(layoutPrompt(c, g), original)
  g.dispose()
})
