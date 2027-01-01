/** @file 覆盖地图摆件的实战生命周期，测试不依赖 DOM。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, topActivity } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { History } from '../src/maker/editor/history.ts'
import { Trials } from '../src/maker/editor/trial.ts'
import { fresh } from '../src/maker/defaults.ts'
import { gamePage, importFile, issue } from '../src/maker/files.ts'
import { languages, readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newPiece, maxPieces } from '../src/maker/project/pieces.ts'
import { fixturePose } from '../src/maker/project/receipt.ts'
import { fixture, wire, opened, prize } from '../src/maker/project/fixtures.ts'

const off = new Set(),
  ok = new Set(['ok'])
const tap = (g) => g.step(1 / 60, off, ok)
const has = (g, id) => g.world.npcs.some((n) => n.id === id)
const projectId = fresh().id
const field = (...pieces) => ({ ...fresh(), id: projectId, multilingual: true, pieces })
const prop = (act, x = 125, params = {}) => ({ ...newPiece('prop-' + x, { x, y: 328 }, act), ...params })
const setup = (...pieces) => new Game(makeGame(readDraft(field(...pieces))))

test('重叠的随从不抢门的确认键，提示可锁定屏幕偏移且不改变选中半径', () => {
  const npc = prop('talk', 278, { priority: -4, solid: false, reach: 60 })
  const door = prop('door', 251, { solid: false, reach: 40, prompt: { x: -73, y: 16 } })
  const d = field(npc, door)
  d.map.guide = false
  const g = new Game(makeGame(readDraft(d)))
  assert.equal(g.world.nearby?.id, door.id)
  assert.deepEqual(g.world.nearby.interaction, { enabled: true, reach: 40, promptX: -73, promptY: 16 })
  for (const patch of [{ priority: 10000 }, { priority: null }, { prompt: { x: 3, y: 1.5 } }]) {
    assert.throws(() => readDraft(field({ ...door, ...patch })), /priority|prompt/)
  }
  for (let i = 0; i < 6; i++) g.step(1 / 60, new Set(['right']), off)
  assert.equal(g.world.nearby?.id, npc.id)
  g.dispose()
})
test('仅事件触发的拾取物无按键和接触入口，脚本仍能调用完整的领取流程', () => {
  const gift = prop('take', 272, { amount: 19, reach: 56, sensor: 'event', solid: false })
  const g = setup(gift)
  for (let i = 0; i < 12; i++) g.step(1 / 60, new Set(['left']), off)
  assert.notEqual(g.world.nearby?.id, gift.id)
  tap(g)
  assert.equal(g.gold, 0)
  assert.ok(g.world.interact(gift.id))
  assert.equal(g.gold, 19)
  assert.ok(!has(g, gift.id))
})

test('碰触拾取只记一次，脚本拦截时物品和通道不变。改外观并换位置后仍能读档', () => {
  const gift = prop('take', 218, { amount: 18, write: 'on' })
  const sign = prop('talk', 498, { show: 'on' })
  const d = field(gift, sign)
  const game = new Game(makeGame(d))
  game.events.on('pickup:before', (e) => e.cancel(), { once: true })
  assert.ok(game.world.interact(gift.id))
  assert.ok(has(game, gift.id))
  assert.ok(!has(game, sign.id))
  assert.equal(game.gold, 0)
  game.events.on('pickup:before', (e) => {
    e.data.reward.gold += 2
  })
  const left = new Set(['left'])
  for (let i = 0; i < 35; i++) game.step(1 / 60, left, off)
  assert.equal(game.gold, 20)
  assert.ok(!has(game, gift.id))
  assert.ok(has(game, sign.id))
  const save = game.save()
  d.pieces = [sign, { ...gift, icon: 'lamp', x: 694 }]
  const after = new Game(makeGame(readDraft(d)))
  assert.ok(after.restore(save))
  assert.equal(after.gold, 20)
  assert.equal(after.world.interact(gift.id), false)
  assert.ok(has(after, sign.id))
  game.dispose()
  after.dispose()
})

test('打开宝箱到领取之间可以存档。旧掉落的类型与数量不被新稿改变，不重复发放', () => {
  const chest = prop('drop', 420, { gift: 'tea', amount: 4, write: 'on', channel: 'C' })
  const g = setup(chest)
  const drop = prize(chest.id)
  const seed = g.events.dice.state
  g.events.on('drop:before', (e) => e.cancel(), { once: true })
  g.world.interact(chest.id)
  assert.equal(seed, g.events.dice.state)
  assert.ok(!has(g, drop) && !g.world.has(opened(chest.id)))
  assert.ok(!g.world.has(wire('C')))
  g.world.interact(chest.id)
  assert.ok(has(g, drop) && g.world.has(opened(chest.id)))
  assert.ok(g.world.has(wire('C')))
  const snapshot = g.save()
  const next = setup({ ...chest, gift: 'gold', amount: 20 })
  assert.ok(next.restore(snapshot))
  const tea = next.bag[0].count
  assert.ok(next.world.interact(drop))
  assert.equal(next.gold, 0)
  assert.equal(next.bag[0].count, tea + 4)
  assert.ok(!has(next, drop))
  const after = next.save()
  assert.ok(next.restore(after))
  next.world.interact(chest.id)
  assert.ok(!has(next, drop))
  assert.equal(next.bag[0].count, tea + 4)
  assert.deepEqual(next.diagnostics.issues, [])
  g.dispose()
  next.dispose()
})

test('抽到空奖也标记为已开。拦截投放位置后仍可重试', () => {
  const chest = prop('drop', 404, { chance: 0 })
  const g = setup(chest)
  g.events.on(
    'drop:before',
    ({ data }) => {
      data.at = { x: -99, y: 5 }
    },
    { once: true },
  )
  g.world.interact(chest.id)
  assert.equal(g.world.has(opened(chest.id)), false)
  const reports = []
  g.events.on('drop:result', (e) => reports.push(e.data.result))
  for (let i = 0; i < 3; i++) g.world.interact(chest.id)
  assert.equal(g.world.has(opened(chest.id)), true)
  assert.deepEqual(reports, ['empty'])
  assert.ok(!has(g, prize(chest.id)))
  g.dispose()
})

test('任意外形可收发不同通道，拦截 npc:before 阻止开关。告示读完才触发，碰撞同步', () => {
  const handle = prop('switch', 92, { icon: 'lamp' })
  const gate = prop('idle', 450)
  const msg = prop('talk', 512, { show: 'on', write: 'on', channel: 'B' })
  const item = prop('take', 605, { show: 'on', watch: 'B' })
  msg.text['zh-CN'] = '闸门打开了。'
  const g = setup(gate, handle, msg, item)
  const w = g.world
  assert.ok(w.obstacle(gate))
  assert.ok(!has(g, msg.id) && !has(g, item.id))
  g.events.on('npc:before', (e) => e.cancel(), { once: true })
  assert.ok(!w.interact(handle.id))
  assert.ok(w.obstacle(gate))
  for (let i = 0; i < 3; i++) w.interact(handle.id)
  assert.ok(!w.obstacle(gate))
  assert.ok(has(g, msg.id))
  assert.ok(w.interact(msg.id))
  assert.equal(w.dialogue.text, msg.text['zh-CN'])
  assert.ok(!has(g, item.id))
  tap(g)
  assert.ok(has(g, item.id))
  w.interact(handle.id)
  assert.ok(w.obstacle(gate))
  assert.ok(!has(g, msg.id))
  assert.ok(has(g, item.id))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('存档点打开正式槽位，确认和读档恢复拾取、角色状态及剧情通道', () => {
  const gift = prop('take', 150)
  const lamp = prop('save', 450, { write: 'on', channel: 'D' })
  const g = setup(gift, lamp)
  let slot = null
  g.checkpoints.connect({
    slots: 1,
    read: () => slot,
    write: (_, s) => {
      slot = s
    },
  })
  const save = g.save()
  save.hp[0] = 4
  assert.ok(g.restore(save))
  g.world.interact(gift.id)
  assert.ok(g.world.interact(lamp.id))
  assert.equal(topActivity(g.events)?.id, 'save/' + lamp.id)
  assert.equal(g.party[0].hp, g.party[0].maxHp)
  tap(g)
  assert.equal(g.checkpoints.inspect(0).state, 'ready')
  tap(g)
  assert.equal(topActivity(g.events), undefined)
  const other = setup(gift, lamp)
  assert.ok(other.restore(JSON.parse(slot)))
  assert.equal(other.gold, 7)
  assert.ok(!has(other, gift.id))
  assert.ok(other.world.has(wire('D')))
  assert.deepEqual(other.diagnostics.issues, [])
  g.dispose()
  other.dispose()
})

test('条件控制显示、占地和交互。故事、声线、签名与三语默认词条可一起校验', () => {
  const book = field(
    prop('talk', 450, { show: 'before' }),
    prop('talk', 115, { show: 'quiet' }),
    prop('drop', 560, { show: 'safe' }),
    prop('save', 200, { show: 'done' }),
  )
  const project = makeGame(readDraft(book))
  assertProject(project, { player: true, catalogs: { player: playerMessages }, languages, simulate: 16 })
  const g = new Game(project)
  assert.equal(fixture(book.pieces[0]).interaction.enabled, true)
  assert.equal(fixture(prop('idle')).interaction.enabled, false)
  const ids = () => g.world.npcs.map((n) => n.id).filter((id) => id.startsWith('prop-'))
  assert.deepEqual(ids(), ['prop-450'])
  g.world.record({ set: 'done' })
  g.world.record({ set: 'safe' })
  assert.deepEqual(ids(), ['prop-560', 'prop-200'])
  g.world.record({ set: 'quiet', clear: 'safe' })
  assert.deepEqual(ids(), ['prop-115', 'prop-200'])
  g.dispose()
})

test('物件导入逐项校验。出现条件、通道和 ID 只接受声明值，出发点不允许被实心物体覆盖', () => {
  const base = prop('switch', 400)
  for (const [key, value] of Object.entries({
    id: '__proto__',
    act: 'eval',
    gift: 'url',
    watch: 'Q',
    channel: 2,
    show: 'ghost',
    write: 'run',
    sensor: 'test',
    reach: Infinity,
    chance: 101,
    amount: -3,
    solid: 'no',
    x: 32,
    y: 460,
    icon: 'other',
    text: null,
    landing: { dx: 0, dy: 0, route: true, clear: true, radius: -1 },
    label: { 'zh-CN': '看', en: 'line\nnew', ja: '' },
  })) {
    assert.throws(() => readDraft(field({ ...base, [key]: value })), new RegExp('pieces.0.' + key))
  }
  assert.throws(() => readDraft(field({ ...base, ...fresh().map.spawn })), /position/)
  assert.throws(() => readDraft(field(base, base)), /pieces.1.id/)
  assert.throws(() => readDraft(field(...Array(maxPieces + 1).fill(base))), /pieces/)
  assert.ok(!readDraft(field()).pieces)
})

test('单语分享清除其他语言的物件稿，保留可编辑的源文件', () => {
  const p = prop('talk')
  p.label = { 'zh-CN': '读告示', en: 'Private name', ja: '' }
  p.text = { 'zh-CN': '别碰那盏灯。', en: 'Secret line', ja: '{test}' }
  const d = field(p)
  assert.deepEqual(issue(d), { locale: 'ja', key: 'piece.text', reason: 'braces' })
  d.multilingual = false
  const html = gamePage(d, {
    files: { 'src/page.html': '<body><!-- SCRIPT --></body>', 'vendor/NOTICES.txt': '' },
    font: '',
    script: '',
  })
  assert.ok(!html.includes('Secret line'))
  assert.ok(!html.includes('Private name'))
  assert.deepEqual(importFile(html).pieces[0].label, { 'zh-CN': '读告示', en: '', ja: '' })
  assert.equal(d.pieces[0].text.en, 'Secret line')
  assert.deepEqual(importFile(html).pieces[0].text, { 'zh-CN': p.text['zh-CN'], en: '', ja: '' })
})

test('动作时钟与剧情进度独立。开箱后未拾取时读档保留掉落，镜头直接展示打开状态', () => {
  const p = prop('drop', 428)
  const l = prop('switch', 526)
  const g = setup(p, l)
  const pose = (piece) =>
    fixturePose(
      g.world,
      g.world.npcs.find((n) => n.id === piece.id),
    )
  assert.deepEqual(pose(p), { active: false, changed: undefined })
  assert.ok(g.world.interact(p.id))
  assert.deepEqual(pose(p), { active: true, changed: 0 })
  for (let i = 0; i < 6; i++) g.step(1 / 60, off, off)
  assert.ok(Math.abs(pose(p).changed - 0.1) < 1e-6)
  assert.ok(g.world.interact(l.id))
  assert.deepEqual(pose(l), { active: true, changed: 0 })
  const snapshot = g.save()
  assert.ok(g.restore(snapshot))
  assert.deepEqual(pose(p), { active: true, changed: undefined })
  assert.deepEqual(pose(l), { active: true, changed: undefined })
  g.world.interact(p.id)
  assert.deepEqual(pose(p), { active: true, changed: undefined })
  assert.equal(g.world.npcs.filter((n) => n.id === prize(p.id)).length, 1)
  g.world.interact(l.id)
  assert.deepEqual(pose(l), { active: false, changed: 0 })
  for (let i = 0; i < 30; i++) g.step(1 / 60, off, off)
  assert.deepEqual(pose(l), { active: false, changed: undefined })
  g.dispose()
})

test('试玩档随撤销和重做恢复，不跨越版本或同名草稿，不进入下载文件', () => {
  const trials = new Trials()
  const lamp = prop('save', 194)
  const h = new History(field(lamp))
  const game = new Game(makeGame(h.draft))
  const slot = trials.store(h.draft)
  assert.equal(slot.read(0), null)
  game.checkpoints.connect(slot, game.world.scene)
  game.world.interact(lamp.id)
  tap(game)
  tap(game)
  const save = slot.read(0)
  assert.ok(save)
  assert.ok(trials.has(h.draft))
  const copy = readDraft(h.draft)
  assert.ok(!trials.has(copy))
  h.edit((d) => {
    d.pieces[0].x++
  })
  assert.ok(!trials.has(h.draft))
  assert.ok(h.move(false))
  assert.equal(trials.store(h.draft).read(0), save)
  assert.deepEqual(h.draft, copy)
  assert.ok(h.move(true))
  assert.equal(trials.store(h.draft).read(0), null)
  game.dispose()
})

test('外形和可见性分别读取通道。替换外形时保留原来的碰撞与互动目标', () => {
  const sign = prop('talk', 411, {
    icon: 'flower',
    pose: 'H',
    show: 'off',
    watch: 'C',
    write: 'on',
    channel: 'B',
  })
  const lever = prop('switch', 510, { channel: 'H' })
  const g = setup(lever, sign)
  const current = () => g.world.npcs.find((p) => p.id === sign.id)
  assert.ok(!current().passable)
  assert.equal(fixturePose(g.world, current()).active, false)
  g.world.interact(lever.id)
  assert.equal(fixturePose(g.world, current()).active, true)
  assert.ok(g.world.interact(sign.id))
  assert.ok(g.world.dialogue)
  tap(g)
  assert.equal(g.world.has(wire('B')), true)
  g.world.record({ set: wire('C') })
  assert.ok(!current())
  g.world.record({ clear: wire('C') })
  assert.equal(fixturePose(g.world, current()).active, true)
  assert.throws(() => setup({ ...sign, pose: 'Z' }), /pieces.0.pose/)
  g.dispose()
})
