import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'
import {
  layers,
  styles,
  paintTension,
  tensionLayout,
  tensionLevel,
  tensionPoint,
  tensionRange,
  pluginKit,
} from '../src/player/index.ts'

function trial(partial = {}) {
  const b = new Encounter({ tp: 46, enemies: [{ hp: 100, name: 'r', acts: [] }], waves: [() => ({})] }, [
    { hp: 32, attack: 12, name: 's', skills: [] },
  ])
  const fills = [],
    text = [],
    stack = []
  const c = {
    globalAlpha: 1,
    matrix: [1, 0, 0, 1, 0, 0],
    transform(...m) {
      this.matrix = m
    },
    save() {
      stack.push([this.globalAlpha, this.matrix])
    },
    restore() {
      ;[this.globalAlpha, this.matrix] = stack.pop()
    },
    fillRect(x, y, w, h) {
      const [a, b, u, d, e, f] = this.matrix
      const dx = w * a + h * u,
        dy = w * b + h * d
      fills.push({
        x: x * a + y * u + e + Math.min(0, dx),
        y: x * b + y * d + f + Math.min(0, dy),
        w: Math.abs(dx),
        h: Math.abs(dy),
        color: this.fillStyle,
        alpha: this.globalAlpha,
      })
    },
    measureText(str) {
      return { width: [...str].length * 8 }
    },
    fillText(value, x, y) {
      text.push({ value, x, y })
    },
  }
  const v = {
    c,
    battle: b,
    time: 0.8,
    amount: 46,
    front: 46,
    trail: 46,
    pulse: 0,
    opening: 1,
    style: {},
    readout: { total: 46, available: 46, cost: 0, darkness: false },
    ...partial,
  }
  return {
    b,
    v,
    c,
    fills,
    text,
    stack,
    draw() {
      paintTension(v)
      assert.equal(stack.length, 0)
      assert.equal(c.globalAlpha, 1)
    },
  }
}
test('插件读取的 TP 布局与原生一致。左右两端放得下侧标，极端尺寸不侵入操作区', () => {
  const kit = pluginKit()
  assert.equal(kit.tensionLayout, tensionLayout)
  assert.equal(kit.tensionLevel, tensionLevel)
  for (const x of [-32, 0, 35, 36, 38, 340, 678, 737, 794])
    for (const y of [-500, 30, 159, 500])
      for (const labelSide of ['auto', 'left', 'right', 'hidden'])
        for (const width of [12, 26, 144])
          for (const height of [32, 198, 267])
            for (const size of [10, 24, 32]) {
              const style = { x, y, labelSide, width, height, size }
              const layout = tensionLayout(style)
              const { track, fill, label } = layout
              assert.ok(
                track.x >= 0 && track.x + track.w <= 768 && track.y >= 0 && track.y + track.h <= 271,
              )
              assert.equal(tensionLevel(layout, 0), fill.y + fill.h)
              assert.equal(tensionLevel(layout, 200), fill.y)
              assert.equal(tensionLevel(layout, NaN), fill.y + fill.h)
              if (labelSide === 'hidden') assert.ok(!label)
              else {
                assert.ok(label.x >= 0 && label.x + label.w <= 768)
                assert.ok(label.y >= 0 && label.y + label.h <= 267)
                assert.ok(label.x + label.w < track.x || label.x > track.x + track.w)
              }
              const start = tensionLayout(style, 0)
              for (const r of [start.track, start.label].filter(Boolean))
                assert.ok(r.x + r.w <= 0 || r.x >= 768)
            }
})

test('点阵左、右、整百与垂直 MAX 不越出读数盒，关闭侧标不绘制额外像素', () => {
  for (const n of [0, 8, 18, 93, 100])
    for (const style of [
      {},
      { size: 32, x: 721 },
      { size: 10, y: -12, height: 32, lineHeight: 36 },
      { digits: 'numeric', x: 0, y: 200 },
      { flow: 'right', size: 10, x: 330, y: 270 },
      { flow: 'left', size: 32, x: 765, height: 540, y: 0, digits: 'numeric' },
      { flow: 'right', size: 25, x: 0, width: 13 },
      { flow: 'down', size: 27, x: 31 },
      { meterOnly: true },
    ]) {
      const { v, b, draw, fills } = trial({ style, amount: n })
      const { label } = tensionLayout(v.style)
      layers.gaugeFill.wrap(b.scope, () => {})
      draw()
      assert.equal(fills.length > 0, !!label)
      for (const { x, y, w, h } of fills) {
        assert.ok([x, y, w, h].every(Number.isInteger))
        assert.ok(x >= label.x && x + w <= label.x + label.w)
        assert.ok(y >= label.y && y + h <= label.y + label.h)
      }
      assert.deepEqual(b.events.diagnostics.issues, [])
      b.dispose()
    }
})
test('已预留的费用与本轮收入各用独立边轨。动作尾迹不能盖住边轨，战报不重复显示预算', () => {
  for (const [total, available, ink] of [
    [56, 32, '#bc76ff'],
    [56, 72, '#55faca'],
  ]) {
    const { v, b, fills, draw } = trial({
      amount: available,
      front: 48,
      trail: 56,
      readout: { total, available, cost: 24, darkness: false },
    })
    layers.gaugeLabel.wrap(b.scope, () => {})
    draw()
    const l = tensionLayout(v.style)
    const a = tensionLevel(l, available),
      t = tensionLevel(l, total)
    assert.deepEqual(fills.at(-1), {
      x: l.fill.x + l.fill.w - 3,
      y: Math.min(a, t),
      w: 3,
      h: Math.abs(a - t),
      color: ink,
      alpha: 1,
    })
    b.stage = 'log'
    fills.length = 0
    draw()
    assert.ok(fills.every((f) => f.color !== ink))
    b.dispose()
  }
})
test('费用不足时只有缺的部分用红色。深暗满槽和自定义字体各自保留作者设定', () => {
  const { b, draw, v, fills, text } = trial({
    amount: 7,
    front: 7,
    trail: 7,
    style: { digits: 'printed', title: '力', ticks: 4 },
    readout: { total: 7, available: 7, cost: 16, darkness: true },
  })
  draw()
  const missing = fills.find((f) => f.color === '#fc294b' && f.alpha < 1)
  const l = tensionLayout(v.style)
  assert.equal(missing.y, tensionLevel(l, 16))
  assert.equal(missing.h, tensionLevel(l, 7) - tensionLevel(l, 16))
  assert.deepEqual([...new Set(text.map((t) => t.value))], ['力', '7', '%'])
  let color
  layers.gaugeFill.wrap(b.scope, (s) => {
    color = s.color
  })
  v.amount = 100
  v.style.darkFull = '#abcbef'
  draw()
  assert.equal(color, '#abcbef')
  assert.ok(text.some((t) => t.value === 'M'))
  b.dispose()
})
test('坏插件排版回退到上一层并带诊断，卸载时保留原游戏读数', () => {
  const { b, v } = trial()
  const layer = b.scope.fork()
  styles.gauge.patch(layer, (s) => ({ ...s, width: 36 }))
  styles.gauge.patch(layer, (s) => ({ ...s, ticks: 0.5 }))
  const resolve = () => styles.gauge.resolve(b.events, { width: 20 }, v)
  assert.deepEqual(resolve(), { width: 36 })
  assert.equal(b.events.diagnostics.issues.at(-1).site, 'style.gauge')
  layer.dispose()
  assert.deepEqual(resolve(), { width: 20 })
  assert.equal(b.combat.tp, 46)
  b.dispose()
})
test('四向 TP 在插件中可按百分数查询高度或宽度，实际前景和消费缺口严格跟随同一组坐标', () => {
  const kit = pluginKit()
  assert.equal(kit.tensionRange, tensionRange)
  assert.equal(kit.tensionPoint, tensionPoint)
  for (const flow of ['up', 'down', 'left', 'right']) {
    for (const amount of [0, 1, 17, 39, 72, 99]) {
      const { v, b, c, fills, draw } = trial({
        style: { flow, width: 19, height: 199, x: 124, y: 33, fill: '#fedabc' },
        readout: { total: 10, available: amount, cost: 79, darkness: false },
        amount,
        front: amount,
        trail: amount,
      })
      const l = tensionLayout(v.style)
      draw()
      const box = ({ x, y, w, h }) => ({ x, y, w, h })
      const range = tensionRange(l, 0, amount)
      assert.deepEqual(box(fills.find((r) => r.color === '#fedabc')), range)
      assert.deepEqual(range, tensionRange(l, amount, 0))
      if (amount < 79)
        assert.deepEqual(
          box(fills.find((r) => r.color === '#fc294b' && r.alpha < 1)),
          tensionRange(l, amount, 79),
        )
      const mid = tensionPoint(l, amount)
      assert.equal(mid[['left', 'right'].includes(flow) ? 'x' : 'y'], tensionLevel(l, amount))
      assert.deepEqual(c.matrix, [1, 0, 0, 1, 0, 0])
      assert.deepEqual(b.events.diagnostics.issues, [])
      b.dispose()
    }
  }
})
test('横槽在任意入场侧读数不挤占战斗区外的空间，读数和前沿与槽体同向移动', () => {
  for (const flow of ['left', 'right'])
    for (const labelSide of ['auto', 'left', 'right', 'hidden'])
      for (const height of [21, 190, 500, 999])
        for (const width of [14, 21, 135])
          for (const x of [-30, 38, 110, 320, 640, 999]) {
            const opt = { flow, width, height, labelSide, x, y: x, size: 32 }
            const l = tensionLayout(opt)
            assert.deepEqual(tensionRange(l, -1, 150), l.fill)
            assert.ok(tensionLevel(l, 90) > tensionLevel(l, 0) === (flow === 'right'))
            const start = tensionLayout(opt, 0)
            for (const box of [start.track, start.label].filter(Boolean))
              assert.ok(box.x + box.w <= 0 || box.x >= 768)
            for (const r of [l.track, l.label].filter(Boolean))
              assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 768 && r.y + r.h <= 271)
            if (l.label)
              assert.ok(l.label.x + l.label.w < l.track.x || l.label.x > l.track.x + l.track.w)
            const part = tensionLayout(opt, 0.41)
            const distance = part.track.x - l.track.x
            if (part.label) assert.equal(part.label.x - l.label.x, distance)
            assert.equal(tensionPoint(part, 60).x - tensionPoint(l, 60).x, distance)
          }
})

test('TP 读数底色只覆盖标签预留区，隐藏、横置和翻转均保持透明度栈', () => {
  for (const flow of ['up', 'down', 'left', 'right']) {
    for (const labelSide of ['left', 'right', 'hidden']) {
      const style = { flow, labelSide, labelBack: '#134567', labelOpacity: 81, x: 210 }
      const { b, draw, fills } = trial({ style })
      draw()
      const box = tensionLayout(style).label
      const panel = fills.filter((f) => f.color === style.labelBack)
      assert.deepEqual(panel, box ? [{ ...box, color: style.labelBack, alpha: 0.81 }] : [])
      b.dispose()
    }
  }
  const { b, draw, fills } = trial({ style: { labelBack: '#134567' } })
  draw()
  assert.equal(
    fills.some((r) => r.color === '#134567'),
    false,
  )
  b.dispose()
})
