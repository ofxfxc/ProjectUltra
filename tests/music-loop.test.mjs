/** @file 合成乐谱的运行和编配无需设备即可逐拍验证。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { composeLoop, arrangeLoop, music, disposeAudio, styles } from '../src/player/index.ts'
import { playLoop, advanceLoop } from '../src/player/sound/program.ts'
import { Game } from '../src/engine/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { fresh } from '../src/maker/defaults.ts'

const clock = { bpm: 84, steps: 11, division: 3, repeatFrom: 2 }
const tone = ['triangle', 275, 262, 0.258, 0.2, 0.1, 0.2, 0.015]
test('前奏只奏一次，长时间挂起跨过多个循环也不回放前奏', () => {
  let pos = 0
  for (let i = 0; i < 1600; i++) {
    assert.equal(advanceLoop(0, i, 11, 2), pos)
    assert.equal(pos, i < 2 ? i : 2 + ((i - 2) % 9))
    pos = advanceLoop(pos, 1, 11, 2)
  }
  assert.equal(advanceLoop(0, 500001, 1, 0), 0)
})
test('切换编配沿用相同步号，静音指定声部，其他声部起音和尾音参数不变', () => {
  const original = tone.slice()
  let late
  const song = composeLoop(clock, (at, unit) => {
    assert.equal(unit, 60 / 84 / 3)
    late = at
    at(3, '鼓', tone)
    at(3, '笛', original)
    at(5, '__proto__', tone)
  })
  original[4] = 1
  assert.throws(() => late(1, '外来', tone))
  assert.throws(() => {
    song.lines[3][0].tone[4] = 1
  })
  const half = arrangeLoop(song, { 鼓: 0, 笛: 0.5 })
  assert.equal(half.lines, song.lines)
  assert.equal(song.mix['__proto__'], 1)
  const events = []
  const bus = {
    play(t, n) {
      events.push([t, ...n])
    },
  }
  playLoop(bus, half, 3, 10)
  const quiet = tone.slice()
  quiet[4] /= 2
  assert.deepEqual(events, [[10, ...quiet]])
  playLoop(bus, song, 3, 11)
  assert.deepEqual(events.slice(1), [
    [11, ...tone],
    [11, ...tone],
  ])
  const another = arrangeLoop(half, { 笛: 0.1 })
  assert.equal(another.mix['鼓'], 0)
  for (const mix of [{ missing: 0.2 }, { 鼓: Infinity }, { 鼓: 1.1 }, { 鼓: -1 }])
    assert.throws(() => arrangeLoop(song, mix))
  music(song)
  music(another)
  music('world')
  disposeAudio()
})
test('在首次播放前拒绝无效速度、越界音符和异步写入', () => {
  for (const change of [
    { bpm: 0 },
    { division: 1.5 },
    { steps: 0 },
    { repeatFrom: 11 },
    { steps: 999999 },
  ]) {
    assert.throws(() => composeLoop({ ...clock, ...change }, () => {}))
  }
  for (const params of [
    [-1, 'a', tone],
    [11, 'a', tone],
    [1, '', tone],
    [1, 'a', ...Array(33).fill(tone)],
    [0, 'b', ['noise', 500, 0, 0.1, 0.2]],
    [0, 'c', ['square', 250, 220, 1, NaN]],
    [0, 'f', ['sine', 200, 220, 5, 0.05, 63]],
  ]) {
    assert.throws(() => composeLoop(clock, (at) => at(...params)))
  }
  assert.throws(() =>
    composeLoop(clock, async (at) => {
      await null
      at(1, 'drum', tone)
    }),
  )
})
test('房间和插件可用同一段乐谱切换编配，失效的编配规则恢复下层', () => {
  const game = new Game(makeGame(fresh()))
  const scene = game.world.scene
  const song = composeLoop(clock, (at) => at(0, 'chimes', tone))
  const solo = arrangeLoop(song, { chimes: 0 })
  const resolve = () =>
    styles.score.resolve(game.events, { track: 'world' }, { game, scene: 'world' }).track
  styles.score.patch(scene, () => ({ track: song }))
  const actor = scene.fork()
  styles.score.patch(actor, () => ({ track: solo }))
  assert.equal(resolve(), solo)
  styles.score.patch(actor, () => ({ track: { ...solo } }))
  assert.equal(resolve(), solo)
  assert.equal(game.diagnostics.issues.length, 1)
  actor.dispose()
  assert.equal(resolve(), song)
  game.dispose()
})

test('每首内置曲都能按角色接管声部，循环重用同一份谱', async () => {
  const { tempo, sceneLoop } = await import('../src/player/index.ts')
  assert.equal(Object.keys(tempo).length, 13)
  for (const id of Object.keys(tempo)) {
    const song = sceneLoop(id)
    assert.equal(sceneLoop(id), song)
    const parts = ['air', 'answer', 'bass', 'lead']
    if (id !== 'quiet') parts.push('pulse')
    assert.deepEqual(Object.keys(song.mix).sort(), parts)
    assert.equal(song.lines.length, 256)
    assert.ok(song.lines.every((line) => line.length <= 32))
    assert.equal(song.bpm, tempo[id])
    const muted = arrangeLoop(song, Object.fromEntries(parts.map((p) => [p, 0])))
    for (let i = 0; i < 256; i++)
      playLoop(
        {
          play() {
            assert.fail('muted ' + id)
          },
        },
        muted,
        i,
        0,
      )
  }
  assert.throws(() => sceneLoop('constructor'))
})
