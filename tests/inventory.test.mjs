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
