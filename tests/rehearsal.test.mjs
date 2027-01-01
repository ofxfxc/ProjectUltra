/** @file 用发布给玩家的同一份 ESM 测试标题、独立弹幕、回放接手和作用域。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, topActivity, practiceCount, WaveRun } from '../src/engine/index.ts'
import { pluginKit, titleScreen, titlePanel, playerMessages } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'
import rehearsal from '../addons/rehearsal.mjs'

function rehearsalMenu(t) {
  const game = new Game({ ...project, encounters: { warden: project.encounters.warden } })
  t.after(() => game.dispose())
  game.i18n.add(playerMessages)
  const mod = rehearsal(pluginKit())
  game.plugins.install(mod)
  const entry = titleScreen({ mode: 'world', game }, { sound: false })
  const log = []
  game.scope.on('user:rehearsal', ({ data }) => log.push(data))
  const click = (...names) => {
    for (const k of names) {
      const actions = new Set(k ? [k] : [])
      game.step(1 / 60, actions, actions)
    }
  }
  function idle(n) {
    for (let i = 0; i < n; i++) click('')
  }
  const page = () => titlePanel(entry)
  const select = (key) => {
    const v = page(),
      i = v.items.findIndex((x) => x.key === key)
    assert.ok(i >= 0, key)
    let steps = (i - v.index + v.items.length) % v.items.length
    while (steps-- > 0) click('down')
    click('ok')
  }
  select('rehearsal')
  assert.equal(page().items.length, practiceCount(project.encounters.warden))
  select('study/0')
  const finish = () => {
    const n = log.length
    for (let i = 0; i < 2400 && log.length === n; i++) idle(1)
    assert.equal(log.at(-1)?.kind, 'finish', JSON.stringify(game.diagnostics.issues))
    return log.at(-1)
  }
  return { game, click, select, entry, page, mod, log, idle, finish }
}

test('半速练习保留两步间的短按。首场、复播、交接均在副本中，返回保留原焦点和进度', (t) => {
  const { game, click, select, entry, page, log, idle, finish } = rehearsalMenu(t)
  const before = game.save()
  click('down', 'left', 'left')
  assert.equal(page().items[1].meta, '0.5×')
  assert.ok(page().items[2].disabled)
  select('begin')
  assert.equal(topActivity(game.events).id, 'rehearsal')
  assert.equal(log[0].speed, 0.5)
  idle(46)
  click('right')
  const record = finish()
  assert.ok(record.frames > 30 && !record.replay)
  const sample = new WaveRun(game.project, 'warden', 0)
  sample.step(new Set(['right']))
  while (!sample.done) sample.step()
  assert.deepEqual(record.result, sample.result)
  sample.dispose()
  idle(18)
  click('back')
  const replay = finish()
  assert.ok(replay.replay && replay.verified)
  assert.deepEqual(replay.result, record.result)
  idle(18)
  click('back')
  idle(81)
  click('ok')
  const resume = log.at(-1)
  assert.ok(resume.frames > 0 && resume.frames < record.frames)
  assert.equal(resume.kind, 'takeover')
  click('left')
  const resumed = finish()
  assert.equal(resumed.replay, false)
  click('menu')
  assert.equal(topActivity(game.events), entry)
  assert.equal(page().items[page().index].key, 'begin')
  assert.equal(page().items[2].disabled, false)
  assert.deepEqual(game.save(), before)
  assert.deepEqual(game.diagnostics.issues, [])
})
test('可以否决启动。卸掉插件、关闭标题或中途读档都会释放独立演练，不会残留事件', (t) => {
  for (const action of ['unload', 'cancel', 'restore']) {
    const { game, click, select, entry, mod, log, idle } = rehearsalMenu(t)
    game.scope.on('activity:before', (e) => e.cancel(), { once: true })
    select('begin')
    assert.equal(topActivity(game.events), entry)
    assert.deepEqual(log, [])
    click('ok')
    const run = topActivity(game.events)
    assert.equal(run.id, 'rehearsal')
    idle(57)
    if (action === 'unload') {
      assert.ok(game.plugins.uninstall(mod.id))
      assert.equal(topActivity(game.events), entry)
      click('back', 'back')
      assert.ok(!titlePanel(entry).items.some((r) => r.key === 'rehearsal'))
    } else if (action === 'cancel') entry.cancel()
    else assert.ok(game.restore(game.save()))
    assert.ok(run.scope.disposed)
    assert.deepEqual(
      log.map((s) => s.kind),
      ['start'],
    )
    assert.deepEqual(game.diagnostics.issues, [])
  }
})
