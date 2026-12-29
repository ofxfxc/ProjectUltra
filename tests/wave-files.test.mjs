/** @file 离线素材包 PCM 文件的帧数、交错顺序与延音。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { encodeWave, foldTail } from '../tools/resources/wave.ts'
import { voices, voicePCM } from '../src/player/sound/voice.ts'

test('WAV 头与声道交错符合 PCM，覆盖 8 条声线的 6 个音节', () => {
  for (const style of voices)
    for (let i = 0; i < 6; i++) {
      const samples = voicePCM(style, i)
      const { data, frames, rate, channels } = encodeWave([samples], 24000)
      const file = Buffer.from(data)
      assert.equal(file.toString('ascii', 0, 4), 'RIFF')
      assert.equal(file.toString('ascii', 8, 16), 'WAVEfmt ')
      assert.equal(file.toString('ascii', 36, 40), 'data')
      assert.equal(file.readUInt32LE(4), file.length - 8)
      assert.equal(file.readUInt16LE(20), 1)
      assert.equal(file.readUInt16LE(22), channels)
      assert.equal(file.readUInt32LE(24), rate)
      assert.equal(file.readUInt32LE(28), 48000)
      assert.equal(file.readUInt16LE(34), 16)
      assert.equal(file.readUInt32LE(40), frames * 2)
      assert.equal(frames, samples.length)
      for (let j = 0; j < frames; j++)
        assert.ok(Math.abs(file.readInt16LE(44 + j * 2) / 32767 - samples[j]) < 0.000016)
    }
  const stereo = encodeWave([Float32Array.of(0.5, 0.25), Float32Array.of(-0.5, -0.25)], 44100)
  const b = Buffer.from(stereo.data)
  assert.equal(b.readUInt32LE(28), 176400)
  assert.deepEqual(
    [44, 46, 48, 50].map((i) => b.readInt16LE(i)),
    [16384, -16383, 8192, -8192],
  )
})

test('延音折回循环开头，不缩短音轨，不写坏源采样，拒绝无声或损坏的文件', () => {
  const samples = Float32Array.of(0.5, -0.5, 0.25, 0.125, 0.125)
  assert.deepEqual([...foldTail(samples, 2)], [0.875, -0.375])
  assert.equal(samples[0], 0.5)
  for (const frames of [0, 2.5, 6]) assert.throws(() => foldTail(samples, frames))
  const other = Float32Array.of(1)
  for (const invalid of [
    [],
    [samples, other],
    [Float32Array.of(0)],
    [Float32Array.of(NaN)],
    [Float32Array.of(Infinity)],
  ])
    assert.throws(() => encodeWave(invalid, 24000))
  assert.equal(encodeWave([other], 24000).peak, 0.96)
})
