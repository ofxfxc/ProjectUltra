import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, cursorPoint } from '../src/engine/index.ts'
import {
  menuHit,
  layers,
  styles,
  drawBattle,
  playerMessages,
  enemyPlacement,
  layoutBubble,
} from '../src/player/index.ts'
import { I18n } from '../src/engine/index.ts'
const enemies = ['east', 'west', 'north'].map((id) => ({
  id,
  hp: 100,
  name: '通往车站的临时线路 · 代行巴士第一百三十一号',
  acts: [],
}))
const hero = {
  name: '旅客',
  attack: 5,
  hp: 10,
  skills: [{ name: '点灯', cost: 17, effect: { heal: 3 } }],
}
const skin = { colors: ['#fff'], drawParty() {}, drawEnemy() {}, background() {} }
function fresh(locale) {
  const b = new Encounter(
    { enemies, waves: [() => ({})], tp: 50 },
    [hero],
    [],
    undefined,
    new I18n(locale, playerMessages),
  )
  const printed = [],
    rows = [],
    columns = [],
    aim = []
  const c = new Proxy(
    {
      globalAlpha: 1,
      font: '12px',
      measureText(t) {
        return { width: [...t].length * parseInt(this.font) }
      },
      fillText(value, x, y) {
        printed.push({ value, x, y })
      },
    },
    { get: (t, k) => t[k] ?? (() => {}) },
  )
  const draw = () => drawBattle(c, b, 1, skin)
  layers.target.wrap(b.scope, (view, next) => {
    rows.push(view)
    next()
  })
  layers.stat.wrap(b.scope, (view, next) => {
    columns.push(view)
    next()
  })
  layers.aim.wrap(b.scope, (v) => {
    aim.push(v.index)
  })
  return { b, rows, columns, printed, draw, aim }
}
test('选敌只显示一份表，字体按实测收缩，7/100 不会显示成 8%，疲惫与可饶恕并存', () => {
  for (const [locale, heading] of [
    ['zh-CN', '饶恕'],
    ['en', 'MERCY'],
    ['ja', 'みのがす'],
  ]) {
    const { b, rows, columns, printed, draw, aim } = fresh(locale)
    Object.assign(b.combat.enemies[1], { hp: 7, tired: true, mercy: 100 })
    b.choose(0)
    b.focus(1)
    draw()
    assert.deepEqual(aim, [1])
    assert.deepEqual(
      rows.map((v) => v.selected),
      [false, true, false],
    )
    assert.deepEqual(
      rows[1].style.badges.map((b) => b.id),
      ['ready', 'tired'],
    )
    assert.equal(columns[2].meter.text, '7%')
    assert.equal(columns[3].meter.text, '100%')
    assert.deepEqual(
      columns.filter((c) => c.heading).map((c) => c.meter.title),
      ['HP', heading],
    )
    assert.equal(printed.filter((t) => t.value.includes('通往')).length, 3)
    assert.ok(printed.some((t) => t.value.endsWith('…')))
    for (const { rect, button } of columns) {
      const p = cursorPoint(button)
      assert.equal(b.pick(p.x, p.y), button.index)
      assert.equal(b.pick(rect.x + rect.w - 1, rect.y + rect.h - 1), button.index)
      assert.equal(b.pick(rect.x, 340), undefined)
    }
    assert.equal(b.events.diagnostics.issues.length, 0)
  }
})
test('撤销改名、换列和移动行时，目标编号、命中与伤害逻辑保持一致。坏标记有诊断并回退', () => {
  const { b, rows, columns, draw } = fresh('en')
  const temp = b.scope.fork()
  b.choose(4)
  b.menuEffects.patch((old) => ({ ...old, boxes: [, { x: 17, y: 172, w: 418, h: 40 }] }), temp)
  styles.target.patch(temp, (s, { target }) =>
    target.id !== 'west'
      ? s
      : {
          ...s,
          name: '?',
          meters: [{ ...s.meters[0], id: 'heat', text: '??', title: 'HEAT', fraction: 0.7 }],
        },
  )
  styles.target.patch(temp, (s, { target }) =>
    target.id === 'west' ? { ...s, badges: [{ glyph: [undefined] }] } : s,
  )
  draw()
  assert.equal(rows[1].style.name, '?')
  assert.equal(columns.length, 5)
  assert.equal(columns[2].meter.id, 'heat')
  assert.equal(b.pick(columns[2].rect.x, 187), 1)
  assert.equal(b.events.diagnostics.issues[0].site, 'style.target')
  assert.equal(b.combat.enemies[1].hp, 100)
  temp.dispose()
  draw()
  assert.equal(rows[4].button.y, 373)
  assert.equal(rows[4].style.meters.length, 2)
  assert.equal(b.pick(60, 187), undefined)
})
test('选队友使用同一接口，退出重进没有遗留饶恕栏。原标识在退场过滤后不变化', () => {
  const { b, columns, draw } = fresh('en')
  b.choose(2)
  b.choose(0)
  draw()
  assert.deepEqual(
    columns.map((c) => [c.target.side, c.meter.text]),
    [['party', '10/10']],
  )
  b.back()
  b.back()
  Object.assign(b.combat.enemies[0], { spared: true })
  b.choose(0)
  draw()
  assert.equal(columns[1].target.id, 'west')
  assert.equal(columns[1].target.index, 1)
  assert.equal(columns[1].button.index, 0)
  assert.equal(columns[1].heading, true)
})

test('自定义大编队的两列目标与第二页共享每行属性区和触控区', () => {
  const b = new Encounter({ enemies: [...enemies, ...enemies, ...enemies], waves: [() => ({})] }, [hero])
  b.choose(0)
  for (const index of [0, 3, 5, 6, 8]) {
    b.focus(index)
    const hit = b.buttons.find((s) => s.index === index)
    assert.equal(hit.table, true)
    assert.ok(hit.y + hit.h < 429)
    assert.equal(b.pick(hit.x + hit.w - 1, hit.y + hit.h - 1), index)
    assert.equal(hit.w, index > 5 ? 724 : 368)
  }
})

test('阵型作用域让立绘、选取箭头和气泡共享站位及留白。非法缩放被拒绝', () => {
  const { b, draw } = fresh('en')
  const temp = b.scope.fork()
  const initial = enemyPlacement(b, 0)
  styles.formation.patch(temp, (point, { index }) =>
    index ? point : { ...point, x: 603, y: 72, scale: 0.6, clearance: 98 },
  )
  styles.formation.patch(temp, (point) => ({ ...point, scale: 0 }))
  const art = [],
    aim = []
  layers.enemy.wrap(temp, ({ index, x, y, scale }, next) => {
    art.push([index, x, y, scale])
    next()
  })
  layers.aim.wrap(
    temp,
    ({ index, x, y }, next) => {
      aim.push([index, x, y])
      next()
    },
    10,
  )
  b.choose(0)
  draw()
  assert.deepEqual(art[0], [0, 603, 72, 0.6])
  assert.deepEqual(aim[0], [0, 603, 72])
  assert.equal(b.events.diagnostics.issues[0].site, 'style.formation')
  const at = enemyPlacement(b, 0)
  const c = { font: '16px', save() {}, restore() {}, measureText: () => ({ width: 8 }) }
  const layout = layoutBubble(c, { full: '', glyphs: [], shown: 0, page: 0 }, at, 1, 3)
  assert.equal(layout.tip.x, at.x - at.clearance)
  temp.dispose()
  assert.deepEqual(enemyPlacement(b, 0), initial)
})

test('触摸多页选敌时末行优先于原说明栏，返回和翻页只占表头，移位后控制跟随目标表', () => {
  const b = new Encounter({ enemies: [...enemies, ...enemies, ...enemies], waves: [() => ({})] }, [hero])
  b.choose(0)
  assert.equal(menuHit(b, { x: 520, y: 412 }), 5)
  assert.equal(menuHit(b, { x: 665, y: 411 }), 5)
  assert.equal(menuHit(b, { x: 32, y: 339 }), 'back')
  assert.equal(menuHit(b, { x: 101, y: 339 }), 'previous')
  assert.equal(menuHit(b, { x: 142, y: 339 }), 'next')
  b.turnPage(1)
  assert.equal(menuHit(b, { x: 665, y: 411 }), 8)
  assert.equal(menuHit(b, { x: 142, y: 339 }), 'next')
  b.menuEffects.patch(() => ({ boxes: [, , , , , , { x: 104, y: 172, w: 530 }] }))
  assert.equal(menuHit(b, { x: 112, y: 162 }), 'back')
  assert.equal(menuHit(b, { x: 32, y: 339 }), undefined)
})

test('疲惫加可饶恕使用双色提示。状态过多时保留重要标记和剩余计数，单格画笔可以替换', () => {
  const { b, rows, columns, draw, printed } = fresh('zh-CN')
  b.choose(0)
  Object.assign(b.combat.enemies[0], { tired: true, mercy: 100 })
  for (let i = 0; i < 8; i++)
    b.combat.affect('enemy', 0, { id: 'coat-' + i, name: '冗长状态名称', turns: i + 1 })
  const seen = []
  const child = b.scope.fork()
  layers.badge.wrap(child, (v, next) => {
    seen.push(v)
    if (v.badge.id !== 'ready') next()
  })
  draw()
  assert.equal(rows[0].style.accent, '#62bdff')
  assert.deepEqual(
    seen.slice(0, 2).map((v) => v.badge.id),
    ['ready', 'tired'],
  )
  const last = seen.at(-1)
  assert.equal(last.badge.id, 'overflow')
  assert.equal(last.hidden.length, 10 - (seen.length - 1))
  assert.ok(printed.some((w) => w.value === '+' + last.hidden.length))
  for (const { rect } of seen) assert.ok(rect.x + rect.w < columns[0].rect.x)
  const amount = seen.length
  child.dispose()
  const custom = []
  layers.badge.wrap(b.scope, (v) => custom.push(v))
  styles.target.patch(b.scope, (s) => ({
    ...s,
    accent: false,
    badges: [{ id: 'cost', color: '#fff', width: 32 }],
  }))
  draw()
  assert.equal(seen.length, amount)
  assert.equal(custom[0].style.accent, false)
  assert.deepEqual(
    custom.map((v) => v.rect.w),
    [32, 32, 32],
  )
  assert.deepEqual(b.events.diagnostics.issues, [])
})

test('多个目标的跳字避让右侧血条，可按阵营自绘，重复渲染不改变生命或播放顺序', () => {
  const { b, printed, draw } = fresh('zh-CN')
  const trace = []
  const child = b.scope.fork()
  layers.number.wrap(child, (v, next) => {
    trace.push(v)
    if (v.side === 'party') return
    next()
  })
  layers.impact.wrap(child, (_, next) => {
    trace.push('impact')
    next()
  })
  b.combat.party[0].hp = 5
  draw()
  trace.length = 0
  b.combat.party[0].hp = 9
  b.combat.enemies[0].hp = 77
  b.combat.enemies[1].hp = 1
  draw()
  assert.equal(trace[0], 'impact')
  assert.deepEqual(
    trace.slice(1).map((v) => [v.side, v.index, v.amount]),
    [
      ['party', 0, 4],
      ['enemy', 0, -23],
      ['enemy', 1, -99],
    ],
  )
  for (const v of trace.slice(2)) {
    assert.ok(v.x + v.maxWidth / 2 < 560)
    assert.ok(v.y >= 20)
  }
  assert.ok(!printed.some((p) => p.value === '+4'))
  assert.ok(printed.some((p) => p.value === '-23'))
  child.dispose()
  printed.length = 0
  draw()
  assert.ok(printed.some((p) => p.value === '+4'))
  assert.equal(b.combat.enemies[0].hp, 77)
  assert.equal(trace.length, 4)
})
