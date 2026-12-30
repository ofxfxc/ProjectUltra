/** @file 地图引用在读入时统一校验，不依赖地址、数组次序或编辑时所选的语言。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, topActivity } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { gamePage, gameArchive, importFile, issue } from '../src/maker/files.ts'
import { unzipSync, strFromU8 } from 'fflate'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { languages } from '../src/maker/project/draft.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { district, districts, nameOfRoom, maxRooms, scenery } from '../src/maker/project/atlas.ts'
import { originalMap } from '../src/maker/project/placement.ts'

const title = { 'zh-CN': '二楼', en: 'Upstairs', ja: '二階' }
const hall = 'room-hall'
function door(id, x, to, anchor, facing = 'right') {
  return { ...newPiece(id, { x, y: 330 }, 'door'), route: { to, anchor, facing, effect: 'iris' } }
}
function house() {
  const d = fresh()
  d.pieces = [door('prop-up', 666, hall, 'prop-home')]
  d.rooms = [
    {
      id: hall,
      map: { ...originalMap(), guide: false },
      place: { ...title },
      pieces: [door('prop-home', 128, 'pier', 'prop-up', 'left')],
    },
  ]
  return d
}

test('第一张场景维持旧编号。循环连接、译名和读写视图都引用自身副本', () => {
  const d = house()
  const a = readDraft(d)
  assert.deepEqual(
    districts(a).map(([id]) => id),
    ['pier', hall],
  )
  assert.equal(nameOfRoom(a, 'pier'), a.lines[a.locale].title)
  assert.equal(nameOfRoom(a, hall, 'en'), 'Upstairs')
  assert.equal(district(a, 'room-unknown'), undefined)
  district(a, hall).place.ja = '屋上'
  scenery(a)[0].route.to = 'pier'
  assert.equal(d.rooms[0].place.ja, '二階')
  assert.equal(d.pieces[0].route.to, hall)
  assert.equal(district(a, 'pier'), a)
  assert.equal(district(a, hall), a.rooms[0])
  assert.equal(district(a, 'pier').pieces[0].route.to, 'pier')
  const single = fresh()
  assert.deepEqual(readDraft(single), single)
})
test('拒绝重复物件、跨房间误连、错误朝向和超出预算的房间集合', () => {
  function reject(edit, pattern) {
    const d = house()
    edit(d, d.rooms[0], d.pieces[0].route)
    assert.throws(() => readDraft(d), pattern)
  }
  reject((d) => (d.rooms = null), /rooms/)
  reject((d) => d.rooms.push(d.rooms[0]), /rooms.1.id/)
  reject((_, r) => (r.id = 'pier'), /rooms.0.id/)
  reject((_, r) => (r.map.guide = 0), /rooms.0.guide/)
  reject((_, r) => (r.place.en = 'two\nlines'), /rooms.0.place/)
  reject((d, r) => (r.pieces = d.pieces), /room-hall.pieces.prop-up.id/)
  reject((_, r) => delete r.map, /rooms.0.map/)
  reject((_, r) => (r.pieces = []), /prop-up.route.anchor/)
  reject((_d, _r, p) => (p.to = 'room-missing'), /prop-up.route.to/)
  reject((_d, _r, p) => (p.anchor = 'prop-up'), /prop-up.route.anchor/)
  for (const key of ['unless', 'effect', 'facing', 'require'])
    reject((_d, _r, p) => (p[key] = 'invalid'), new RegExp('route.' + key))
  const d = fresh()
  d.rooms = Array.from({ length: maxRooms - 1 }, (_, i) => ({ map: originalMap(), id: 'room-' + i }))
  assert.equal(districts(readDraft(d)).length, maxRooms)
  d.rooms.push({ map: originalMap(), id: 'room-plus' })
  assert.throws(() => readDraft(d), /rooms/)
})

const run = (d) => new Game(makeGame(readDraft(d)))
const tap = (g) => g.step(1 / 60, new Set(), new Set(['ok']))
const piece = (act, id, x, extra = {}) => ({ ...newPiece(id, { x, y: 332 }, act), ...extra })

test('锁上的门先说台词。解锁后仍可单独取消旅行，只有真正通过才送出信号', () => {
  const d = house()
  const entrance = d.pieces[0]
  entrance.route.require = 'A'
  entrance.write = 'on'
  entrance.channel = 'D'
  entrance.text['zh-CN'] = '还差一把钥匙。'
  d.pieces.push(piece('switch', 'prop-key', 120))
  const g = run(d),
    w = g.world
  const order = []
  for (const key of ['room:before', 'room:enter', 'room:leave']) g.events.on(key, () => order.push(key))
  assert.ok(w.interact('prop-up'))
  assert.equal(w.dialogue.text, entrance.text['zh-CN'])
  w.record({ set: wire('A') })
  tap(g)
  assert.equal(w.room.id, 'pier')
  assert.equal(w.has(wire('D')), false)
  assert.deepEqual(order, [])
  g.events.on('room:before', (e) => e.cancel(), { once: true })
  w.interact('prop-up')
  assert.equal(w.room.id, 'pier')
  assert.equal(w.has(wire('D')), false)
  w.interact('prop-up')
  assert.equal(w.room.id, hall)
  assert.equal(w.hero.dir, 'right')
  assert.equal(w.hero.x, 172)
  assert.equal(w.has(wire('D')), true)
  assert.equal(
    w.npcs.some((n) => n.id === 'guide'),
    false,
  )
  assert.equal(w.dialogue, undefined)
  assert.deepEqual(order, ['room:before', 'room:before', 'room:leave', 'room:enter'])
  assert.ok(w.interact('prop-home'))
  assert.equal(w.room.id, 'pier')
  assert.equal(w.hero.dir, 'left')
  assert.equal(w.hero.x, 622)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('动态阻挡、落点回退与反向开门。删去目标贴图、调整位置和改名不会改变物件身份', () => {
  const d = house(),
    door = d.pieces[0],
    page = d.rooms[0]
  door.route.require = 'safe'
  door.route.unless = true
  page.pieces[0].sensor = 'touch'
  page.pieces[0].reach = 46
  page.pieces.push(piece('idle', 'prop-stop', 186, { icon: 'fence', show: 'always' }))
  const g = run(d)
  for (let i = 0; i < 30; i++) {
    assert.ok(g.world.interact('prop-up'))
    assert.equal(g.world.room.id, hall)
    assert.ok(Math.hypot(g.world.hero.x - 128, g.world.hero.y - 330) > 46)
    assert.equal(g.world.obstacle(g.world.hero), undefined)
    assert.ok(g.world.interact('prop-home'))
    assert.equal(g.world.room.id, 'pier')
  }
  g.world.record({ set: 'safe' })
  g.world.interact('prop-up')
  assert.ok(g.world.dialogue.text)
  tap(g)
  assert.equal(g.world.room.id, 'pier')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('地面上的物品、未领取的掉落和另一间屋的存档点可以往返、改名、读档', () => {
  const d = house()
  d.multilingual = true
  d.pieces.push(piece('drop', 'prop-watch', 544, { amount: 19 }))
  const floor = d.rooms[0]
  floor.pieces.push(
    piece('save', 'prop-save', 598),
    piece('take', 'prop-star', 431, { amount: 22, write: 'on', channel: 'C' }),
  )
  const project = makeGame(readDraft(d))
  assertProject(project, { player: true, catalogs: { player: playerMessages }, languages, simulate: 12 })
  const g = new Game(project)
  let data
  g.checkpoints.connect({
    slots: 1,
    read: () => data ?? null,
    write: (_, raw) => {
      data = raw
    },
  })
  g.world.interact('prop-watch')
  assert.ok(g.world.npcs.some((n) => n.id === 'prop-watch-prize'))
  g.world.interact('prop-up')
  g.world.interact('prop-star')
  g.world.interact('prop-save')
  assert.equal(topActivity(g.events)?.id, 'save/prop-save')
  tap(g)
  tap(g)
  assert.equal(g.gold, 22)
  assert.equal(g.i18n.t('map.' + hall), title['zh-CN'])
  const snapshot = JSON.parse(data)
  assert.equal(snapshot.world.room, hall)
  floor.place['zh-CN'] = '东楼'
  floor.pieces.reverse()
  d.pieces[0].x -= 64
  const next = run(d)
  assert.ok(next.restore(snapshot))
  assert.equal(next.i18n.t('map.' + hall), '东楼')
  assert.equal(next.world.has(wire('C')), true)
  assert.ok(!next.world.npcs.some((n) => n.id === 'prop-star'))
  next.world.interact('prop-home')
  // 602 - 44 正落在原宝箱的占地内，自动退到同方向的 602 - 32。
  assert.equal(next.world.hero.x, 570)
  assert.equal(next.world.obstacle(next.world.hero), undefined)
  assert.ok(next.world.interact('prop-watch-prize'))
  assert.equal(next.gold, 41)
  next.world.interact('prop-up')
  next.world.interact('prop-home')
  assert.equal(
    next.world.npcs.some((n) => n.id === 'prop-watch-prize'),
    false,
  )
  assert.deepEqual(g.diagnostics.issues, [])
  assert.deepEqual(next.diagnostics.issues, [])
  g.dispose()
  next.dispose()
})
test('分享前检查每间屋的译文。单语网页和独立工程只保留所选语言的地名和提示', () => {
  const d = house(),
    page = d.rooms[0]
  d.multilingual = true
  page.place.en = '{unsafe}'
  assert.deepEqual(issue(d), { locale: 'en', room: hall, key: 'room.place', reason: 'braces' })
  page.place.en = 'secret location'
  page.pieces[0].text.ja = 'secret message'
  d.multilingual = false
  const kit = {
    files: {
      'src/page.html':
        '<html lang="zh-CN"><title>Demo</title>ULTRA_FONT<!-- NOTICES --><!-- SCRIPT --></html>',
      'vendor/NOTICES.txt': 'license',
    },
    font: 'cGl4ZWw=',
    tgz: 'dGFy',
    library: 'ultra.tgz',
    script: '/* compiled */',
  }
  const html = gamePage(d, kit)
  const packed = strFromU8(unzipSync(new Uint8Array(gameArchive(d, kit)))['src/draft.json'])
  assert.doesNotMatch(html, /secret/)
  assert.doesNotMatch(packed, /secret/)
  assert.equal(importFile(html).rooms[0].place['zh-CN'], '二楼')
  assert.deepEqual(importFile(html), importFile(packed))
  assert.equal(d.rooms[0].place.en, 'secret location')
})

test('门的开合、条件取反与独立外观通道分别取值。门洞的判定始终交给通行设置', async () => {
  const { fixturePose } = await import('../src/maker/project/receipt.ts')
  const d = house()
  d.pieces[0].route.require = 'A'
  d.pieces[0].route.unless = true
  const g = run(d)
  const active = () =>
    fixturePose(
      g.world,
      g.world.npcs.find((n) => n.id === 'prop-up'),
    ).active
  assert.equal(active(), true)
  g.world.record({ set: wire('A') })
  assert.equal(active(), false)
  g.dispose()
  d.pieces[0].pose = 'B'
  const other = run(d)
  const npc = other.world.npcs.find((n) => n.id === 'prop-up')
  assert.equal(fixturePose(other.world, npc).active, false)
  assert.equal(npc.passable, false)
  other.world.record({ set: wire('B') })
  assert.equal(fixturePose(other.world, npc).active, true)
  other.dispose()
})

test('落脚距离与矩形偏移独立。障碍从右侧开始，贴边通行。旧稿仍用44像素', () => {
  const d = house()
  d.pieces[0].route.stride = 88
  const p = d.rooms[0].pieces[0]
  p.body = { x: 12, y: -15, w: 46, h: 28 }
  const copy = readDraft(d)
  p.body.x = -99
  const g = run(copy)
  const w = g.world
  assert.ok(w.interact('prop-up'))
  assert.equal(w.hero.x, 216)
  assert.equal(w.obstacle({ x: 128, y: 330 }), undefined)
  assert.equal(w.obstacle({ x: 176, y: 330 })?.id, 'prop-home')
  assert.equal(w.obstacle({ x: 193, y: 330 }), undefined)
  assert.ok(w.interact('prop-home'))
  assert.equal(w.hero.x, 622)
  g.dispose()
})
test('不能拖入出生点、自定义非法边界或伪造传送距离', () => {
  const d = house(),
    p = d.pieces[0]
  p.body = { x: d.map.spawn.x - p.x - 2, y: d.map.spawn.y - p.y - 2, w: 12, h: 12 }
  assert.throws(() => readDraft(d), /position/)
  p.solid = false
  assert.doesNotThrow(() => readDraft(d))
  p.body.w = 0
  assert.throws(() => readDraft(d), /body.w/)
  delete p.body
  p.route.stride = NaN
  assert.throws(() => readDraft(d), /stride/)
})
