/** @file 不依赖 DOM 的判定条契约。使用真正的指令提交、共享时间轴、事件和绘图管线。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { paintStrike, layers, styles } from '../src/player/index.ts'
import { timing } from '../src/player/battle/timing.ts'
import { project } from '../src/example/project.ts'

function run(pattern, count = 3) {
  const game = new Game(project)
  const b = game.encounter('post')
  b.scope.on('timing:chart', (e) => {
    e.data.pattern = pattern
  })
  for (let i = 0; i < 3; i++) assert.ok(b.submit({ kind: i < count ? 'attack' : 'defend', target: 0 }))
  assert.equal(b.stage, 'timing')
  const views = [],
    words = [],
    marks = [],
    stack = []
  const c = {
    globalAlpha: 0.68,
    save() {
      stack.push(this.globalAlpha)
    },
    restore() {
      this.globalAlpha = stack.pop()
    },
    clip() {},
    beginPath() {},
    rect() {},
    measureText(w) {
      return { width: w.length * 10 }
    },
    fillText(...args) {
      words.push(args[0])
    },
    fillRect(...args) {
      marks.push([this.fillStyle, ...args])
    },
  }
  layers.strike.wrap(b.scope, (v, next) => {
    views.push(v)
    next()
  })
  function draw(theme) {
    views.length = words.length = marks.length = 0
    timing(c, b, ['cyan', 'magenta', 'green'], theme)
    assert.equal(c.globalAlpha, 0.68)
    assert.deepEqual(stack, [])
    return views.slice()
  }
  const tick = (dt, press = false) => b.step(dt, new Set(), new Set(press ? ['ok'] : []))
  return { game, b, views, words, marks, draw, tick }
}

test('正反轨道共用击中时间，提前确认不消耗，重绘不改变判定。样式作用域结束后恢复默认', () => {
  const { game, b, draw, marks, words, tick } = run({
    lead: 1,
    early: 0.4,
    perfect: 0.05,
    spacing: [0, 0.3],
  })
  const child = b.scope.fork()
  const early = []
  b.scope.on('timing:early', (e) => early.push(e.target))
  styles.strike.patch(child, (s, { lane }) => ({
    ...s,
    x: (s.x ?? 0) + 5,
    name: '行' + lane.actor,
    reverse: lane.actor === 1,
    color: 'red',
    perfect: '#abc',
  }))
  const spec = { x: 115, width: 620, y: 330, goal: 0.15 }
  const [left, right, third] = draw(spec)
  assert.deepEqual(
    [left, right, third].map((v) => [v.active, v.ready, v.bounds.x, v.bounds.y]),
    [
      [true, false, 120, 330],
      [true, false, 120, 361],
      [false, false, 120, 392],
    ],
  )
  assert.deepEqual([left.targetX, right.targetX, left.entryX, right.entryX], [213, 647, 738, 122])
  tick(0.25, true)
  assert.deepEqual(early, ['loy'])
  assert.equal(b.timing.next.actor, 0)
  const [a, z] = draw(spec)
  assert.ok(a.cursorX > left.targetX && z.cursorX < right.targetX)
  assert.equal(a.cursorX + z.cursorX, 860)
  assert.deepEqual(early, ['loy'])
  tick(0.75)
  for (let i = 0; i < 4; i++) {
    const [a, z, c] = draw(spec)
    for (const v of [a, z]) {
      assert.ok(v.ready)
      assert.equal(v.cursorX, v.targetX)
      assert.equal(v.perfectWidth, 26)
      assert.ok(marks.some((m) => m[0] === '#abc' && m[1] === v.targetX - v.perfectWidth && m[3] === 52))
    }
    assert.equal(c.ready, false)
    assert.deepEqual(words, ['行0', '行1', '行2'])
    assert.equal(b.timing.time, 1)
  }
  tick(0, true)
  assert.deepEqual(
    draw(spec).map((v) => v.lane.quality),
    [1, 1, undefined],
  )
  assert.ok(words.includes('100%'))
  child.dispose()
  const original = draw()
  assert.equal(original[1].targetX, 195)
  assert.equal(original[1].entryX, 747)
  assert.equal(original[2].ready, true)
  assert.deepEqual(game.diagnostics.issues, [])
  game.dispose()
})

test('单行可替换名字、字号、提示和画笔。坏的位置参数保留上一层结果并记录来源', () => {
  const { game, b, draw, words } = run({ lead: 1 }, 1)
  styles.strike.patch(b.scope, (s) => ({ ...s, width: 320, name: '绘师', hint: 'J', size: 15 }))
  styles.strike.patch(b.scope, (s) => ({ ...s, width: NaN }))
  const replace = layers.strike.wrap(b.scope, (v) => paintStrike({ ...v, name: '甲' }))
  const [v] = draw()
  assert.equal(v.bounds.w, 320)
  assert.deepEqual(words, ['甲', 'J'])
  assert.ok(game.diagnostics.issues.some((i) => i.site === 'style.strike'))
  replace()
  draw()
  assert.deepEqual(words, ['绘师', 'J'])
  game.dispose()
})
