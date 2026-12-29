/** @file 从纸面时间表进入实战，并把七套手写操作重新送入训练模拟。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, WaveRun } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { fresh, preset } from '../src/maker/defaults.ts'
import { demonstration, original } from '../src/maker/example.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { modes, readDraft, languages } from '../src/maker/project/draft.ts'

test('每个起始图样有真实无伤操作，三语编译且回放可复现', () => {
  for (const mode of modes) {
    const d = fresh()
    d.multilingual = true
    const s = preset(mode)
    d.waves = [s]
    const p = makeGame(readDraft(d))
    assertProject(p, { player: true, catalogs: { player: playerMessages }, languages, simulate: 16 })
    assert.ok(original(s))
    const tape = demonstration(p, 0)
    const replay = WaveRun.replay(p, tape)
    const events = []
    let charged = false
    while (!replay.done) {
      replay.step()
      charged ||= replay.arena.soul.powers.rounds.some((r) => r.power === 4)
      events.push(...replay.arena.contacts.map((c) => c.kind))
    }
    assert.equal(replay.verified, true)
    assert.equal(replay.hits, 0)
    assert.ok(replay.arena.emitted >= 8)
    const expected = { free: 'graze', guard: 'guard', light: 'purify', shot: 'break', dash: 'parry' }[
      mode
    ]
    if (expected) assert.ok(events.includes(expected), mode)
    if (mode === 'shot') assert.ok(charged)
    if (mode === 'gravity') assert.ok(replay.result.jumps >= 3)
    assert.equal(replay.arena.mode, mode)
    s.speed++
    assert.ok(!original(s))
  }
})

test('导入只接受声明的数据，不复用原始引用或其他作品的存档', () => {
  const a = fresh(),
    b = fresh()
  assert.notEqual(a.id, b.id)
  const d = readDraft({ ...a, extra: true })
  d.lines.en.title = 'test'
  d.waves[0].columns[1] = '........'
  assert.notDeepEqual(a.waves, d.waves)
  assert.notEqual(a.lines.en.title, d.lines.en.title)
  assert.ok(!('extra' in d))
  assert.ok(!new Game(makeGame(b)).restore(new Game(makeGame(a)).save()))
  for (const change of [
    { format: 'ultra.pier/2' },
    { locale: 'nl' },
    { id: 'pier-any' },
    { hp: 1 },
    { voice: 8 },
    { waves: [] },
    { waves: Array(5).fill(a.waves[0]) },
    { lines: { ...a.lines, ja: { ...a.lines.ja, title: 'a'.repeat(33) } } },
    { lines: { ...a.lines, en: { ...a.lines.en, hello: 'broken\0' } } },
    ...[
      { columns: ['o'] },
      { speed: NaN },
      { damage: 1.5 },
      { beat: 0 },
      { mode: 'x' },
      { tilt: 16 },
      { columns: Array(8).fill('.......?') },
    ].map((details) => ({ waves: [{ ...a.waves[0], ...details }] })),
  ])
    assert.throws(() => readDraft({ ...a, ...change }), RangeError)
})
test('语言范围、选项、和平和击败分支，以及波次和菜单由作者配置', () => {
  for (const tag of languages) {
    const d = fresh(tag)
    d.lines[tag].hello = '✦'
    d.menu = 'attack'
    d.waves = [preset('guard'), preset('rail')]
    d.mercy = 32
    const p = makeGame(readDraft(d))
    assert.deepEqual(Object.keys(p.locales), [tag])
    const game = new Game(p)
    const world = game.world
    const ok = new Set(['ok'])
    world.step(1 / 60, ok, ok)
    assert.equal(world.dialogue.text, '✦')
    assert.equal(world.dialogue.voice, d.voice)
    assert.equal(world.dialogue.choices.length, 2)
    const spec = p.encounters.dusk
    assert.deepEqual(
      spec.enemies[0].acts.map((a) => a.mercy),
      [32, 68],
    )
    assert.equal(spec.menu({ time: 1, stage: 'command', round: 0 }).hazards.length, 1)
    for (let round = 0; round < 6; round++) assert.equal(spec.strategy({ round }).wave, round % 2)
    for (const flag of ['safe', 'quiet']) {
      const other = new Game(p)
      const restart = other.save()
      restart.world.flags.push('done', flag)
      assert.ok(other.restore(restart))
      other.world.step(1 / 60, ok, ok)
      assert.equal(other.world.dialogue.text, d.lines[tag][flag])
    }
  }
})
