/** @file 用屏幕两端的同一句台词检查排版、分页和指针拾取。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { castAreas, createTheme } from '../src/kit/index.ts'
import { DialogueBox, styles } from '../src/player/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { bowlOfMoonlight } from '../src/maker/examples/moon.ts'

const c = { measureText: () => ({ width: 12 }), save() {}, restore() {} }
const none = new Set()
const skip = new Set(['ok'])

test('同一张夜市地图。南岸留在上方，北岸移到下方，翻页后点选和旧位置互斥', () => {
  const d = bowlOfMoonlight()
  const g = new Game(makeGame(d))
  const w = g.world
  const kit = createTheme()
  const box = new DialogueBox()
  function layout() {
    const line = w.dialogue
    assert.ok(line)
    box.layout(c, line, kit.portrait, kit.dialogue, g)
    return box.geometry
  }
  assert.ok(w.interact('prop-market'))
  assert.equal(layout().bounds.y, 21)
  assert.equal(castAreas(w).length, 3)
  for (let i = 0; i < 6 && w.dialogue; i++) w.step(1 / 60, none, skip)
  assert.ok(!w.dialogue)
  assert.ok(w.travel('pier', { x: 384, y: 142 }, 'up'))
  assert.ok(w.interact('guide'))
  const plan = layout()
  assert.equal(plan.bounds.y, 233)
  for (const area of castAreas(w)) assert.ok(area.y + area.h <= plan.bounds.y)
  assert.equal(plan.buttons.length, 2)
  const btn = plan.buttons[1]
  const x = btn.x + 8,
    y = btn.y + 8
  assert.equal(box.pickTarget(x, y), undefined)
  for (let i = 0; i < 12 && !box.complete; i++) box.advance(0, skip, none)
  assert.ok(box.complete)
  assert.equal(box.pickTarget(x, y).index, 1)
  assert.equal(box.pickTarget(x, y - 212), undefined)
  assert.equal(box.pickTarget(plan.face.x + 8, y), undefined)
  // 相同台词在作者强制指定上边距后保留可点击状态。
  styles.dialogue.patch(w.scene, (s) => ({ ...s, bounds: { y: 21 } }))
  assert.equal(layout().bounds.y, 21)
  assert.equal(box.pickTarget(x, y), undefined)
  assert.equal(box.pickTarget(x, y - 212).index, 1)
  g.dispose()
})

test('投影函数可排除镜头外的对象。透明触发区不遮挡，独立排版不依赖世界', () => {
  const hero = { x: 101, y: 202 },
    actor = { x: 33, y: 44 }
  const w = {
    hero,
    followers: [actor],
    interlocutor: 'door',
    npcs: [{ id: 'door', zone: true, x: 1, y: 2 }],
  }
  assert.equal(castAreas(w).length, 2)
  const projected = castAreas(w, (p) =>
    p === actor ? undefined : { x: 2 * p.x, y: p.y - 42, w: 40, h: 42 },
  )
  assert.deepEqual(projected, [{ x: 202, y: 160, w: 40, h: 42 }])
  const kit = createTheme()
  assert.equal(kit.dialogue({ text: 'Hello' }), undefined)
  assert.deepEqual(createTheme({ dialogue: { avoid: [] } }).dialogue, { avoid: [] })
})

test('同伴在下面、谈话对象在中央，优先让出说话者和队长的脸，头像超宽时也碰不到正文', async () => {
  const { returnPost } = await import('../src/maker/examples/post.ts')
  const g = new Game(makeGame(returnPost()))
  const w = g.world
  w.travel('pier', { x: 384, y: 259 }, 'up')
  assert.ok(w.interact('guide'))
  const kit = createTheme(),
    box = new DialogueBox(),
    d = w.dialogue
  const style = kit.dialogue(d, g)
  const plan = () => {
    box.layout(c, d, kit.portrait, style, g)
    return box.geometry
  }
  const layout = plan()
  assert.ok(layout.bounds.y >= 241)
  for (const head of style.focus) assert.ok(head.y + head.h <= layout.bounds.y)
  assert.ok(layout.portraitClip.x + layout.portraitClip.w < layout.left)
  assert.ok(layout.buttons.every((b) => b.x > layout.portraitClip.x + layout.portraitClip.w))
  style.bounds = { y: 15 }
  style.portraitOverflow = 'face'
  assert.deepEqual(plan().portraitClip, plan().face)
  assert.equal(plan().bounds.y, 15)
  style.portraitOverflow = 'visible'
  assert.equal(plan().portraitClip, undefined)
  g.dispose()
})
