/** @file 平面地图与投影画幅使用同一份角色局部表情。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import {
  actorIcons,
  paintActorMark,
  actorMarkBox,
  localMatrix,
  actorBounds,
  styles,
  layers,
} from '../src/player/index.ts'
import { collectCast, paintCastItem } from '../src/kit/cast.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'

function context() {
  const stack = [],
    log = []
  return {
    log,
    globalAlpha: 1,
    save() {
      stack.push(this.globalAlpha)
    },
    restore() {
      this.globalAlpha = stack.pop()
    },
    beginPath() {},
    rect() {},
    clip() {},
    transform(...v) {
      log.push(v)
    },
    fillRect(...v) {
      log.push([this.fillStyle, ...v])
    },
  }
}
test('局部动作只包住目标及其挂件，自定义标记可单独替换，与动画无关的角色仍可复用', () => {
  const g = new Game(makeGame(fresh()))
  const c = context(),
    before = g.world.save()
  const base = () => collectCast(c, g, 0, { walker: () => c.log.push('body') })
  const pose = { dx: 10, dy: -18, scaleX: -1 }
  const marks = [{ id: 'mail', y: -100, width: 20, height: 20, alpha: 0.5 }]
  const stop = styles.depth.patch(g.scope, (s, a) =>
    a.kind === 'walker' && a.index === 0 ? { ...s, pose, marks } : s,
  )
  const layer = layers.actorMark.wrap(g.scope, ({ box, c, mark, who }, next) => {
    c.log.push([who.index, mark.id, c.globalAlpha, box])
    next()
  })
  const a = base()
  assert.equal(a.filter((p) => p.effects).length, 1)
  const entry = a.find((p) => p.effects)
  const h = g.world.hero
  assert.equal(entry.foot, h.y)
  assert.equal(entry.y, h.y)
  paintCastItem(c, entry)
  assert.deepEqual(c.log, [
    localMatrix(pose, h.x, h.y),
    'body',
    [0, 'mail', 0.5, { x: h.x, y: h.y - 128, w: 20, h: 20 }],
  ])
  assert.deepEqual(g.world.save(), before)
  assert.equal(c.globalAlpha, 1)
  layer()
  stop()
  assert.ok(base().every((p) => !p.effects))
  g.dispose()
})
test('围绕指定轴心旋转与缩放，裁片容纳旋转后的四个角和偏移后的头顶气泡', () => {
  const box = { x: -40, y: -72, w: 80, h: 82 }
  assert.equal(actorBounds(box, {}), box)
  const m = { id: 'doubt', x: 20, y: -95, width: 32, height: 28 }
  for (const scaleX of [-1, 1.25])
    for (let i = 0; i < 16; i++) {
      const pose = {
        angle: (Math.PI * i) / 8,
        pivotX: 7,
        pivotY: -53,
        dx: 18,
        dy: -65,
        scaleX,
        scaleY: 0.9,
      }
      const r = actorBounds(box, { pose, marks: [m] })
      const inside = (u, v) => assert.ok(u >= r.x && v >= r.y && u <= r.x + r.w && v <= r.y + r.h)
      const [a, b, c, d, e, f] = localMatrix(pose)
      for (const [x, y] of [
        [-40, -72],
        [-40, 10],
        [40, -72],
        [40, 10],
      ])
        inside(x * a + y * c + e, x * b + y * d + f)
      const icon = actorMarkBox(m, pose.dx, pose.dy)
      inside(icon.x, icon.y)
      inside(icon.x + icon.w, icon.y + icon.h)
    }
})
test('表情不依赖字体，进出时不留残点，插件的无效变换被单独撤回', () => {
  for (const id of actorIcons) {
    const c = context(),
      box = { x: 40, y: 40, w: 36, h: 36 }
    for (const progress of [0, 1]) paintActorMark({ c, box, mark: { id, progress } })
    assert.deepEqual(c.log, [])
    for (const progress of [0.1, 0.27, 0.54, 0.85]) paintActorMark({ c, box, mark: { id, progress } })
    assert.ok(c.log.length > 48, id)
    for (const [, x, y, w, h] of c.log) assert.ok(x >= 40 && x + w <= 76 && y >= 40 && y + h <= 76, id)
  }
  const g = new Game(makeGame(fresh()))
  const base = { plane: 0, y: 83, alpha: 1 }
  styles.depth.patch(g.scope, (s) => ({ ...s, y: s.y + 12 }))
  for (const invalid of [
    { pose: { dy: NaN } },
    { marks: [{ id: 'test', width: -1 }] },
    { marks: [{ id: 'test', progress: 2 }] },
  ]) {
    styles.depth.patch(g.scope, (s) => ({ ...s, ...invalid }))
    assert.deepEqual(styles.depth.resolve(g.events, base, { kind: 'prop', game: g, time: 1 }), {
      ...base,
      y: 95,
    })
  }
  g.dispose()
})
