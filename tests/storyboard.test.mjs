import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, I18n } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { StoryUI } from '../src/player/story.ts'
import { layers } from '../src/player/layers.ts'
import { styles } from '../src/player/styles.ts'
import { createStoryboard, scenePose } from '../src/player/storyboard.ts'

const room = {
  id: 'screen',
  spawn: { x: 50, y: 50 },
  npcs: [{ id: 'lamp', x: 90, y: 50, name: 'Light', lines: [{ scene: 'intro', text: 'Ready.' }] }],
}
const make = () => new Game({ ...project, rooms: [room] })
const board = {
  background: '#290000',
  tracks: [
    { kind: 'caption', text: '@subtitle', at: 200, duration: 800, sound: 'door' },
    { kind: 'cue', cue: 'post', at: 0, duration: 100, sound: 'bellLow' },
    { kind: 'plate', at: 100, duration: 500, x: 5, y: 7, toX: 105, w: 8, h: 18, sound: 'attack' },
    { kind: 'sprite', source: 'absent', clip: 'still', at: 0, duration: 500 },
  ],
}
function ink() {
  const log = [],
    stack = []
  return {
    log,
    stack,
    globalAlpha: 1,
    save() {
      stack.push(this.globalAlpha)
    },
    restore() {
      this.globalAlpha = stack.pop()
    },
    scale() {},
    translate(x, y) {
      log.push([x, y])
    },
    fillText(s) {
      log.push(s)
    },
    measureText(value) {
      return { width: value.length * 9 }
    },
    fillRect(...bounds) {
      log.push([this.fillStyle, ...bounds])
    },
  }
}
test('分镜按毫秒采样位置、角度、缩放和淡入淡出，插值不会改变原对象', () => {
  const t = Object.freeze({
    x: 0,
    toX: 80,
    angle: 20,
    endAngle: 180,
    duration: 800,
    zoom: 50,
    endZoom: 250,
    alpha: 60,
    fadeIn: 400,
    fadeOut: 200,
    ease: 'in',
  })
  assert.deepEqual(scenePose(t, 0.5), { x: 20, y: 216, scale: 1, alpha: 0.6, angle: Math.PI / 3 })
  assert.equal(scenePose(t, 0.25).alpha, 0.3)
  assert.equal(scenePose(t, 0.875).alpha, 0.3)
  assert.equal(scenePose(t, 1).alpha, 0)
  assert.equal(scenePose({ ...t, ease: 'out' }, 0.5).x, 60)
  assert.equal(scenePose({ ...t, ease: 'smooth' }, 0.5).x, 40)
})
test('字幕随当前语言重排。定位、重画和跳过不会发声或改变时钟，图集缺失不影响后续片段', () => {
  const i18n = new I18n('en', { en: { subtitle: 'Late' }, ja: { subtitle: '映写中' } })
  const sounds = []
  const scene = createStoryboard('intro', board, { i18n, play: (s) => sounds.push(s) })
  const c = ink()
  assert.equal(scene.duration, 1)
  scene.seek(0.35)
  scene.draw(c)
  assert.deepEqual(c.log, [
    ['#290000', 0, 0, 768, 432],
    [384, 216],
    'Late',
    [55, 7],
    ['#000000', -4, -9, 8, 18],
  ])
  i18n.use('ja')
  scene.draw(c)
  assert.ok(c.log.includes('映写中'))
  assert.equal(c.stack.length, 0)
  assert.equal(scene.elapsed, 0.35)
  scene.seek(0.1)
  scene.update(0.11)
  scene.draw(c)
  scene.skip()
  scene.update(1)
  assert.deepEqual(sounds, ['door'])
  assert.equal(createStoryboard('empty', { background: '#333', tracks: [] }, { i18n }).done, true)
})
test('分镜按时间跨轨派发一次。可单独取消声音、替换一轨、提前还给对白，另一实例无影响', () => {
  const game = make(),
    other = make()
  const cues = [],
    sounds = [],
    ended = []
  const c = ink(),
    ui = new StoryUI(c, {}),
    keys = new Set()
  styles.scene.patch(game.scope, () => ({
    create: (id, g) =>
      createStoryboard(id, board, { i18n: g.i18n, game: g, play: (s) => sounds.push(s) }),
  }))
  assert.deepEqual(styles.scene.resolve(other.events, {}, { id: 'intro', game: other }), {})
  game.scope.on('scene:cue', (e) => {
    cues.push([e.target, e.data.index, e.data.at])
    if (e.target === 'attack') e.cancel()
  })
  game.scope.on('scene:end', (e) => ended.push(e.data.skipped))
  layers.sceneTrack.wrap(game.scope, (v, next) => {
    if (v.index === 0) v.c.log.push('mask')
    else next()
  })
  assert.equal(game.world.interact('lamp'), true)
  const step = (dt, tap = keys) => ui.step(game, dt, keys, tap)
  step(0.3)
  ui.draw(game)
  ui.draw(game)
  assert.deepEqual(cues, [
    ['post', 1, 0],
    ['attack', 2, 100],
    ['door', 0, 200],
  ])
  assert.deepEqual(sounds, ['bellLow', 'door'])
  assert.equal(c.log.filter((v) => v === 'mask').length, 2)
  assert.equal(ui.playing, true)
  step(0.01, new Set(['back']))
  assert.equal(ui.playing, false)
  assert.deepEqual(ended, [true])
  assert.ok(game.world.dialogue)
  step(0.01)
  assert.equal(ui.playing, false)
  assert.equal(game.diagnostics.issues.length, 0)
})

test('分镜二次弧线经过指定中点，切线朝向和缩放缓动相互独立', () => {
  const arc = Object.freeze({
    x: 16,
    y: 77,
    toX: 116,
    toY: 77,
    bendX: 10,
    bendY: -25,
    tangent: true,
    duration: 900,
  })
  const a = scenePose(arc, 0),
    b = scenePose(arc, 0.5),
    c = scenePose(arc, 1)
  assert.deepEqual([a.x, a.y, b.x, b.y, c.x, c.y], [16, 77, 76, 52, 116, 77])
  assert.equal(a.angle, Math.atan2(-100, 140))
  assert.equal(c.angle, Math.atan2(100, 60))
  assert.equal(b.angle, 0)
  assert.equal(scenePose({ ...arc, angle: 90 }, 0.5).angle, Math.PI / 2)
  assert.equal(scenePose({ ...arc, flip: true }, 0.5).angle, Math.PI)
  assert.equal(scenePose({ ...arc, ease: 'in' }, 0.5).y, scenePose(arc, 0.25).y)
  assert.equal(scenePose({ ...arc, toX: 16 }, 0.5).angle, 0)
})
