import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, I18n, topActivity } from '../src/engine/index.ts'
import {
  shopkeepers,
  drawActivity,
  playerMessages,
  storeLayout,
  storeHit,
  storeRows,
} from '../src/player/index.ts'
import { counter } from './counter-fixture.mjs'

function visit(options = {}, install = true) {
  const cues = [],
    events = []
  let view
  const plugin = shopkeepers({
    desk: {
      greeting: '欢迎光临。',
      sound: (...s) => cues.push(s),
      ...options,
      draw: (_, v) => {
        view = v
      },
    },
  })
  const g = new Game(counter(), undefined, new I18n('zh-CN', playerMessages))
  for (const event of ['focus', 'before', 'result', 'line', 'heard'])
    g.events.on('store:' + event, ({ data: e, target }) =>
      events.push([event, target, e.stage, e.success]),
    )
  if (install) g.plugins.install(plugin)
  function draw() {
    drawActivity(
      {
        save() {},
        restore() {},
        fillRect() {},
        fillText() {},
        measureText: (s) => ({ width: s.length * 9 }),
      },
      g.events,
    )
  }
  function key(k, p) {
    g.step(1 / 60, new Set(), new Set(k ? [k] : []), p)
    draw()
  }
  const tap = (r) => key('ok', { x: r.x + r.w / 2, y: r.y + r.h / 2 })
  const row = (i) => tap(view.layout.rows[i])
  const go = (...keys) => keys.forEach((k) => key(k))
  go('ok', 'ok')
  assert.equal(g.world.shop, 'desk')
  return {
    g,
    draw,
    key,
    tap,
    row,
    go,
    plugin,
    get view() {
      return view
    },
    events,
    cues,
  }
}

test('购入需询价和确认。返回无消耗，点击不可穿透确认框，出售直接从寄存扣除', () => {
  const u = visit(),
    g = u.g
  assert.equal(topActivity(g.events).id, 'store/desk')
  assert.equal(u.view.page, 'home')
  u.row(0)
  assert.equal(u.view.page, 'buy')
  u.row(0)
  assert.equal(u.view.mode, 'confirm')
  u.row(1)
  assert.equal(g.gold, 60)
  assert.equal(u.view.index, 0)
  u.tap(u.view.layout.no)
  assert.equal(u.view.mode, 'list')
  u.go('ok', 'right', 'ok')
  assert.equal(g.gold, 60)
  u.go('ok', 'ok')
  assert.equal(g.gold, 48)
  assert.equal(g.stock.stored(0), 1)
  assert.equal(u.view.notice, g.i18n.t('storage.sent', { item: '绒线' }))
  assert.ok(u.events.some(([e, k, a, ok]) => e === 'result' && k === 'buy/0' && a === 'commit' && ok))
  u.key('back')
  u.row(1)
  assert.deepEqual(
    u.view.rows.map((r) => r.key),
    ['pocket', 'armor', 'storage'],
  )
  u.row(2)
  u.row(0)
  u.tap(u.view.layout.yes)
  assert.equal(g.stock.stored(0), 0)
  assert.equal(g.stock.count(0), 1)
  assert.equal(g.gold, 54)
  assert.equal(u.view.rows.length, 0)
  u.go('back', 'back', 'back')
  assert.equal(topActivity(g.events), undefined)
  assert.equal(g.world.shop, undefined)
  assert.deepEqual(g.diagnostics.issues, [])
})
test('插队后按稳定键执行原选项。报价变更、售出前被删和事件否决都阻止成交', () => {
  let add = false,
    remove = false,
    extra = 0
  const u = visit({
      rows(g, p, rows) {
        if (p !== 'buy') return rows
        const live = remove ? rows.slice(1) : rows
        return add
          ? [
              {
                key: 'new',
                label: '新',
                select() {
                  throw Error('误选')
                },
              },
              ...live,
            ]
          : live
      },
    }),
    g = u.g
  u.go('ok', 'ok')
  add = true
  u.key('ok')
  assert.equal(g.gold, 48)
  assert.equal(u.view.index, 1)
  g.prices.patch((n) => n + extra, g.scope)
  u.key('ok')
  extra = 3
  u.key('ok')
  assert.equal(g.gold, 48)
  assert.equal(u.view.notice, g.i18n.t('store.changed'))
  u.key('ok')
  const cancel = g.events.on('store:before', (e) => e.cancel(), { target: 'buy/0' })
  u.key('ok')
  cancel()
  assert.equal(g.gold, 48)
  assert.equal(u.view.notice, g.i18n.t('store.denied'))
  u.key('ok')
  remove = true
  u.key('ok')
  assert.equal(u.view.notice, g.i18n.t('store.changed'))
  assert.equal(g.gold, 48)
  assert.equal(g.stockLeft(0), 1)
  assert.deepEqual(g.diagnostics.issues, [])
})
test('长对白的逐字语音、替换台词、退出与真正读完走不同分支', () => {
  let heard = 0
  const u = visit({
      measure: () => 70,
      topics: [
        {
          id: 'first',
          label: '线',
          voice: 3,
          lines: ['第一句', '第二句'],
          heard: () => heard++,
          read: () => heard > 0,
        },
        { id: 'after', label: '针', lines: ['来了'], visible: () => heard > 0 },
      ],
    }),
    g = u.g
  g.events.on('store:line', ({ data }) => {
    if (data.index === 0) data.text = '{face:idea}{voice:4}' + '针线'.repeat(14)
  })
  u.row(2)
  u.row(0)
  assert.equal(u.view.mode, 'talk')
  assert.equal(u.view.face, 'idea')
  assert.ok(u.view.parts >= 2)
  u.key()
  assert.ok(u.cues.some(([k, v]) => k === 'talk' && v === 4))
  u.key('back')
  assert.equal(heard, 0)
  assert.equal(u.view.rows.length, 1)
  u.row(0)
  for (let i = 0; i < 16 && u.view.mode === 'talk'; i++) u.key('ok')
  assert.equal(heard, 1)
  assert.equal(u.events.filter(([e]) => e === 'heard').length, 1)
  assert.equal(u.view.rows.length, 2)
  assert.equal(u.view.rows[0].meta, '@store.seen')
  assert.deepEqual(g.diagnostics.issues, [])
})
test('条件式加工清单按页展示，最后一页前点确认区域不会消耗材料，存档从店内首页恢复', () => {
  let cost = 10
  const u = visit({
      measure: () => 95,
      recipes: [
        {
          id: 'add',
          label: '补缝',
          trade: () => ({ pay: [{ item: 0 }, { gold: cost }], receive: [{ gear: 0 }] }),
        },
      ],
    }),
    g = u.g
  u.row(2)
  u.row(0)
  const pending = g.save()
  assert.ok(u.view.parts > 1)
  const finish = () => {
    for (let n = 0; n < 50 && (!u.view.complete || u.view.part + 1 !== u.view.parts); n++) {
      assert.equal(u.view.complete, true)
      u.tap(u.view.layout.yes)
      assert.equal(u.view.complete, true)
    }
  }
  finish()
  assert.equal(g.bag[0].count, 1)
  assert.equal(g.gold, 60)
  cost = 11
  u.tap(u.view.layout.yes)
  assert.equal(u.view.mode, 'list')
  assert.equal(u.view.notice, g.i18n.t('store.changed'))
  u.row(0)
  finish()
  u.key('ok')
  assert.equal(g.bag[0].count, 0)
  assert.equal(g.gear[0], 2)
  assert.equal(g.gold, 49)
  assert.equal(u.view.rows[0].blocked, '@store.missing')
  const previous = topActivity(g.events)
  assert.ok(g.restore(JSON.parse(JSON.stringify(pending))))
  u.draw()
  assert.equal(previous.scope.disposed, true)
  assert.equal(topActivity(g.events)?.id, 'store/desk')
  assert.equal(u.view.page, 'home')
  assert.equal(g.gold, 60)
  assert.equal(g.gear[0], 1)
  assert.deepEqual(g.diagnostics.issues, [])
})
test('已有商店可以热装，子活动吃掉关闭按键，卸载后保留底层商店', () => {
  const u = visit({ storage: true }, false),
    g = u.g
  assert.equal(topActivity(g.events), undefined)
  g.plugins.install(u.plugin)
  u.draw()
  assert.equal(u.view.page, 'home')
  const front = topActivity(g.events)
  u.row(3)
  assert.equal(topActivity(g.events)?.id, 'storage/shop/desk')
  u.key('back')
  assert.equal(topActivity(g.events), front)
  assert.equal(u.view.page, 'home')
  assert.ok(g.shop)
  assert.ok(g.plugins.uninstall(u.plugin.id))
  assert.ok(g.shop)
  assert.equal(topActivity(g.events), undefined)
  g.plugins.install(u.plugin)
  assert.equal(topActivity(g.events)?.id, 'store/desk')
  g.closeShop()
  assert.equal(topActivity(g.events), undefined)
  assert.deepEqual(g.diagnostics.issues, [])
})
test('插件可插入整页，移动控件与触摸区域同步，失效的改写只回退本页', () => {
  const layout = () => ({
    ...storeLayout(),
    rows: [
      { x: 400, y: 12, w: 116, h: 34 },
      { x: 400, y: 54, w: 116, h: 34 },
    ],
  })
  const u = visit({
      layout,
      rows(g, p, rows) {
        if (p === 'home')
          return [{ key: 'visit', label: '包扎', select: ({ open }) => open('自制') }, ...rows]
        if (p === '自制') return [{ key: 'one', label: '谈心', select: ({ say }) => say(['来。']) }]
        return rows
      },
    }),
    g = u.g
  assert.equal(storeHit(u.view, { x: 40, y: 230 }), undefined)
  u.tap(u.view.layout.next)
  assert.equal(u.view.index, 2)
  u.key('left')
  assert.equal(u.view.index, 0)
  u.row(0)
  u.row(0)
  assert.equal(u.view.mode, 'talk')
  u.go('back', 'back')
  assert.equal(u.view.page, 'home')
  const broken = storeRows(g, { rows: (_, p, r) => [...r, r[0]] }, 'home')
  assert.equal(broken.length, 4)
  assert.equal(g.diagnostics.issues.at(-1).site, 'store.rows')
})

test('柜台默认把完整段落留给下一页，能切换回连续排版', () => {
  for (const keepParagraphs of [undefined, false]) {
    const u = visit({
      measure: () => 70,
      keepParagraphs,
      topics: [{ id: 'first', label: '线', lines: ['一寸去哪里了\n\n问问楼上的人吧'] }],
    })
    u.row(2)
    u.row(0)
    assert.equal(u.view.parts, 2)
    assert.equal(
      u.view.letters.map((g) => g.value).join(''),
      keepParagraphs === false ? '一寸去哪里了问问楼上的' : '一寸去哪里了',
    )
    u.go('ok', 'ok')
    assert.equal(u.view.part, 1)
    assert.equal(u.view.letters[0].y, 0)
    assert.equal(u.view.complete, false)
    assert.equal(
      u.events.some(([e]) => e === 'heard'),
      false,
    )
    u.go('ok', 'ok')
    assert.equal(u.events.filter(([e]) => e === 'heard').length, 1)
  }
})
