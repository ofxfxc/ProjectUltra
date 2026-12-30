/** @file 大队伍的卡片、翻页、装备入口和治疗目标共用稳定下标。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { Inventory } from '../src/player/inventory.ts'
import { playerMessages, styles, layers } from '../src/player/index.ts'

function expedition() {
  const heroes = Array.from(
    { length: 8 },
    (_, i) => project.heroes[i] ?? { ...project.heroes[0], id: 'guest' + i, name: '旅人' + i },
  )
  const g = new Game({ ...project, heroes })
  g.i18n.add(playerMessages)
  const ui = new Inventory()
  const card = () => ui.cards(g).map((c) => c.index)
  const selected = () => ui.cards(g).find((c) => c.focused)?.index
  const key = (...actions) => actions.forEach((action) => ui.handle(g, new Set([action])))
  const tap = (x, y) => ui.handle(g, new Set(), { x, y })
  key('menu')
  return { g, ui, card, selected, key, tap }
}

test('八名常驻队员在地图、装备页和背包页都能访问，换人前先关闭旧页', () => {
  const { g, ui, card, selected, key, tap } = expedition()
  assert.equal(g.world.followers.length, 7)
  assert.deepEqual(card(), [0, 1, 2])
  const log = []
  g.scope.on('panel:open', (e) => log.push('+' + e.data.hero))
  g.scope.on('panel:close', (e) => log.push('-' + e.data.hero))
  tap(261, 332)
  assert.deepEqual(card(), [3, 4, 5])
  tap(261, 332)
  assert.deepEqual(card(), [6, 7])
  assert.equal(ui.active, 'bag')
  tap(131, 195)
  assert.equal(ui.active, 'gear')
  assert.equal(selected(), 7)
  key('left')
  assert.equal(selected(), 6)
  assert.deepEqual(log, ['-0', '+7', '-7', '+6'])
  tap(128, 332)
  assert.equal(selected(), 3)
  key('left')
  assert.deepEqual(card(), [0, 1, 2])
  assert.equal(selected(), 2)
  assert.ok(g.restore(g.save()))
  g.dispose()
})

test('治疗页按 member 锁定真实成员。插件倒序后可点卡片聚焦，未确认不消耗道具', () => {
  const { g, ui, card, key, tap, selected } = expedition()
  const focus = []
  g.scope.on('panel:focus', (e) => focus.push(e.target))
  g.panels.patch((base, { page }) =>
    page === 'target' ? { ...base, items: [...base.items].reverse() } : base,
  )
  g.party[6].hp = 5
  key('ok')
  assert.equal(ui.active, 'target')
  assert.deepEqual(card(), [6, 7])
  tap(117, 132)
  assert.equal(selected(), 6)
  assert.equal(focus.at(-1), 'target/6')
  assert.equal(g.bag[0].count, 3)
  key('ok')
  assert.equal(g.bag[0].count, 2)
  assert.equal(g.party[6].hp, 55)
  key('ok', 'next')
  assert.equal(selected(), 2)
  tap(262, 332)
  assert.deepEqual(card(), [3, 4, 5])
  assert.equal(g.bag[0].count, 2)
  g.dispose()
})

test('队员卡样式改变绘制与点击，按键与点选共用可取消或重定向的页签请求', () => {
  const { g, ui, key, tap, selected } = expedition()
  const move = styles.bagCard.patch(g.scope, (s, { index }) =>
    index === 0 ? { ...s, x: 30, w: 62 } : s,
  )
  tap(180, 132)
  assert.equal(ui.active, 'bag')
  const log = []
  g.scope.on('panel:tab', (e) => {
    log.push([e.target, e.data.member])
    if (log.length === 1) e.cancel()
    else e.data.member = 5
  })
  tap(46, 132)
  assert.equal(ui.active, 'bag')
  key('right')
  assert.equal(selected(), 5)
  assert.deepEqual(log, [
    ['gear', 0],
    ['gear', 0],
  ])
  move()
  const rendered = []
  layers.bagCard.wrap(g.scope, (v) => rendered.push(v.index))
  const c = new Proxy({ measureText: () => ({ width: 25 }) }, { get: (o, k) => o[k] ?? (() => {}) })
  ui.draw(
    c,
    g,
    {
      colors: [],
      drawParty() {
        throw new Error('replaced')
      },
    },
    0,
  )
  assert.deepEqual(rendered, [3, 4, 5])
  assert.equal(log.length, 2)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('目标页跳过被插件整体隐藏的队员分组，焦点保持在可确认对象上', () => {
  const { g, key, selected, tap } = expedition()
  g.panels.patch((base, { page }) =>
    page === 'target'
      ? { ...base, items: base.items.filter(({ member }) => member < 3 || member > 5) }
      : base,
  )
  key('ok')
  assert.equal(selected(), 0)
  tap(282, 332)
  assert.equal(selected(), 6)
  tap(101, 332)
  assert.equal(selected(), 0)
  assert.equal(g.bag[0].count, 3)
  g.dispose()
})
