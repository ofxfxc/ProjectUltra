import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, topActivity } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft, languages } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { gamePage, importFile, issue } from '../src/maker/files.ts'
import { prize } from '../src/maker/project/fixtures.ts'
import { newSupplies } from '../src/maker/project/supplies/model.ts'
const words = (zh, en, ja) => ({ 'zh-CN': zh, en, ja })
const tap = (g) => g.step(1 / 60, new Set(), new Set(['ok']))
const piece = (x, act, more) => ({ ...newPiece('prop-' + x, { x, y: 328 }, act), ...more })
function world() {
  const s = newSupplies()
  s.gold = 30
  s.inventory = { pocket: 2, storage: 2, access: 'point' }
  s.armorSlots = 2
  s.items.push({
    id: 'item-1',
    name: words('柜门钥匙', 'Locker key', 'ロッカーの鍵'),
    hint: words('刻有 09', 'Number 09', '番号 09'),
    kind: 'key',
    count: 0,
    heal: 0,
    tp: 0,
  })
  s.gear.push({
    id: 'gear-7',
    name: words('护目镜', 'Goggles', 'ゴーグル'),
    slot: 'armor',
    attack: 0,
    defense: 5,
    reach: 25,
    time: 10,
    wearers: ['lan'],
    count: 0,
  })
  s.shops.push({
    id: 'shop-1',
    name: words('站台店', 'Platform store', '売店'),
    stock: [
      { product: 'tea', price: 6 },
      { product: 'gear-7', price: 12 },
    ],
    heal: 2,
  })
  const pieces = [
    piece(170, 'take', { gift: 'item-1', amount: 1, write: 'on' }),
    piece(224, 'drop', { gift: 'gear-7', amount: 2 }),
    piece(310, 'shop', { shop: 'shop-1' }),
    piece(430, 'storage'),
    piece(554, 'take', { gift: 'tea', amount: 2 }),
  ]
  return { ...fresh(), multilingual: true, supplies: s, pieces }
}
function boot(d = world()) {
  const project = makeGame(readDraft(d)),
    g = new Game(project)
  g.i18n.add(playerMessages)
  return g
}

test('实战地图拾取重要物品、打开宝箱、保存和读取掉落、换装及领取失败的保留', () => {
  const d = world(),
    g = boot(d)
  assert.deepEqual(readDraft(d).supplies, d.supplies)
  assert.ok(g.world.interact('prop-170'))
  assert.equal(g.stock.count(g.itemIndex('item-1')), 1)
  assert.equal(g.stock.pocket.used, 2)
  assert.ok(g.world.interact('prop-224'))
  const second = boot(d)
  assert.ok(second.restore(g.save()))
  assert.ok(second.world.interact(prize('prop-224')))
  assert.equal(second.gear[0], 2)
  assert.ok(!second.equip(1, 0, 'armor'))
  assert.ok(second.equip(0, 0, 'armor2'))
  assert.equal(second.party[0].defense, (g.party[0].defense ?? 0) + 5)
  assert.equal(second.party[0].grazeBonus.reach, 0.25)
  assert.equal(second.party[0].grazeBonus.time, 0.1)
  assert.ok(second.world.interact('prop-554'))
  assert.equal(second.stock.stored(0), 2)
  assert.equal(second.stock.count(0), 4)
  assert.ok(!second.diagnostics.issues.length)
})
test('店铺共享物资目录和自定价格。存满后不可扣款，寄存柜是可独立启动的地图物件', () => {
  const g = boot()
  assert.ok(g.world.interact('prop-310'))
  tap(g)
  assert.ok(g.shop)
  assert.equal(g.i18n.resolve(g.shop.name), '站台店')
  assert.ok(g.buy(0) && g.buy(0))
  assert.ok(!g.buy(0))
  assert.equal(g.gold, 18)
  assert.ok(g.buy(1))
  assert.equal(g.gear[0], 1)
  assert.equal(g.gold, 6)
  g.closeShop()
  assert.ok(g.world.interact('prop-430'))
  assert.equal(topActivity(g.events)?.id, 'storage/prop-430')
  topActivity(g.events).finish()
  assert.ok(!g.diagnostics.issues.length)
})
test('启用目录前的茶数量可迁移，添加的新物品从零开始，原工程未启用时不改变存档', () => {
  const d = world(),
    old = boot({ ...d, supplies: undefined, pieces: [] })
  old.stock.give(0)
  const s = old.save()
  assert.equal(s.revision, 0)
  assert.ok(!s.campaign.itemIds)
  d.supplies.items.reverse()
  d.supplies.items[0].count = 9
  const next = boot(d)
  assert.ok(next.restore(s))
  assert.equal(next.stock.count(0), 0)
  assert.equal(next.stock.count(1), 1)
  assert.equal(next.save().revision, 1)
})
test('引用、类型和上限在导入时拦截。面向作者的错误包含定位路径', () => {
  for (const [change, key] of [
    [(d) => (d.supplies.gear[0].wearers = ['crew-6']), /wearers/],
    [(d) => (d.supplies.gear[0].reach = 201), /reach/],
    [(d) => (d.supplies.items[1].tp = 4), /kind/],
    [(d) => (d.supplies.items[1].id = 'tea'), /items/],
    [(d) => (d.supplies.items[1].id = 'item-0'), /items/],
    [(d) => (d.supplies.items[0].count = 3), /pocket/],
    [(d) => (d.supplies.shops[0].stock[0].product = 'item-2'), /shop-1/],
    [(d) => (d.supplies.shops[0].stock[0].product = 'gear-7'), /product/],
    [(d) => (d.pieces[0].gift = 'gear-1'), /prop-170/],
    [(d) => (d.pieces[2].shop = 'shop-2'), /prop-310/],
    [(d) => delete d.supplies, /prop-170/],
  ]) {
    const d = world()
    change(d)
    assert.throws(() => readDraft(d), key)
  }
})
test('单语成品删除所有未发布供应词条，三语作品指出缺少的物品名并通过项目验证', () => {
  const d = world()
  assert.equal(issue(d), undefined)
  assertProject(makeGame(d), {
    player: true,
    catalogs: { player: playerMessages },
    languages,
    simulate: 16,
  })
  d.supplies.items[1].name.en = ''
  assert.equal(issue(d).supply, 'item-1')
  d.supplies.items[1].name.en = 'Private locker'
  d.multilingual = false
  const html = gamePage(d, {
    files: { 'src/page.html': '<body><!-- SCRIPT --></body>', 'vendor/NOTICES.txt': '' },
    font: '',
    script: '',
  })
  for (const v of ['Private locker', 'Platform store', 'Goggles', 'Number 09'])
    assert.ok(!html.includes(v))
  const copy = importFile(html)
  assert.equal(copy.supplies.items[1].name.en, '')
  assert.equal(copy.supplies.shops[0].name['zh-CN'], '站台店')
  assert.equal(copy.supplies.gear[0].name.ja, '')
  assert.equal(d.supplies.gear[0].name.ja, 'ゴーグル')
})

import { SupplyBook } from '../src/maker/editor/supplies/book.ts'
test('撤销重做跟随编号和选中行。复制物品不继承初始数量，保存后再次打开不重用删除的历史编号', () => {
  const d = world(),
    before = structuredClone(d)
  const b = new SupplyBook(d, 'item-1')
  assert.deepEqual(b.references, ['prop-170'])
  assert.ok(!b.remove())
  assert.ok(b.shift(-1))
  assert.equal(b.entry.id, 'item-1')
  assert.ok(b.undo())
  assert.equal(b.index, 1)
  assert.ok(b.undo(true))
  b.select('items', 1)
  assert.ok(b.add(true))
  const id = b.entry.id
  assert.equal(b.entry.count, 0)
  assert.ok(b.remove())
  assert.deepEqual(d, before)
  b.save(d)
  const c = new SupplyBook(d)
  c.select('items')
  assert.ok(c.add())
  assert.notEqual(c.entry.id, id)
  assert.equal(c.problem, undefined)
  c.edit((s) => (s.inventory.pocket = 0))
  assert.match(c.problem, /pocket/)
  assert.throws(() => c.save(d), /pocket/)
  assert.ok(c.undo())
  c.select('gear')
  assert.deepEqual(c.references, ['prop-224', 'shop-1'])
  c.select('shops')
  assert.ok(!c.remove())
  assert.ok(c.add(true))
  assert.deepEqual(c.entry.stock, d.supplies.shops[0].stock)
  c.edit((s, i) => (s.shops[i].stock[0].price = 9))
  assert.equal(d.supplies.shops[0].stock[0].price, 6)
})

import { SupplyTrial } from '../src/maker/editor/supplies/trial.ts'
test('试用队伍带着同一笔钱和库存逛店、换装、寄存及补领，关闭后不回写剧本和进度', () => {
  const d = world(),
    copy = structuredClone(d)
  const t = new SupplyTrial(d, d.supplies, 'ja')
  assert.equal(t.menu.active, 'bag')
  t.open('shop-1')
  assert.equal(t.game.i18n.resolve(t.game.shop.name), '売店')
  assert.equal(t.menu.active, 'shop')
  t.send('ok')
  t.send('down')
  t.send('ok')
  assert.equal(t.game.gear[0], 1)
  assert.equal(t.game.gold, 18)
  t.open('gear')
  t.send('ok')
  t.send('ok')
  assert.equal(t.game.equipped[0].armor, 0)
  t.open('storage')
  t.send('ok')
  assert.equal(t.game.stock.stored(0), 1)
  assert.ok(t.receive('tea', 4))
  assert.equal(t.game.stock.pending(0), 2)
  assert.equal(t.count, 4)
  t.open('bag')
  assert.equal(t.menu.active, 'bag')
  t.dispose()
  assert.ok(t.game.scope.disposed)
  assert.deepEqual(d, copy)
})

test('只填写一种语言的可选说明也能离线编译，其余语言按本地效果显示', () => {
  const d = world()
  const text = words('请在安静的地方打开。', '', ' ')
  for (const e of [...d.supplies.items, ...d.supplies.gear]) e.hint = { ...text }
  assert.equal(issue(d), undefined)
  const game = makeGame(d)
  assertProject(game, { player: true, catalogs: { player: playerMessages }, languages, simulate: 16 })
  assert.equal(game.locales.en['stock.item-1.hint'], 'Key item')
  assert.match(game.locales.en['stock.tea.hint'], /30 HP/)
  assert.match(game.locales.en['stock.gear-7.hint'], /DF \+5/)
  assert.equal(game.locales['zh-CN']['stock.tea.hint'], text['zh-CN'])
  assert.ok(!JSON.stringify(game.locales.ja).includes(text['zh-CN']))
})
test('创作页按店铺与物品编号共建配额，原始货架顺序不影响销量归属', () => {
  const d = world(),
    row = d.supplies.shops[0].stock[0]
  row.limit = 3
  row.returns = true
  const c = readDraft(d)
  assert.deepEqual(c.supplies, d.supplies)
  c.supplies.shops[0].stock.reverse()
  const stock = makeGame(c).shops['shop-1'].stock
  assert.equal(stock[0].quota, undefined)
  assert.deepEqual(stock[1].quota, { id: 'shop-1/tea', max: 3, returns: true })
  row.limit = -1
  assert.throws(() => readDraft(d), /limit/)
  delete row.limit
  assert.throws(() => readDraft(d), /returns/)
})
function letterShop() {
  const d = world()
  const label = words('车票', 'A ticket', '切符')
  d.supplies.shops[0].front = {
    hello: words('你好。', 'Welcome.', 'ようこそ。'),
    voice: 1,
    rate: 16,
    storage: true,
    tales: [
      {
        id: 'first',
        name: label,
        once: true,
        text: words('{voice:1}两站。', '{voice:2}Two stops.', '二駅。'),
        signal: '敲门',
      },
      { id: '返程', name: label, after: 'first', text: words('回家。', 'Home.', 'おかえり。') },
    ],
    formulas: [
      {
        id: 'hot',
        after: 'first',
        name: label,
        pay: [
          { product: 'tea', units: 1 },
          { product: 'gold', units: 4 },
        ],
        receive: [{ product: 'gear-7', units: 1 }],
        defer: false,
        signal: '上车',
      },
    ],
  }
  return d
}
test('店主阅读解锁配方，跨存档有效，消息只在阅读结束和加工成交后到达', () => {
  const d = letterShop(),
    g = boot(d)
  const keys = (...ks) => ks.forEach((k) => g.step(1 / 60, new Set(), new Set([k])))
  const calls = []
  g.events.on('user:pier.message', (e) => calls.push([e.data, e.target]))
  assert.ok(g.world.interact('prop-310'))
  tap(g)
  assert.equal(topActivity(g.events)?.id, 'store/shop-1')
  keys('down', 'down', 'ok', 'ok', 'back')
  assert.deepEqual(calls, [])
  keys('ok', 'ok', 'ok')
  assert.deepEqual(calls, [['敲门', '$hero']])
  assert.equal(g.world.has('store/shop-1/first'), true)
  const snapshot = JSON.parse(JSON.stringify(g.save()))
  const start = g.bag[0].count
  assert.ok(g.restore(snapshot))
  keys('down', 'down', 'ok', 'ok', 'back')
  assert.equal(g.gold, 30)
  assert.equal(calls.length, 1)
  keys('ok', 'ok')
  assert.equal(g.gold, 26)
  assert.equal(g.bag[0].count, start - 1)
  assert.equal(g.gear[0], 1)
  assert.deepEqual(calls, [
    ['敲门', '$hero'],
    ['上车', '$hero'],
  ])
  assert.deepEqual(g.diagnostics.issues, [])
})
test('话题链、图集、材料和消息名均在导入时核对，不会留下永远无法启用的配方', () => {
  const d = letterShop()
  assert.deepEqual(readDraft(d).supplies, d.supplies)
  for (const [fn, key] of [
    [(f) => (f.tales[0].after = '返程'), /after/],
    [(f) => (f.tales[1].after = 'missing'), /after/],
    [(f) => (f.formulas[0].id = 'first'), /id/],
    [(f) => (f.tales[0].signal = 'bad message'), /signal/],
    [(f) => (f.art = { source: 'absent', clip: 'idle' }), /source/],
    [(f) => (f.formulas[0].receive[0].product = 'item-77'), /item-77/],
    [
      (f) => {
        f.formulas[0].pay = []
        f.formulas[0].receive = []
      },
      /trade/,
    ],
    [(f) => (f.tales.length = 34), /tales/],
  ]) {
    const copy = structuredClone(d)
    fn(copy.supplies.shops[0].front)
    assert.throws(() => readDraft(copy), key)
  }
  assert.equal(issue(d), undefined)
  d.supplies.shops[0].front.tales[1].text.en = '{wrong:3}Home.'
  assert.equal(issue(d)?.key, 'goods.line')
  assert.equal(issue(d)?.supply, 'shop-1')
})

test('暂停店主把整套未公开文案留在编辑稿内，重新启用后单语裁剪继续生效', () => {
  const d = letterShop(),
    f = d.supplies.shops[0].front
  const kit = {
    files: { 'src/page.html': '<body><!-- SCRIPT --></body>', 'vendor/NOTICES.txt': '' },
    script: '',
    font: '',
  }
  f.paused = true
  f.hello.en = 'Private greeting'
  f.tales[1].text.ja = '公開前{broken}'
  f.formulas[0].name['zh-CN'] = '未发表配方'
  assert.equal(issue(d), undefined)
  const html = gamePage(d, kit)
  assert.doesNotMatch(html, /Private greeting|公開前|未发表配方/)
  assert.equal(importFile(html).supplies.shops[0].front, undefined)
  assert.equal(f.tales[1].text.ja, '公開前{broken}')
  delete f.paused
  assert.equal(issue(d)?.key, 'goods.line')
  d.multilingual = false
  const single = gamePage(d, kit)
  assert.doesNotMatch(single, /Private greeting|公開前/)
  assert.match(single, /未发表配方/)
  assert.equal(importFile(single).supplies.shops[0].front.hello.en, '')
})

test('材料在创作器、草稿、发行与三语目录间往返，拒绝地图回复和超出初始容量', () => {
  const d = world()
  const m = d.supplies.items[1]
  m.kind = 'material'
  m.hint = words('晒干才能纺。', '', '')
  m.pocketOnly = true
  const draft = readDraft(d)
  const p = makeGame(draft)
  assert.equal(p.items[1].kind, 'material')
  assert.equal(p.items[1].pocketOnly, true)
  assert.equal(p.locales.en['stock.item-1.hint'], 'Material')
  assert.equal(p.locales.ja['stock.item-1.hint'], '材料')
  assert.equal(p.locales['zh-CN']['stock.item-1.hint'], '晒干才能纺。')
  assertProject(p, { player: true, catalogs: { player: playerMessages }, languages, simulate: 8 })
  m.fieldHeal = 18
  assert.throws(() => readDraft(d), /kind/)
  delete m.fieldHeal
  m.count = 3
  assert.throws(() => readDraft(d), /pocket|capacity|initial/)
})

test('同一句内的多个店主语音、停顿和表情标记能一起发行，夹入未知标记时仍定位到原话题', () => {
  const d = letterShop()
  const front = d.supplies.shops[0].front
  d.multilingual = true
  front.hello.en = '{face:smile}Hi!{wait:0.3}{reset}'
  const topic = front.tales[0].text
  topic['zh-CN'] = '{voice:4}慢一步{wait:0.2}{color:#fed012}。{reset}'
  topic.ja = '{voice:off}…{voice:4}二駅。{reset}'
  assert.equal(issue(d), undefined)
  for (const invalid of ['{bad:2}', '{wait:}', '{face: open}', '{', '}']) {
    topic['zh-CN'] = '{face:y}早。{wait:0.1}' + invalid + '{reset}'
    assert.deepEqual(
      [issue(d)?.key, issue(d)?.reason, issue(d)?.locale],
      ['goods.line', 'braces', 'zh-CN'],
    )
  }
})
