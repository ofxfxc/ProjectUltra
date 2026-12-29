/** @file 教程下载件走与编辑器相同的读取路径，两轮和平解法和主动追击都靠逐帧输入完成。 */
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, WaveRun } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { importFile, issue } from '../src/maker/files.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { demonstration, original } from '../src/maker/example.ts'
import { languages } from '../src/maker/project/draft.ts'

function load(name) {
  return importFile(readFileSync(new URL('../docs/lesson/' + name + '.json', import.meta.url), 'utf8'))
}

const lesson = load('Lesson')
const story = load('NightShift')

test('视频练习稿与三语短篇能独立发布，举盾示范在第 133 帧可以接手', () => {
  assert.notEqual(lesson.id, story.id)
  assert.deepEqual(
    lesson.waves.map((w) => w.mode),
    ['free', 'free', 'guard'],
  )
  assert.ok(lesson.waves[1].columns.some((c) => c.includes('+')))
  assert.deepEqual(
    story.waves.map((w) => w.mode),
    ['free', 'guard', 'shot', 'light'],
  )
  for (const d of [lesson, story]) {
    assert.equal(issue(d), undefined)
    const p = makeGame(d)
    const tags = d === lesson ? ['zh-CN'] : languages
    assert.deepEqual(Object.keys(p.locales), tags)
    assertProject(p, {
      player: true,
      catalogs: { player: playerMessages },
      languages: tags,
      simulate: 16,
    })
    const index = d.waves.findIndex((w) => w.mode === 'guard')
    assert.ok(original(d.waves[index]))
    const run = WaveRun.replay(p, demonstration(p, index), 133)
    assert.ok(run.takeOver())
    const left = new Set(['left'])
    let blocked = false
    while (run.frames < 150 && run.step(left))
      blocked ||= run.arena.contacts.some((c) => c.kind === 'guard')
    assert.ok(blocked)
    assert.equal(run.hits, 0)
  }
})

test('同一位置擦过两发。第 233 帧开始移动或保持静止，蓝弹和橙弹的伤害判断相反', () => {
  const right = new Set(['right'])
  const down = new Set(['down'])
  for (const mark of ['b', 'a']) {
    const draft = structuredClone(story)
    const columns = draft.waves[0].columns
    assert.equal(columns[4], '...bb...')
    columns[4] = columns[4].replaceAll('b', mark)
    const p = makeGame(draft)
    const start = new WaveRun(p, 'dusk', 0)
    while (start.frames < 232) assert.ok(start.step())
    assert.deepEqual(
      start.arena.contacts.map((c) => c.kind),
      ['graze', 'graze'],
    )
    for (const moving of [false, true]) {
      const run = WaveRun.replay(p, start.tape(), 232)
      assert.ok(run.takeOver())
      // 第 233 至 247 帧切换移动。第 268 至 272 帧统一下移，排除末列白弹的影响。
      while (!run.done) {
        const n = run.frames
        if (moving && n < 247) run.step(right)
        else if (n >= 267 && n < 272) run.step(down)
        else run.step()
      }
      const dangerous = mark === 'b' ? moving : !moving
      assert.equal(run.hits, dangerous ? 1 : 0)
    }
  }
})

const none = new Set()
function play(locale, peaceful) {
  const g = new Game(makeGame({ ...story, locale }))
  const step = (held = none, pressed = none) => g.step(1 / 60, held, pressed)
  function press(k = 'ok') {
    const keys = new Set([k])
    step(keys, keys)
    step()
  }
  if (peaceful) {
    press()
    assert.equal(g.world.dialogue.text, story.lines[locale].hello)
    press()
  } else {
    for (let i = 0; i < 420 && !g.battle; i++) step()
  }
  assert.equal(g.world.encounter, 'dusk')
  const b = g.battle
  let turns = 0
  while (turns < 4 && b.stage !== 'won') {
    assert.equal(b.stage, 'command')
    const input =
      turns === 0
        ? ['right', 'ok', 'ok', 'ok', 'left', 'ok']
        : ['right', 'ok', 'ok', 'down', 'ok', 'left', 'left', 'ok', 'ok']
    turns++
    for (const key of peaceful ? input : ['ok', 'ok', 'ok', 'ok']) press(key)
    for (let i = 0; i < 240 && b.stage === 'timing'; i++) {
      if (b.timing.time + 1 / 60 >= b.timing.next.at) press()
      else step()
    }
    assert.equal(b.stage, 'log')
    press()
    for (let i = 0; i < 10 && b.stage === 'speech'; i++) press()
    for (let i = 0; i < 700 && b.stage === 'wave'; i++) step()
  }
  assert.equal(b.stage, 'won')
  if (peaceful) assert.equal(turns, 2)
  press()
  if (!g.world.dialogue) press()
  const route = peaceful ? 'safe' : 'quiet'
  assert.equal(g.world.dialogue.text, story.lines[locale][route])
  assert.deepEqual(g.save().world.flags.sort(), ['done', route].sort())
  const fresh = new Game(g.project)
  assert.ok(fresh.restore(JSON.parse(JSON.stringify(g.save()))))
  assert.equal(fresh.world.dialogue.text, story.lines[locale][route])
}
test('《小灯蛾的假条》从对话饶恕或等追兵并击败，三种语言都能读回各自的战后对白', () => {
  for (const locale of languages) for (const peaceful of [true, false]) play(locale, peaceful)
})
