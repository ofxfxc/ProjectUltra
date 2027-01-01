import { test } from 'node:test'
import assert from 'node:assert/strict'
import { I18n } from '../src/engine/index.ts'
import { Extensions, StoryProfile, visualEffects } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'

const prepare = (t) => {
  const ext = new Extensions()
  const tr = new I18n('en', project.locales)
  const game = (role = 'story') => {
    const g = ext.create(project, () => {}, tr, role)
    t.after(() => g.dispose())
    return g
  }
  t.after(() => ext.dispose())
  const mem = new Map()
  const files = { slots: 3, read: (n) => mem.get(n) ?? null, write: (n, s) => mem.set(n, s) }
  const storage = {
    getItem: (key) => mem.get(key) ?? null,
    setItem: (key, value) => mem.set(key, value),
  }
  const changes = []
  return { ext, game, tr, mem, options: { files, storage, mix: (v) => changes.push(v) }, changes }
}
test('改槽只跟踪成功落盘的实际结果。进度、语言与三条独立音量经重开和重新连接保留', (t) => {
  const { ext, game, mem, tr, options, changes } = prepare(t)
  const g = game(),
    p = new StoryProfile(project.id, options)
  const detach = p.connect(ext)
  assert.equal(game('trial').checkpoints.count, 0)
  g.scope.on(
    'checkpoint:before',
    ({ data }) => {
      data.slot = 2
    },
    { once: true },
  )
  assert.equal(g.checkpoints.save('map'), 'saved')
  assert.ok(mem.has(2) && !mem.has(0))
  assert.equal(p.slot, 2)
  g.scope.on('checkpoint:before', (e) => e.cancel(), { once: true })
  assert.equal(g.checkpoints.save('denied', 1), 'cancelled')
  assert.equal(p.slot, 2)
  const original = mem.get(2)
  p.volume('music', 0.3)
  p.volume('voice', -1)
  assert.deepEqual(changes.at(-1), { music: 0.3, effects: 0.86, voice: 0 })
  assert.throws(() => p.volume('other', 1))
  assert.throws(() => p.volume('voice', Infinity))
  assert.throws(() => p.select(3))
  tr.use('ja')
  assert.equal(p.locale, 'ja')
  assert.equal(mem.get(2), original)
  g.dispose()
  const next = game()
  assert.equal(next.checkpoints.selected, 2)
  assert.ok(next.checkpoints.load())
  detach()
  assert.equal(next.checkpoints.count, 0)
  const restored = new StoryProfile(project.id, options)
  assert.equal(restored.slot, 2)
  assert.equal(restored.locale, 'ja')
  assert.equal(restored.remembered, true)
  assert.deepEqual(restored.levels, p.levels)
  assert.equal(new StoryProfile('other', options).slot, 0)
})
test('损坏的偏好、无法使用的存储和削减档位数不删除原始进度', (t) => {
  const { ext, game, mem, options } = prepare(t)
  const profile = new StoryProfile(project.id, options)
  const g = game()
  profile.connect(ext)
  assert.equal(g.checkpoints.save('here', 2), 'saved')
  const small = { ...options, files: { ...options.files, slots: 1 } }
  assert.equal(new StoryProfile(project.id, small).slot, 0)
  const key = Array.from(mem.keys()).find((k) => typeof k === 'string')
  mem.set(key, '{broken')
  assert.equal(new StoryProfile(project.id, small).remembered, false)
  const fail = () => {
    throw Error('denied')
  }
  const f = new StoryProfile(project.id, { ...options, storage: { getItem: fail, setItem: fail } })
  f.volume('voice', 0.2)
  assert.equal(f.levels.voice, 0.2)
  assert.equal(f.remembered, false)
  assert.equal(mem.get(key), '{broken')
  assert.equal(JSON.parse(mem.get(2)).project, project.id)
  assert.throws(() => new StoryProfile('x', { slots: 0 }))
})

test('各模式同读视觉设置，卸载、重连、旧档和无效选项不会污染剧情数据', (t) => {
  const { ext, options, game, mem } = prepare(t)
  const g = game(),
    before = JSON.stringify(g.save())
  const key = 'project-ultra:preferences:' + project.id
  mem.set(key, JSON.stringify({ version: 1, slot: 1, flashes: 'bad', music: 0.3 }))
  const p = new StoryProfile(project.id, options)
  assert.deepEqual(p.visuals, { motion: 'system', flashes: 'system' })
  assert.equal(p.levels.music, 0.3)
  const stop = p.connect(ext)
  const trial = game('trial'),
    practice = game('practice'),
    scratch = game('playtest')
  p.visual('motion', 'full')
  p.visual('flashes', 'reduced')
  const next = new StoryProfile(project.id, options)
  assert.deepEqual(next.visuals, { motion: 'full', flashes: 'reduced' })
  for (const x of [g, trial, practice, scratch])
    assert.deepEqual(visualEffects(x.events, 'arena'), { reduceMotion: false, reduceFlashes: true })
  assert.equal(trial.checkpoints.count, 0)
  assert.throws(() => p.visual('bad', 'full'))
  assert.throws(() => p.visual('flashes', 'anything'))
  assert.equal(JSON.stringify(g.save()), before)
  next.visuals.motion = 'reduced'
  assert.equal(next.visuals.motion, 'full')
  stop()
  assert.equal(visualEffects(g.events, 'arena').reduceFlashes, false)
})
