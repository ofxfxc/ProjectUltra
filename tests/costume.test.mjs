import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, Encounter, sampleCast } from '../src/engine/index.ts'
import { applyArt, enemyPoses, walkingPoses, spriteCostume, layers } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'
import { library } from './art-helper.mjs'

function scene(t) {
  const saved = globalThis.document
  t.after(() => {
    if (saved === undefined) delete globalThis.document
    else globalThis.document = saved
  })
  const draws = [],
    places = [],
    flips = [],
    sheets = []
  const c = {
    save() {},
    restore() {},
    createImageData(w, h) {
      return { data: new Uint8ClampedArray(4 * w * h) }
    },
    putImageData(data) {
      sheets.push(data)
    },
    drawImage(_canvas, col) {
      draws.push(col)
    },
    translate(x, y) {
      places.push([x, y])
    },
    scale(x, y) {
      flips.push([x, y])
    },
  }
  globalThis.document = { createElement: () => ({ getContext: () => c }) }
  return { draws, places, flips, sheets, c }
}
function encounter() {
  const enemy = (id) => ({ id, name: '镜子', hp: 25, acts: [] })
  return new Encounter({ enemies: [enemy('a'), enemy('b')], waves: [() => ({})] }, [
    { id: 'lan', name: '兰', hp: 21, attack: 7, skills: [] },
  ])
}

test('出招按真实发射阶段采样，受击使用自己的年龄，缺少攻击时标时仍播放连续动画', () => {
  const pose = {
    state: 'cast',
    age: 0,
    mercy: 100,
    tired: true,
    cast: sampleCast(0.05, { release: 0.1 }),
  }
  assert.deepEqual(enemyPoses(pose), [
    { name: 'cast.release', progress: 0.5 },
    { name: 'cast', seconds: 0.05 },
    { name: 'tired' },
    { name: 'ready' },
    { name: 'idle' },
  ])
  assert.equal(enemyPoses({ state: 'cast', age: 0 })[0].seconds, undefined)
  assert.deepEqual(enemyPoses({ ...pose, state: 'hurt', age: 0.22 })[0], { name: 'hurt', seconds: 0.22 })
  assert.deepEqual(
    enemyPoses({ state: 'speak', expression: 'angry', talking: true }).map((p) => p.name),
    ['face.angry', 'talk', 'speak', 'idle'],
  )
  assert.ok(Number.isFinite(enemyPoses({ state: 'frozen', age: Infinity })[0].seconds))
  const battle = encounter()
  const pick = spriteCostume({
    battle,
    index: 0,
    place: 'trail',
    x: 1,
    y: 4,
    pose: 'attack',
    time: 4,
    action: { progress: 1.5 },
  })
  assert.deepEqual(pick.poses, [
    { name: 'attack.recover', progress: 0.5 },
    { name: 'attack', progress: 0.75 },
    { name: 'idle' },
  ])
  assert.deepEqual(pick.slots, ['trail/lan', 'party/lan'])
})
test('奔跑与行走按各自时钟选择正向或镜像，停下不复用步行计时', () => {
  const poses = walkingPoses({ dir: 'right', running: true, walk: 0.5 })
  assert.deepEqual(
    poses.map((p) => p.name),
    [
      'run.right',
      'run.left',
      'run',
      'walk.right',
      'walk.left',
      'walk',
      'idle.right',
      'idle.left',
      'idle',
    ],
  )
  assert.equal(poses[1].mirror, true)
  assert.equal(poses[4].seconds, 0.775)
  assert.deepEqual(
    walkingPoses({ dir: 'up', walk: -1 }).map((p) => p.name),
    ['idle.up', 'idle'],
  )
})
test('同名敌人、队员与头像可独立换装。局部修改请求，替换与卸载互不串图', (t) => {
  const { draws, sheets, c } = scene(t),
    battle = encounter()
  const art = library(),
    source = 'art-1'
  art.bindings = {
    'enemy/a': art.bindings['enemy/0'],
    'enemy/b': { source, aliases: { hurt: '高兴' } },
    'party/lan': { source },
    'card/lan': { source, aliases: { idle: '高兴' } },
  }
  const draw = (place, index, pose) =>
    layers.sprite.draw(battle.events, { place, battle, c, time: 0, x: 8, y: 9, index, pose }, () =>
      draws.push(0),
    )
  const stop = applyArt(battle.scope, art, { preload: true })
  assert.equal(sheets.length, 1)
  art.bindings['enemy/a'].aliases.hurt = '高兴'
  draw('enemy', 0, { state: 'hurt', age: 0.1 })
  draw('enemy', 1, { state: 'hurt', age: 0.02 })
  draw('party', 0, 'guard')
  draw('card', 0, 'idle')
  draw('trail', 0, 'magic')
  assert.deepEqual(draws, [2, 3, 1, 3, 1])
  const scope = battle.scope.fork()
  applyArt(scope, art, {
    priority: 1,
    plan(pick, v) {
      if (v.place !== 'enemy') return false
      pick.poses.unshift({ name: '挨打' })
    },
  })
  draw('enemy', 1, { state: 'idle' })
  draw('card', 0, 'idle')
  scope.dispose()
  draw('enemy', 1, { state: 'idle' })
  stop()
  stop()
  draw('enemy', 1, { state: 'idle' })
  assert.deepEqual(draws.slice(5), [2, 3, 1, 0])
  assert.equal(sheets.length, 1)
  assert.deepEqual(battle.events.diagnostics.issues, [])
})
test('地图绑定可按角色、预制件、标签回退，优先级稳定。换房后撤销', (t) => {
  const { c, draws, places, flips } = scene(t),
    game = new Game(project),
    art = library()
  const obj = { c, game, time: 1 }
  art.bindings['walker/loy'] = art.bindings['walker/lan']
  art.bindings['prefab/lamp'] = { source: 'art-1', aliases: { idle: '高兴' } }
  art.bindings['tag/glow'] = { source: 'art-1', aliases: { idle: '挨打' } }
  art.bindings['portrait/guide'] = { source: 'art-1', aliases: { talk: '挨打' } }
  applyArt(game.world.scene, art)
  const base = () => draws.push(0)
  const npc = (props) =>
    layers.npc.draw(
      game.events,
      { ...obj, npc: { id: 'other', x: 3, y: 4, tags: ['glow'], ...props } },
      base,
    )
  layers.walker.draw(
    game.events,
    { ...obj, index: 0, actor: { x: 33, y: 40, dir: 'down', walk: -1 } },
    base,
  )
  npc({ prefab: 'lamp' })
  npc({})
  layers.sprite.draw(
    game.events,
    { ...obj, place: 'portrait', key: 'guide', x: 40, y: 50, speaking: true },
    base,
  )
  game.world.travel('cape')
  npc({})
  assert.deepEqual(draws, [1, 3, 2, 2, 0])
  assert.deepEqual(places[0], [23, 48])
  assert.deepEqual(flips, [[-1, 1]])
  assert.deepEqual(game.diagnostics.issues, [])
  game.dispose()
})
test('意外的异步绘制请求只报一次，立即恢复原主题', (t) => {
  const { c, draws } = scene(t),
    battle = encounter()
  applyArt(battle.scope, library(), {
    plan: async () => {
      throw new Error('unexpected')
    },
  })
  for (let i = 0; i < 2; i++)
    layers.sprite.draw(
      battle.events,
      { c, battle, time: 0, x: 0, y: 0, place: 'enemy', index: 0, pose: { state: 'idle' } },
      () => draws.push(0),
    )
  assert.deepEqual(draws, [0, 0])
  assert.equal(battle.events.diagnostics.issues.length, 1)
})
