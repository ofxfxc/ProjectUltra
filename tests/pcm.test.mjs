/** @file 手册素材的采样时钟、声像和带限。线上播放器仍另有实时 Web Audio 测试。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Recorder, renderEffect, renderTrack } from '../tools/resources/pcm.ts'
import { oscillator } from '../tools/resources/oscillator.ts'
import { tempo } from '../src/player/sound/music.ts'

function projection(render, harmonic) {
  let v = 0
  for (let i = 0; i < 4096; i++) v += render(i / 4096) * Math.sin((2 * Math.PI * i * harmonic) / 4096)
  return v / 2048
}
test('振荡器在高音区抑制可能折返的谐波，基本波的比例与符号对应 Web Audio', () => {
  for (const [shape, n, ratio] of [
    ['square', 3, 1 / 3],
    ['sawtooth', 2, -0.5],
    ['triangle', 3, -1 / 9],
    ['chip', 2, 0.49],
    ['sine', 2, 0],
  ]) {
    const sample = oscillator(shape, 44100)
    const low = (t) => sample(t, 200)
    const high = (t) => sample(t, 13600)
    assert.ok(Math.abs(projection(low, n) / projection(low, 1) - ratio) < 1e-6)
    assert.ok(Math.abs(projection(high, n)) < 1e-6)
    assert.ok(Math.abs(projection(high, 1)) > 0.5)
    assert.equal(sample(0.37, 22050), 0)
  }
})
test('绝对时间、延迟和声像只占用预期区间，噪声各次起音独立', () => {
  const bus = new Recorder(44100)
  bus.play(0.1, ['sine', 440, 880, 0.25, 0.14, 0.15, -1])
  assert.ok(bus.left.slice(0, 11026).every((v) => !v))
  assert.ok(bus.left.slice(11026, 22050).some((v) => Math.abs(v) > 0.12))
  assert.ok(bus.left.slice(22050).every((v) => !v))
  assert.ok(bus.right.every((v) => !v))
  const noise = ['noise', 4800, 880, 0.125, 0.2]
  bus.play(0.5, noise)
  bus.play(0.75, noise)
  const a = bus.right.slice(22050, 33075)
  assert.ok(a.some((v) => Math.abs(v) > 0.01))
  assert.deepEqual(a, bus.right.slice(33075))
})
test('导出循环位于整小节，音效可以按任意顺序重复渲染', () => {
  const a = renderEffect('spare')
  const { frames, data, rate, channels } = renderTrack('quiet')
  assert.equal(frames, Math.round((256 * 15 * rate) / tempo.quiet))
  assert.equal(data.length, 44 + frames * channels * 2)
  assert.deepEqual(renderEffect('spare'), a)
  assert.equal(a.channels, 2)
})
