/** @file 读档必须发生在模拟和事件回调之后。测试使用真实 Game.step 和存档检查。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, topActivity } from '../src/engine/index.ts'
import { titleScreen, titlePanel, playerMessages, StoryProfile } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'

function setup(t, mode = 'start') {
  const game = new Game(project)
  t.after(() => game.dispose())
  game.i18n.add(playerMessages)
  let reads = 0,
    loads = 0,
    restarts = 0
  const original = game.save()
  const raw = new Map([[2, JSON.stringify(original)]])
  const files = {
    slots: 4,
    read: (i) => {
      reads++
      return raw.get(i) ?? null
    },
    write: (i, v) => raw.set(i, v),
  }
  const profile = new StoryProfile(project.id, { storage: null, files })
  game.checkpoints.connect(profile.files)
  game.world.record({ set: 'now' })
  const player = {
    mode: 'world',
    game,
    restore: (v) => {
      loads++
      return game.restore(v)
    },
    reset: () => {
      restarts++
      game.dispose()
    },
  }
  const active = titleScreen(player, { profile, mode, sound: false })
  const input = (key, pointer) => game.step(1 / 60, new Set(), new Set(key ? [key] : []), pointer)
  return {
    game,
    active,
    profile,
    player,
    raw,
    original,
    reads: () => reads,
    loads: () => loads,
    restarts: () => restarts,
    input,
  }
}

test('标题页阻止底层推进。空处触摸无效，移动、开子页和关闭不泄漏按键', (t) => {
  const { game, input, active } = setup(t)
  const before = game.save(),
    time = game.events.clock.time
  for (let i = 0; i < 90; i++) input()
  assert.deepEqual(game.save(), before)
  assert.equal(game.events.clock.time, time)
  assert.ok(active.elapsed > 1)
  input('ok', { x: 721, y: 251 })
  assert.equal(topActivity(game.events), active)
  input('ok', { x: 130, y: 263 })
  assert.equal(titlePanel(active).page, 'user:title/options')
  input('back')
  input('ok', { x: 130, y: 182 })
  assert.equal(topActivity(game.events), undefined)
  assert.equal(titlePanel(active), undefined)
  assert.deepEqual(game.save(), before)
})
test('按键读档退出事件栈后执行一次。只有成功时切换档位与活动，连续输入不会并发', async (t) => {
  const { game, input, active, profile, loads, original } = setup(t)
  game.scope.on('activity:input', () => {})
  input('down')
  input('ok')
  input('up')
  assert.equal(titlePanel(active).items[0].key, 'file/3')
  input('up')
  input('ok')
  input('ok')
  assert.equal(loads(), 0)
  assert.equal(profile.slot, 0)
  await Promise.resolve()
  assert.equal(loads(), 1)
  assert.equal(profile.slot, 2)
  assert.equal(active.scope.disposed, true)
  assert.deepEqual(game.save(), original)
})
test('标题页关闭后已排队的请求失效。读档失败保留旧世界和清晰反馈', async (t) => {
  for (const leave of [true, false]) {
    const { game, input, active, loads, profile, raw, original } = setup(t)
    input('down')
    input('ok')
    input('down')
    input('down')
    raw.set(2, JSON.stringify({ ...original, world: { ...original.world, room: 'removed' } }))
    input('ok')
    if (leave) active.cancel()
    await Promise.resolve()
    assert.equal(loads(), leave ? 0 : 1)
    assert.ok(game.world.has('now'))
    assert.equal(profile.slot, 0)
    if (!leave) assert.equal(titlePanel(active).notice, '@title.bad')
  }
})
test('开启活动可被拒绝，禁用文件页和重开确认不会直接抹去进度', async (t) => {
  const { game, input, player, active, restarts } = setup(t, 'menu')
  game.scope.on('activity:before', (e) => e.cancel(), { once: true })
  assert.ok(titleScreen(player, { sound: false }).scope.disposed)
  input('up')
  input('ok')
  assert.equal(titlePanel(active).page, 'user:title/confirm')
  input('ok')
  assert.equal(restarts(), 0)
  input('ok')
  input('down')
  input('ok')
  assert.equal(restarts(), 0)
  await Promise.resolve()
  assert.equal(restarts(), 1)
})
test('确认前隐藏旧焦点时，不提交补位的相邻选项', (t) => {
  const { game, active, input } = setup(t)
  game.panels.patch((b) => ({ ...b, items: b.items.slice(1) }))
  input('ok')
  assert.equal(titlePanel(active).page, 'user:title')
  assert.equal(titlePanel(active).items[0].key, 'continue')
})
import { coversScene, present } from '../src/player/index.ts'
test('只有最上层声明整屏遮盖时才跳过底层绘制，透明子层和离场都恢复原规则', (t) => {
  const { game, active } = setup(t)
  assert.equal(coversScene(game.events), true)
  const child = present(game.scope, { id: 'over', draw() {} })
  assert.equal(coversScene(game.events), false)
  child.cancel()
  assert.equal(coversScene(game.events), true)
  active.cancel()
  assert.equal(coversScene(game.events), false)
})
import { titlePreview, layers } from '../src/player/index.ts'
test('标题预览不安装输入或替换活动。可任意采样时间，关闭后不再执行图层', (t) => {
  const { game, active } = setup(t)
  let draws = []
  layers.title.wrap(game.scope, ({ time }) => {
    draws.push(time)
  })
  const preview = titlePreview(game)
  const c = { save() {}, restore() {} }
  preview.draw(c, 2)
  preview.draw(c, 0.5)
  preview.dispose()
  preview.draw(c, 3)
  assert.equal(topActivity(game.events), active)
  assert.deepEqual(draws, [2, 0.5])
})

test('扩展文件页的第二屏可用指针翻到。反向跨组只触发目标行，调节不会意外翻页', (t) => {
  const { game, active, input } = setup(t, 'load')
  const focus = [],
    acts = []
  game.scope.on('panel:focus', (e) => focus.push(e.target))
  game.panels.patch((base, { page }) =>
    page !== 'user:title/files'
      ? base
      : {
          ...base,
          items: [
            ...base.items,
            { key: 'share', label: '投递', accept: () => acts.push('plain') },
            {
              key: 'speed',
              label: '速度',
              meta: '1×',
              adjustable: true,
              accept: ({ step }) => acts.push(step),
            },
          ],
        },
  )
  const key = () => {
    const v = titlePanel(active)
    return v.items[v.index].key
  }
  assert.equal(key(), 'file/0')
  input('ok', { x: 700, y: 391 })
  assert.equal(key(), 'speed')
  input('left')
  input('ok', { x: 606, y: 216 })
  assert.deepEqual(acts, [-1, 1])
  input('ok', { x: 700, y: 391 })
  assert.equal(key(), 'file/3')
  input('left')
  assert.equal(key(), 'speed')
  input('ok', { x: 580, y: 391 })
  assert.equal(key(), 'file/0')
  assert.deepEqual(focus, ['speed', 'file/3', 'speed', 'file/0'])
})
test('设置插件可增设普通按钮。箭头用于翻页，只有确认才能执行普通按钮', (t) => {
  const { game, active, input } = setup(t)
  const acts = []
  game.panels.patch((base, { page }) =>
    page !== 'user:title/options'
      ? base
      : {
          ...base,
          items: [
            ...base.items,
            ...['a', 'b', 'c'].map((key) => ({ key, label: key, accept: () => acts.push(key) })),
          ],
        },
  )
  input('down')
  input('down')
  input('ok')
  input('ok', { x: 700, y: 388 })
  const selected = () => {
    const panel = titlePanel(active)
    return panel.items[panel.index]
  }
  assert.equal(titlePanel(active).index, 4)
  // 单语言作品中，第二页的第一项现在是可调整的闪烁偏好。
  assert.equal(selected().key, 'flashes')
  input('right')
  assert.equal(selected().meta, '@title.visual.reduced')
  input('down')
  assert.equal(selected().key, 'a')
  input('right')
  assert.deepEqual(acts, [])
  assert.equal(titlePanel(active).index, 1)
  input('up')
  input('up')
  assert.equal(selected().key, 'c')
  input('ok')
  assert.deepEqual(acts, ['c'])
})
