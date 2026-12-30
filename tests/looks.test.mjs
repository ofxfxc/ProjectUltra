/** @file 外观是实例上的画笔变换，不能改写战斗数值，也不能把组件的修改泄漏给另一个存档。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { EventScope, EventBus } from '../src/engine/index.ts'
import { styles, readBattleLook, lookFields, applyBattleLook, pluginKit } from '../src/player/index.ts'

function fixture() {
  const bus = new EventBus()
  const scope = new EventScope(bus, 'looks')
  const row = { target: { hp: 14, maxHp: 100, mercy: 70 }, selected: true }
  const source = Object.freeze({
    color: '#112233',
    badges: [{ id: 'tired', color: '#2244ee' }],
    meters: ['hp', 'mercy', 'focus'].map((id, i) =>
      Object.freeze({
        id,
        title: id,
        fraction: [0.14, 0.7, 0.9][i],
        text: ['14%', '70%', 'x9'][i],
        fill: '#112233',
        empty: '#000',
      }),
    ),
  })
  return { scope, bus, row, source }
}

test('外观只收已知字段、规范化颜色并独立复制，所有输入边界都可往返', () => {
  const { readBattleLook: read, lookFields: fields } = pluginKit()
  assert.equal(read, readBattleLook)
  assert.equal(fields, lookFields)
  assert.deepEqual(read({ target: {} }), {})
  for (const [part, group] of Object.entries(fields)) {
    for (const [key, field] of Object.entries(group)) {
      const item = (v) => ({ [part]: { [key]: v } })
      const positive =
        field.kind === 'color'
          ? ['#123DEF']
          : field.kind === 'range'
            ? [field.min, field.max]
            : field.values
      const negative =
        field.kind === 'color'
          ? ['#333', 'red', '#fffccc00', 'url(x)']
          : field.kind === 'range'
            ? [field.min - 1, field.max + 1, NaN, Infinity, field.min + 0.5]
            : ['all', 'NONE']
      for (const value of [field.initial, ...positive]) {
        const input = item(value)
        const copy = read(input)
        assert.deepEqual(read(copy), copy)
        assert.notEqual(input[part], copy[part])
        assert.deepEqual(copy, item(value === '#123DEF' ? '#123def' : value))
      }
      for (const value of [null, true, [], {}, ...negative])
        assert.throws(() => read(item(value)), { message: 'look.' + part + '.' + key })
    }
  }
  for (const invalid of [
    null,
    [],
    { gauge: null },
    { strike: { draw: () => {} } },
    JSON.parse('{"__proto__":{}}'),
    { bubble: { constructor: {} } },
  ])
    assert.throws(() => read(invalid))
})

test('修改读数保留其它状态和新增的自定义条，隐藏的数值也不能从条长读出来', () => {
  const { scope, bus, row, source } = fixture()
  const before = structuredClone(source)
  const resolve = () => styles.target.resolve(bus, source, row)
  const remove = applyBattleLook(scope, {
    target: { hp: '#ffeeaa', readout: 'hp', selected: '#ffe000', meterWidth: 90 },
  })
  const edit = resolve()
  assert.equal(edit.color, '#ffe000')
  assert.equal(edit.meterWidth, 90)
  assert.deepEqual(
    edit.meters.map((x) => x.text),
    ['14/100', '70%', 'x9'],
  )
  assert.equal(edit.meters[0].fill, '#ffeeaa')
  assert.equal(edit.meters[2], source.meters[2])
  assert.equal(edit.badges, source.badges)
  row.selected = false
  assert.equal(resolve().color, source.color)
  for (const [readout, text] of [
    ['percent', '14%'],
    ['bars', ''],
    ['conceal', '?'],
  ]) {
    const undo = applyBattleLook(scope, { target: { readout } })
    const meters = resolve().meters
    assert.equal(meters[0].text, text)
    assert.equal(meters[2], source.meters[2])
    if (readout === 'conceal')
      assert.deepEqual(
        meters.slice(0, 2).map((m) => m.fraction),
        [0, 0],
      )
    undo()
  }
  remove()
  assert.deepEqual(source, before)
  assert.equal(resolve(), source)
  assert.deepEqual(bus.diagnostics.issues, [])
})

test('按原始轨道编号和自身角色撤回样式，分页后仍能按条件生效', () => {
  const { scope, bus } = fixture()
  const own = {}
  const other = {}
  const base = { reverse: true, goal: 0.2 }
  const row = (battle, index) => styles.strike.resolve(bus, base, { battle, index, row: 0 })
  const look = {
    strike: { direction: 'odd', goalPercent: 34, perfect: '#221144' },
    bubble: { size: 26, align: 'center' },
  }
  const release = applyBattleLook(scope, look, {
    when: (c) => c.battle === own && (c.part !== 'bubble' || c.line.source === 3),
  })
  look.strike.goalPercent = 12
  assert.equal(row(own, 3).reverse, false)
  assert.equal(row(own, 4).reverse, true)
  assert.equal(row(own, 3).goal, 0.34)
  assert.equal(row(other, 3), base)
  assert.equal(styles.bubble.resolve(bus, {}, { battle: own, line: { source: 0 } }).size, undefined)
  assert.equal(styles.bubble.resolve(bus, {}, { battle: own, line: { source: 3 } }).size, 26)
  release()
  release()
  assert.equal(row(own, 3), base)
  assert.equal(styles.bubble.resolve(bus, {}, { battle: own, line: { source: 3 } }).size, undefined)
  assert.deepEqual(bus.diagnostics.issues, [])
})

test('同步条件和所有权隔离错误，坏配置不留下半套规则，插件卸载恢复原状', () => {
  const { scope, bus } = fixture()
  const read = () => styles.gauge.resolve(bus, { width: 24 }, {})
  assert.throws(() => applyBattleLook(scope, { gauge: { width: 32 }, bubble: { width: 1 } }))
  assert.equal(read().width, 24)
  const layer = scope.fork()
  const install = pluginKit().applyBattleLook
  install(scope, { gauge: { width: 21 } }, { priority: 1 })
  install(layer, { gauge: { width: 29 } }, { priority: 2 })
  install(layer, { gauge: { width: 17 } }, { priority: 0 })
  assert.equal(read().width, 29)
  assert.equal(styles.gauge.resolve(new EventBus(), {}, {}).width, undefined)
  layer.dispose()
  assert.equal(read().width, 21)
  for (const when of [
    () => {
      throw Error('sample')
    },
    () => Promise.reject(Error('async')),
    () => 1,
  ]) {
    const stop = install(scope, { gauge: { width: 19 } }, { when, priority: 3 })
    assert.equal(read().width, 21)
    stop()
  }
  assert.equal(bus.diagnostics.issues.length, 3)
  scope.dispose()
  assert.equal(read().width, 24)
})
test('外观栈先合并再排版。多个来源可以单独揭开内容，离场恢复遮盖和独立的颜色层', () => {
  const { scope, bus, source, row } = fixture()
  const host = scope.fork()
  const { BattleLookStack } = pluginKit()
  const stack = new BattleLookStack(host, -5)
  const first = scope.fork(),
    second = scope.fork()
  const sample = (selected = true) => styles.target.resolve(bus, source, { ...row, selected })
  const gauge = () => styles.gauge.resolve(bus, {}, {})
  const baseline = scope.size
  stack.add(host, {
    target: { hp: '#ff5511', columns: 'names', readout: 'conceal' },
    gauge: { flow: 'up' },
  })
  stack.add(
    second,
    { target: { columns: 'native', readout: 'hp' }, gauge: { flow: 'left' } },
    { priority: 20, when: (view) => view.part === 'gauge' || view.selected },
  )
  const data = { target: { hp: '#c0ffee', columns: 'vitals' }, gauge: { flow: 'right', ticks: 2 } }
  stack.add(first, data, { priority: 10 })
  data.gauge.ticks = 6
  assert.equal(stack.size, 3)
  assert.equal(sample().meters[0].text, '14/100')
  assert.equal(sample().meters[0].fill, '#c0ffee')
  assert.equal(sample().meters[1].id, 'mercy')
  assert.equal(sample(false).meters[0].text, '?')
  assert.deepEqual(gauge(), { flow: 'left', ticks: 2 })
  const outsider = fixture()
  assert.throws(() => stack.add(outsider.scope, {}), /look.owner/)
  assert.throws(() => stack.add(first, { gauge: { ticks: 4000 } }), /ticks/)
  const bad = stack.add(
    first,
    { gauge: { ticks: 7 } },
    {
      priority: 40,
      when() {
        throw Error('invalid condition')
      },
    },
  )
  assert.equal(sample().meters[0].text, '14/100')
  assert.equal(bus.diagnostics.issues.length, 0)
  assert.equal(gauge().ticks, 2)
  assert.equal(bus.diagnostics.issues.length, 1)
  bad()
  second.dispose()
  assert.equal(sample().meters[0].text, '?')
  assert.deepEqual(gauge(), { flow: 'right', ticks: 2 })
  first.dispose()
  assert.equal(stack.size, 1)
  assert.deepEqual(
    sample().meters.map((m) => m.id),
    ['focus'],
  )
  assert.equal(gauge().flow, 'up')
  stack.dispose()
  assert.equal(stack.size, 0)
  assert.equal(sample(), source)
  assert.deepEqual(gauge(), {})
  assert.equal(scope.size, baseline - 2)
  scope.dispose()
  outsider.scope.dispose()
})
