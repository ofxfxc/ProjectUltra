/** @file 子菜单渲染按真实条目测量。自定义外观不改预算、指令顺序和命中位置。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, I18n, cursorPoint } from '../src/engine/index.ts'
import {
  drawBattle,
  layers,
  styles,
  playerMessages,
  pluginKit,
  paintHelper,
  paintEntry,
  paintDescription,
} from '../src/player/index.ts'

function sample() {
  const acts = [
    { id: 'lend', name: 'Mend Wednesday', cost: 16, mercy: 50, helpers: 'all' },
    { id: 'invite', name: 'Invite', cost: 48, mercy: 10, helpers: [1] },
    { id: 'stop', name: 'Stop', when: () => false, lockedHint: 'Lights on', mercy: 30 },
    {
      id: 'pause',
      name: 'Pause',
      mercy: 0,
      hint: 'A long time ago, we came here to see the last film. '.repeat(6),
    },
  ]
  const heroes = ['Sky', 'Rain'].map((name) => ({ name, attack: 10, hp: 24, skills: [] }))
  const b = new Encounter(
    { enemies: [{ name: 'Light', hp: 60, acts, id: 'lamp' }], tp: 20, waves: [() => ({})] },
    heroes,
    [],
    undefined,
    new I18n('en', playerMessages),
  )
  b.choose(1)
  b.choose(0)
  const printed = [],
    rows = [],
    notes = [],
    faces = []
  const c = new Proxy(
    {
      globalAlpha: 1,
      font: '12px',
      measureText(t) {
        return { width: parseInt(this.font) * t.length * 0.55 }
      },
      fillText(value, x, y) {
        printed.push({ value, x, y, color: this.fillStyle })
      },
    },
    { get: (t, k) => t[k] ?? (() => {}) },
  )
  const skin = { colors: ['#f00', '#0ff'], background() {}, drawParty() {}, drawEnemy() {} }
  layers.entry.wrap(b.scope, (v, next) => {
    rows.push(v)
    next()
  })
  layers.helper.wrap(b.scope, (v, next) => {
    faces.push(v)
    next()
  })
  layers.description.wrap(b.scope, (v, next) => {
    notes.push(v)
    next()
  })
  return { b, rows, notes, printed, faces, draw: () => drawBattle(c, b, 1.1, skin) }
}

test('合作头像、TP 数字与提示分别测量，长名会补全，费用不足时显示实际差额', () => {
  const { b, rows, notes, printed, faces, draw } = sample()
  const initial = b.buttons
  draw()
  assert.deepEqual(
    rows.map((r) => r.owner),
    Array(4).fill('lamp'),
  )
  assert.deepEqual(
    faces.map((v) => v.index),
    [1, 1],
  )
  for (const { rect, button, price } of faces) {
    const marker = cursorPoint(button)
    assert.ok(rect.x > marker.x + 8)
    assert.ok(rect.x + rect.w < button.x + button.w - price.width)
    assert.equal(b.pick(rect.x, rect.y), button.index)
  }
  assert.ok(printed.some((t) => t.value === '16 TP' && t.x < 460))
  assert.ok(notes.at(-1).hint.includes('Mend Wednesday'))
  assert.ok(!notes.at(-1).hint.includes('16 TP'))
  assert.ok(notes.at(-1).hint.includes('Rain'))
  assert.ok(!notes.at(-1).lines.some((line) => line.endsWith('·')))
  b.focus(1)
  draw()
  assert.equal(notes.at(-1).warning, true)
  assert.match(notes.at(-1).hint, /28 more TP/u)
  b.focus(2)
  draw()
  assert.equal(notes.at(-1).hint, 'Lights on')
  assert.equal(b.combat.tp, 20)
  assert.equal(b.combat.plans.length, 0)
  assert.equal(b.buttons[0].x, initial[0].x)
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

test('每项条件独立，变更不重复采样。页码可固定，切换光标恢复阅读计时', () => {
  const { b, rows, notes, faces, draw } = sample()
  let calls = 0
  const remove = styles.list.patch(b.scope, (s, v) => {
    calls++
    return v.owner === 'lamp' ? { ...s, prices: 'hint', helpers: 'hidden', hintSeconds: 1 } : s
  })
  draw()
  assert.equal(calls, 4)
  assert.equal(faces.length, 0)
  assert.ok(rows.every((r) => !r.price))
  assert.ok(notes[0].hint.includes('16 TP'))
  b.focus(3)
  draw()
  assert.ok(notes.at(-1).pages > 1)
  b.elapsed = 1.1
  draw()
  assert.equal(notes.at(-1).page, 1)
  b.focus(2)
  draw()
  b.focus(3)
  draw()
  assert.equal(notes.at(-1).page, 0)
  styles.list.patch(b.scope, (s) => ({ ...s, hintPage: 88 }))
  draw()
  assert.equal(notes.at(-1).page, notes.at(-1).pages - 1)
  remove()
  draw()
  assert.equal(faces.length, 2)
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

test('不支持的样式和绘制失败不影响其余入口，插件有基础画笔', () => {
  const { b, notes, draw } = sample()
  const kit = pluginKit()
  assert.equal(kit.paintEntry, paintEntry)
  assert.equal(kit.paintHelper, paintHelper)
  assert.equal(kit.paintDescription, paintDescription)
  styles.list.patch(b.scope, () => ({ hintSeconds: 0 }))
  layers.description.wrap(b.scope, () => {
    throw Error('fixture')
  })
  draw()
  assert.equal(notes.length, 1)
  assert.ok(b.events.diagnostics.issues.length >= 2)
  b.dispose()
})
