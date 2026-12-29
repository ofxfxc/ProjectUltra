import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ActorTrack, Cutscene } from '../src/engine/index.ts'
test('动作轨道可转身、滑行和跳跃，保持脚底遮挡顺序，倒放再前进仍得到相同结果', () => {
  const track = new ActorTrack(
    { x: 12, y: 16, dir: 'left', opacity: 0 },
    { duration: 1, opacity: 1, pose: 'ready' },
    { duration: 1, to: { x: 92, y: 16 }, jump: 24, emote: '!', pace: 'run', ease: 'out' },
    { duration: 1, to: { x: 92, y: 66 }, dir: 'up', pace: 'slide', pose: 'fall' },
  )
  assert.equal(track.duration, 3)
  const peak = track.sample(1.5)
  assert.equal(peak.x, 72)
  assert.equal(peak.elevation, 24)
  assert.equal(peak.y, 16)
  assert.equal(peak.emote, '!')
  assert.equal(peak.pose, 'ready')
  assert.equal(peak.dir, 'right')
  assert.equal(peak.running, true)
  assert.equal(track.sample(0.5).opacity, 0.5)
  assert.equal(track.sample(2.5).walk, -1)
  assert.equal(track.sample(2.5).dir, 'up')
  assert.equal(track.sample(5).y, 66)
  assert.equal(track.sample(-2).x, 12)
  assert.deepEqual(peak, track.sample(1.5))
  assert.throws(() => track.sample(NaN), RangeError)
  assert.throws(() => new ActorTrack({ x: 0, y: 0 }, { duration: 0 }), RangeError)
})
test('演出定位和跳过不重复播放瞬时提示音，可由宿主存档恢复时钟', () => {
  const cues = []
  const create = () =>
    new Cutscene(...[0, 1, 2].map((at) => ({ at, duration: 1, enter: () => cues.push(at) })))
  const scene = create()
  scene.update(1)
  const resume = create()
  resume.seek(scene.elapsed)
  resume.update(1.2)
  resume.skip()
  assert.deepEqual(cues, [0, 1, 2])
  assert.equal(resume.done, true)
  assert.throws(() => scene.seek(-1))
})
