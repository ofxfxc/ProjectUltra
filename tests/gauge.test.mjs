import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'
import {
  layers,
  styles,
  paintTension,
  tensionLayout,
  tensionLevel,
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
    save() {
      stack.push(this.globalAlpha)
    },
    restore() {
      this.globalAlpha = stack.pop()
    },
    fillRect(x, y, w, h) {
      fills.push({ x, y, w, h, color: this.fillStyle, alpha: this.globalAlpha })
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
