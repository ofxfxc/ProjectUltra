import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, Cutscene, Arena } from '../src/engine/index.ts'
import { StoryUI } from '../src/player/story.ts'
import { Practice } from '../src/player/practice.ts'
import { project } from '../src/example/project.ts'
const room = {
  id: 'rain',
  spawn: { x: 50, y: 50 },
  npcs: [
    {
      id: 'cloud',
      x: 90,
      y: 50,
      name: 'N',
      lines: [{ scene: 'intro', text: 'The rain will stop by morning.' }],
    },
  ],
}
const keys = new Set(),
  tap = new Set(['ok'])
const canvas = {
  save() {},
  restore() {},
  measureText(value) {
    return { width: 9 * value.length }
  },
}

test('剧情、演出、快进、背包各自接管输入时，插件时钟始终只走一次，暂停重绘不走时', () => {
  const g = new Game({ ...project, rooms: [room] })
  const ui = new StoryUI(canvas, { scene: () => new Cutscene({ duration: 1, at: 0 }) })
  const log = []
  g.scope.on('simulation:step', (e) => log.push(e.target))
  let pings = 0
  g.scope.every(0.01, () => pings++)
  const step = (input) => ui.step(g, 0.01, keys, input)
  assert.equal(g.world.interact('cloud'), true)
  step(keys)
  step(tap)
  step(tap)
  step(tap)
  step(new Set(['menu']))
  assert.equal(pings, 5)
  assert.deepEqual(log, ['scene', 'scene', 'dialogue', 'world', 'inventory'])
  assert.ok(Math.abs(g.events.clock.time - 0.05) < 1e-9)
  assert.equal(g.diagnostics.issues.length, 0)
})

test('坏过场被标为跳过，打字、确认和后续剧情继续运行', () => {
  const g = new Game({ ...project, rooms: [room] })
  const ui = new StoryUI(canvas, {
    scene: () =>
      new Cutscene({
        duration: 1,
        at: 0.01,
        enter() {
          throw Error('animation')
        },
      }),
  })
  let ended
  g.scope.on('scene:end', (e) => {
    ended = e.data.skipped
  })
  g.world.interact('cloud')
  ui.step(g, 0.02, keys, keys)
  assert.equal(ui.playing, false)
  assert.equal(ended, true)
  assert.equal(g.diagnostics.issues.at(-1).site, 'step')
  ui.step(g, 0.02, keys, tap)
  ui.step(g, 0.02, keys, tap)
  assert.equal(g.world.dialogue, undefined)
})
test('训练沿用该独立战斗的插件与时钟，实况弹幕每物理步回调，训练切换及时释放', () => {
  const g = new Game(project)
  const p = new Practice(() => g.encounter('moth'))
  const log = []
  g.scope.on('simulation:step', (e) => log.push(e.target))
  g.scope.on('arena:step', () => log.push('physics'))
  const old = p.arena.scope
  p.step(1 / 60, keys, keys)
  assert.deepEqual(log, ['practice', 'physics', 'physics'])
  p.cycle(0)
  assert.equal(old.disposed, true)
  const scope = p.arena.scope
  p.dispose()
  assert.equal(scope.disposed, true)
  const a = new Arena({ duration: 1, box: { left: 0, right: 100, top: 0, bottom: 100 } })
  const local = []
  a.scope.on('simulation:step', (e) => local.push(e.target))
  a.update(1 / 60, keys)
  assert.deepEqual(local, ['arena', 'arena'])
})

test('坏演出画笔只报告一次。暂停时不推进，下一步才发出跳过事件并交还对话', () => {
  const game = new Game({ ...project, rooms: [room] })
  const ends = []
  let depth = 0
  const ui = new StoryUI(
    {
      ...canvas,
      save() {
        depth++
      },
      restore() {
        depth--
      },
    },
    {
      scene: () =>
        new Cutscene({
          duration: 1,
          at: 0,
          draw() {
            throw new Error('cloud renderer')
          },
        }),
    },
  )
  game.scope.on('scene:end', (e) => ends.push([e.data.id, e.data.skipped]))
  game.world.interact('cloud')
  ui.step(game, 0.02, keys, keys)
  ui.draw(game)
  ui.draw(game)
  assert.equal(depth, 0)
  assert.equal(ui.playing, true)
  assert.deepEqual(ends, [])
  assert.equal(game.diagnostics.issues.at(-1).count, 1)
  assert.equal(game.diagnostics.issues.at(-1).site, 'draw')
  ui.step(game, 0.02, keys, tap)
  assert.deepEqual(ends, [['intro', true]])
  assert.ok(game.world.dialogue)
  ui.step(game, 0.02, keys, tap)
  ui.step(game, 0.02, keys, tap)
  assert.equal(game.world.dialogue, undefined)
})
