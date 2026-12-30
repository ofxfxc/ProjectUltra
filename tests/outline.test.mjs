import test from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Board, Combat, composeWaves, regularOutline } from '../src/engine/index.ts'
import { layers, drawArena } from '../src/player/index.ts'
const box = { left: 0, top: 0, bottom: 200, right: 200 }
const square = regularOutline(4)
const paper = [
  { x: 0, y: 0.3 },
  { x: 0.5, y: 0 },
  { x: 1, y: 0.3 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
]
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b)
const empty = new Set()
test('菱形斜边按真实半径限位。变形、旋转和指针转换共享本地坐标，轮廓是只读副本', () => {
  const points = structuredClone(square)
  const a = new Arena({
    box,
    duration: 3,
    outline: points,
    rotation: Math.PI / 4,
    radius: 5,
    start: { x: 0, y: 0 },
  })
  points[0].x = 42
  assert.equal(a.board.outline.length, 4)
  assert.throws(() => {
    a.board.outline[0].x = 123
  })
  assert.throws(() => {
    a.board.outline.reverse()
  })
  near(a.x, 50 + 5 / Math.SQRT2)
  near(a.y, a.x)
  assert.ok(a.board.contains(a, 5))
  assert.equal(a.board.contains({ x: 1, y: 3 }), false)
  assert.ok(!a.board.contains(a, 5.01))
  const input = a.board.screen({ x: 220, y: 220 })
  a.update(2, empty, input)
  near(a.x, 150 - 5 / Math.SQRT2)
  near(a.y, a.x)
  const actual = a.board.screen(a)
  near(actual.x, 100)
  near(actual.y, 100 + 50 * Math.SQRT2 - 5)
})

test('顶点极角合并后保持支撑距离，纵横缩放和中途换目标无跳跃', () => {
  const b = new Board(box, 4)
  const points = regularOutline(13, 0.34)
  b.morph(points, 1)
  b.reshape({ top: 14, left: 3, right: 177, bottom: 137, rotation: 2.25 }, 1)
  const support = (outline, x, y) => Math.max(...outline.map((p) => p.x * x + p.y * y))
  for (let t = 1; t <= 12; t++) {
    b.update(1 / 16)
    const { left, top, right, bottom } = b.current
    const shape = b.outline.map((p) => ({
      x: (p.x - left) / (right - left),
      y: (p.y - top) / (bottom - top),
    }))
    const q = t / 16,
      k = q * q * (3 - 2 * q)
    for (let i = 0; i < 32; i++) {
      const x = Math.cos(i * 1.8),
        y = Math.sin(i * 1.8)
      near(support(shape, x, y), k * support(points, x, y) + (1 - k) * (Math.max(x, 0) + Math.max(y, 0)))
      const point = { x: 370 * x, y: 370 * y }
      b.confine(point)
      assert.ok(b.contains(point, 4))
      const round = b.local(b.screen(point))
      near(round.x, point.x)
      near(round.y, point.y)
    }
  }
  const last = b.outline
  b.morph([...paper].reverse(), 0.25)
  assert.deepEqual(b.outline, last)
  b.update(0.25)
  assert.equal(b.morphing, false)
  assert.equal(b.outline.length, 5)
  b.morph(undefined, 0.3)
  b.update(0.3)
  assert.equal(b.outline, undefined)
  assert.ok(b.contains({ x: 7, y: 18 }, 4))
})

test('非法的轮廓、过度缩框、凹陷、自交、顶点重复或不能容纳灵魂时，保留之前的变形', () => {
  const b = new Board(box, 8)
  b.morph(square, 1)
  b.update(0.2)
  const midway = b.outline
  for (const path of [
    null,
    [],
    [paper[1]],
    paper.concat(paper[0]),
    paper.concat(paper),
    [
      { x: 0, y: 0 },
      { x: 0, y: 0.4 },
      { x: 0.1, y: 0.1 },
    ],
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0.2, y: 0.2 },
      { x: 0, y: 1 },
    ],
    [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: 1, y: 0 },
    ],
    [
      { x: 0, y: 0 },
      { x: NaN, y: 0 },
      { x: 1, y: 1 },
    ],
    regularOutline(64).concat(paper),
  ]) {
    assert.throws(() => b.morph(path, 1), RangeError)
  }
  assert.throws(() => regularOutline(1))
  assert.throws(() => regularOutline(5, Infinity))
  assert.throws(() => b.reshape({ right: 18, bottom: 18 }), RangeError)
  assert.throws(() => b.morph(undefined, Infinity), RangeError)
  assert.deepEqual(b.outline, midway)
  b.update(0.8)
  assert.equal(b.outline.length, 4)
})

test('轮廓事件可拦截、替换、打断和收回，只有完成的命令发通知，运动插件不能穿出画面', () => {
  const a = new Arena({ box, duration: 3, motion: () => ({ x: 0, y: 0 }) })
  const done = []
  a.scope.on('arena:morph', (e) => {
    if (e.data.seconds > 5) e.cancel()
    if (e.data.seconds === 1) {
      e.data.seconds = 0.2
      e.data.outline = square
    }
  })
  a.scope.on('arena:morphed', ({ data }) => {
    assert.ok(data.arena.board.contains(data.arena, 4))
    done.push(data.outline?.length)
  })
  a.morph(square, 9)
  assert.equal(a.board.morphing, false)
  a.morph(paper, 0.5)
  a.update(0.1, empty)
  a.morph(paper, 1)
  a.update(0.3, empty)
  assert.ok(a.board.contains(a, 4))
  assert.deepEqual(done, [4])
  a.morph(paper)
  a.morph(undefined, 0.25)
  a.update(0.3, empty)
  assert.deepEqual(done, [4, 5, undefined])
  assert.deepEqual(a.events.diagnostics.issues, [])
})

for (const pull of ['down', 'up', 'left', 'right'])
  test('重力与斜面保持接触并可跳离 ' + pull, () => {
    const a = new Arena({ box, duration: 4, outline: square, pull, mode: 'gravity', jumpWindow: 0.065 })
    const horizontal = pull === 'left' || pull === 'right'
    const h = horizontal ? 'down' : 'right'
    for (let i = 0; i < 40; i++) {
      a.update(1 / 120, new Set([h]))
      assert.ok(a.board.contains(a, 4))
      assert.ok(a.soul.gravity.grounded, 'tick ' + i)
    }
    const start = horizontal ? a.x : a.y
    a.update(0.08, new Set(['ok']))
    assert.equal(a.jumps, 1)
    assert.equal(a.soul.gravity.grounded, false)
    assert.ok(Math.abs((horizontal ? a.x : a.y) - start) > 7)
    a.update(1, empty)
    assert.ok(a.board.contains(a, 4))
  })

test('合击允许轮廓起点和方向不同，拒绝不同边界', () => {
  const data = [
    { name: 'a', acts: [], hp: 10 },
    { name: 'b', acts: [], hp: 10 },
  ]
  const b = new Combat([{ name: 'y', hp: 20, skills: [], attack: 4 }], data)
  const opts = (shape) => () => ({ box, duration: 1, outline: shape })
  const join = (other) =>
    composeWaves({ waves: [opts(paper), opts(other)], enemies: data }, b, [
      { source: 0, wave: 0 },
      { source: 1, wave: 1 },
    ])
  assert.ok(join([...paper.slice(2), ...paper.slice(0, 2)].reverse()))
  assert.throws(() => join(square), /边界/)
})
test('轮廓裁剪先于粒子、批绘、灵魂，接管边框不会改变碰撞', () => {
  const a = new Arena({ box, duration: 1, outline: paper })
  const path = []
  const c = new Proxy(
    {
      moveTo(x, y) {
        path.push({ x, y })
      },
      lineTo(x, y) {
        path.push({ x, y })
      },
      clip() {
        path.push('clip')
      },
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  layers.border.wrap(a.scope, () => path.push('border'))
  layers.field.wrap(a.scope, () => path.push('field'))
  drawArena(c, a)
  assert.deepEqual(path, ['border', ...a.board.outline, 'clip', 'field'])
})

test('多次连续变形、时变外框与移动在不同显示频率下得到相同的物理步轨迹', () => {
  const run = (hz) => {
    let frame = 0
    const path = []
    const a = new Arena({
      box,
      duration: 4,
      pattern(a) {
        if (frame % 96 === 0) {
          const sides = 3 + (frame / 96) * 12
          a.morph(regularOutline(sides, frame * 0.77), 0.68)
          a.reshape(
            { left: Math.cos(frame / 30) * 20, top: 34 * Math.cos(frame / 9), rotation: frame * 0.002 },
            0.7,
          )
        }
        if (frame === 67) a.morph(paper, 0.35)
        if (frame === 314) a.morph(square, 0.42)
        frame++
      },
      motion: (_, ctx) => ({
        x: 300 * Math.cos(frame / 41),
        y: ctx.from.y + 300 * Math.sin(frame / 28),
      }),
    })
    a.scope.on('arena:step', () => {
      assert.ok(a.board.contains(a, a.radius))
      path.push([a.x, a.y, a.board.outline?.length])
    })
    const keys = new Set(['up', 'left'])
    for (let i = 0; i < hz * 4; i++) a.update(1 / hz, keys)
    assert.equal(path.length, 480)
    return path
  }
  const trajectory = run(120)
  for (const hz of [30, 60, 144]) assert.deepEqual(run(hz), trajectory)
})
