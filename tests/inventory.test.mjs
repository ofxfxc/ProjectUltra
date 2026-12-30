import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { Inventory } from '../src/player/inventory.ts'
import { playerMessages } from '../src/player/locales/index.ts'
import { slotRows, gearRows } from '../src/player/loadout.ts'

const ui = () => {
  const game = new Game(project)
  game.i18n.add(playerMessages)
  const inventory = new Inventory()
  return {
    game,
    inventory,
    key: (...keys) => keys.forEach((k) => inventory.handle(game, new Set([k]))),
    tap: (x, y) => inventory.handle(game, new Set(), { x, y }),
  }
}

test('旧版示例存档保留已穿戴的装备和剩余的钱，第二页触屏购买并选择第二件防具', () => {
  const { game, inventory, key, tap } = ui()
  const s = game.save()
  delete s.revision
  s.campaign.gear = [0, 1, 0]
  s.campaign.gold = 41
  s.campaign.equipped[0].armor = 1
  assert.ok(game.restore(s))
  assert.deepEqual(game.gear, [0, 1, 0, 0, 0])
  assert.equal(game.party[0].defense, 4)
  const none = new Set()
  for (const t of [4, 136 / 128]) game.step(t, new Set(['right']), none)
  for (let i = 0; i < 2; i++) game.step(0.05, none, new Set(['ok']))
  assert.equal(game.shop.name, '@shop.port')
  key('init')
  tap(511, 130)
  assert.equal(inventory.active, 'buy')
  tap(590, 336)
  tap(468, 130)
  assert.equal(game.gear[3], 1)
  assert.equal(game.gold, 19)
  key('back', 'back')
  assert.equal(game.shop, undefined)
  key('menu')
  tap(497, 74)
  tap(457, 256)
  assert.equal(inventory.active, 'slot')
  assert.equal(game.party[0].defense, 4)
  key('ok')
  assert.equal(inventory.active, 'gear')
  assert.deepEqual(game.equipped[0], { armor: 1, armor2: 3 })
  assert.equal(game.party[0].defense, 5)
  assert.equal(game.party[0].grazeBonus.time, -0.1)
  key('ok', 'back', 'ok', 'ok')
  assert.equal(game.party[0].defense, 4)
  assert.equal(game.gear[3], 1)
})

test('换语言不改槽位和选择结果，未购买和不可装备的行有独立状态', () => {
  const { game } = ui()
  const s = game.save()
  s.campaign.gear[4] = 1
  assert.ok(game.restore(s))
  for (const tag of ['en', 'ja', 'zh-CN']) {
    game.i18n.use(tag)
    const rows = gearRows(game, 0, () => {})
    assert.equal(rows[1].muted, true)
    assert.equal(rows[4].muted, false)
    const choices = slotRows(game, 0, 4, () => {})
    for (const c of choices) {
      assert.doesNotMatch(c.label, /@|\{|\}/)
      assert.match(c.hint, /0 → 2/)
    }
  }
  assert.deepEqual(game.save(), s)
})

test('插件嵌套页、触摸、返回和本地化重新排序按稳定键工作，旧回调不可重用', () => {
  const { game, inventory, key, tap } = ui()
  let nav
  const actions = []
  game.scope.on('panel:open', (e) => actions.push('+' + e.target))
  game.scope.on('panel:close', (e) => actions.push('-' + e.target))
  game.panels.patch((base, { page }) => {
    if (page === 'bag') {
      const row = {
        key: 'reader',
        label: 'Books',
        accept: (ui) => {
          nav = ui
          ui.open('user:books')
        },
      }
      return { ...base, items: game.i18n.locale === 'en' ? [...base.items, row] : [row, ...base.items] }
    }
    if (page === 'user:books')
      return {
        title: 'Library',
        items: [{ key: 'loan', label: 'Book', accept: (ui) => ui.open('user:loan') }],
      }
    if (page === 'user:loan')
      return { title: 'Loan', items: [{ key: 'return', label: 'Return', accept: (ui) => ui.back() }] }
    return base
  })
  key('menu', 'ok')
  assert.equal(inventory.active, 'user:books')
  assert.throws(() => nav.back())
  tap(535, 130)
  assert.equal(inventory.active, 'user:loan')
  key('ok')
  game.i18n.use('en')
  key('back', 'ok')
  assert.equal(inventory.active, 'user:books')
  key('back', 'menu')
  assert.equal(inventory.active, undefined)
  assert.deepEqual(actions.slice(0, 8), [
    '+bag',
    '-bag',
    '+user:books',
    '-user:books',
    '+user:loan',
    '-user:loan',
    '+user:books',
    '-user:books',
  ])
  assert.deepEqual(game.diagnostics.issues, [])
})

test('取消、确认前临时移除或禁止按钮不会误执行相邻回调。坏页面不会取代有效页面', () => {
  const { game, inventory, key, tap } = ui()
  let first = true,
    times = 0
  const log = []
  game.panels.patch((base) => ({
    ...base,
    items: [
      ...(first
        ? [
            {
              key: 'first',
              label: 'First',
              accept() {
                times += 10
              },
            },
          ]
        : []),
      {
        key: 'second',
        label: 'Second',
        accept() {
          times++
        },
      },
      {
        key: 'third',
        label: 'Third',
        disabled: true,
        accept() {
          times += 100
        },
      },
      {
        key: 'bad',
        label: 'Bad',
        accept() {
          throw Error('broken page')
        },
      },
    ],
  }))
  game.panels.patch((base) => ({ ...base, items: [...base.items, base.items[0]] }))
  game.scope.on('panel:before', (e) => {
    if (e.target === 'first') first = false
  })
  game.scope.on('panel:after', (e) => log.push(e.target))
  key('menu', 'ok')
  assert.equal(times, 0)
  game.scope.on('panel:before', (e) => e.cancel(), { once: true })
  key('ok')
  assert.equal(times, 0)
  key('ok', 'down', 'ok')
  assert.equal(times, 1)
  tap(466, 215)
  assert.equal(inventory.active, 'bag')
  assert.deepEqual(log, ['second'])
  assert.deepEqual(
    game.diagnostics.issues.map((e) => e.site),
    ['panel', 'panel', 'accept'],
  )
  assert.match(game.diagnostics.issues[0].message, /first/)
  assert.match(game.diagnostics.issues[1].message, /second/)
})

test('商店报价由同一处理链提供。售货员突然离开时确认不再扣钱也不穿透退店对白', () => {
  const { game, inventory, key } = ui()
  for (const t of [4, 136 / 128]) game.step(t, new Set(['right']), new Set())
  for (let i = 0; i < 2; i++) game.step(0.05, new Set(), new Set(['ok']))
  game.prices.patch(() => 1)
  const seen = []
  game.scope.on('panel:focus', (e) => seen.push(e.data.entry.meta))
  key('init', 'ok')
  assert.equal(seen.at(-1), '1 G')
  const was = game.gold
  key('ok')
  assert.equal(game.gold, was - 1)
  game.scope.on('panel:before', () => game.closeShop(), { once: true })
  key('ok', 'ok')
  assert.equal(game.gold, was - 1)
  assert.equal(inventory.active, undefined)
})

test('在插件子页内卸载，回到上一层菜单，同时消费可能误用道具的按键', () => {
  const { game, inventory, key } = ui()
  const detach = game.panels.patch((base, { page }) =>
    page === 'bag'
      ? {
          ...base,
          items: [
            { key: 'reader', label: 'Read', accept: (ui) => ui.open('user:books') },
            ...base.items,
          ],
        }
      : { title: 'Books', items: [] },
  )
  key('menu', 'ok')
  assert.equal(inventory.active, 'user:books')
  key('idle')
  assert.equal(inventory.active, 'user:books')
  detach()
  key('ok')
  assert.equal(inventory.active, 'bag')
  key('ok')
  assert.equal(inventory.active, 'target')
})
