/** @file 无需 FFmpeg 即可核对剪辑决策、临时帧文件、音频时长和交界处样本。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, stat, truncate } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { locatePoster, readCut, resolveCut, selectedSteps } from '../tools/tour/cut/sequence.ts'
import { framesFile } from '../tools/tour/cut/capture.mjs'
import { frameBytes, soundtrack } from '../tools/tour/cut/audio.mjs'
import { record } from '../tools/tour/output.mjs'

const plan = {
  format: 'ultra.tour/1',
  title: '海边',
  locale: 'zh-CN',
  steps: [{ frames: 8 }, { until: { stage: 'wave' }, limit: 120 }, { frames: 10 }, { frames: 60 }],
}
const trace = [
  { from: 1, to: 8 },
  { from: 9, to: 60 },
  { from: 61, to: 70 },
  { from: 71, to: 130 },
]
const cut = {
  format: 'ultra.cut/1',
  clips: [
    { start: 2, end: 3, skip: 1, trim: 2 },
    { start: 1, end: 1 },
    { start: 3, end: 3 },
  ],
}
test('成片按选择顺序，实际步长来自当次语言，重复片段可以重用同一实机帧', () => {
  const compiled = readCut(cut, plan)
  assert.deepEqual(compiled, cut)
  assert.notEqual(compiled.clips[0], cut.clips[0])
  assert.deepEqual(resolveCut(compiled, trace), [
    { from: 10, to: 68, first: 1, last: 59 },
    { from: 1, to: 8, first: 60, last: 67 },
    { from: 61, to: 70, first: 68, last: 77 },
  ])
  assert.deepEqual(Array.from(selectedSteps(compiled, 4)).slice(1, 5), [1, 1, 2, 0])
  assert.throws(() => resolveCut(compiled, trace.slice(0, 2)), /缺失/)
  assert.throws(
    () => resolveCut(readCut({ ...cut, clips: [{ start: 2, end: 2, skip: 52 }] }, plan), trace),
    /实际片段/,
  )
  assert.throws(() => resolveCut(compiled, [{ from: 1, to: 108000 }, ...trace.slice(1)]), /30 分钟/)
})
test('拒绝越界、控制字符、未知字段和空片段。录像或性能采样与剪辑分开执行', async () => {
  for (const entry of [
    { start: 0, end: 1 },
    { start: 1, end: 5 },
    { start: 2, end: 1 },
    { start: 1, end: 1, path: 'x' },
    { start: 1, end: 1, trim: -1 },
    { start: 1, end: 1, skip: 0.1 },
    { start: 1, end: 1, trim: '2\n' },
    null,
  ])
    assert.throws(() => readCut({ ...cut, clips: [entry] }, plan), /clips\[1\]/)
  for (const value of [
    null,
    { ...cut, clips: [] },
    { ...cut, format: 'v2' },
    { ...cut, command: 'ffmpeg' },
  ])
    assert.throws(() => readCut(value, plan))
  for (const options of [{ profile: true }, { pace: true }, { peaks: 1 }, { movie: true }])
    await assert.rejects(record(null, Buffer.alloc(0), plan, null, { cut, ...options }), /分两次运行/)
})

test('跨过未选中帧与重复帧，按需回读。临时文件异常时拒绝拼接', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cut-'))
  const path = join(root, 'frames.bin'),
    f = await framesFile(path)
  try {
    await f.write(Buffer.from('a'), true)
    await f.write(Buffer.from('unseen'), false)
    await f.write(Buffer.from('bc'), false)
    await f.write(null, true)
    await f.write(null, true)
    await f.write(Buffer.from('def'), true)
    assert.equal((await stat(path)).size, 6)
    for (const [n, expected] of [
      [6, 'def'],
      [1, 'a'],
      [5, 'bc'],
      [4, 'bc'],
    ])
      assert.equal(String(await f.read(n)), expected)
    await assert.rejects(f.read(3), /缺少/)
    await truncate(path, 4)
    await assert.rejects(f.read(6), /截断/)
  } finally {
    await f.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('声音与成片帧一一对应，交界两侧落到零，内部四秒读块不产生新淡变', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cut-'))
  const path = join(root, 'sound.pcm'),
    reads = []
  const source = Buffer.alloc(frameBytes * 240)
  for (let i = 0; i < source.length; i += 4) {
    source.writeInt16LE(32000, i)
    source.writeInt16LE(-16000, i + 2)
  }
  try {
    await soundtrack(
      path,
      [
        { from: 201, to: 441 },
        { from: 2, to: 2 },
      ],
      async (n, count) => {
        reads.push([n, count])
        return source.subarray(0, count * frameBytes)
      },
    )
    assert.deepEqual(reads, [
      [200, 240],
      [440, 1],
      [1, 1],
    ])
    const sound = await readFile(path)
    assert.equal(sound.length, 242 * frameBytes)
    for (const at of [0, 241 * frameBytes - 4, 241 * frameBytes, 242 * frameBytes - 4])
      assert.equal(sound.readUInt32LE(at), 0)
    for (const at of [0.6 * frameBytes, 10 * frameBytes, 240 * frameBytes, 241.5 * frameBytes]) {
      const v = sound.readInt16LE(at)
      assert.ok(v > 0)
      assert.ok(Math.abs(v + 2 * sound.readInt16LE(at + 2)) <= 1)
    }
    assert.equal(sound.readInt16LE(240 * frameBytes), 26633)
    assert.equal(source.readInt16LE(0), 32000)
    await assert.rejects(
      soundtrack(path + '.bad', [{ from: 1, to: 4 }], async () => Buffer.alloc(0)),
      /音频长度/,
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('视频海报按成片顺序匹配，支持片段重复和换位，排除被剪掉的画面', () => {
  const planWithPhoto = { ...plan, steps: plan.steps.map((step) => ({ ...step, shot: '同名' })) }
  const shots = trace.map((s) => ({ frame: s.to }))
  const spans = resolveCut(cut, trace)
  const binding = (n) => readCut({ ...cut, posterShot: n }, planWithPhoto)
  assert.deepEqual(locatePoster(binding(1), spans, shots), { shot: 1, source: 8, frame: 67 })
  assert.deepEqual(locatePoster(binding(2), spans, shots), { shot: 2, source: 60, frame: 51 })
  assert.deepEqual(locatePoster(binding(3), spans, shots), { shot: 3, source: 70, frame: 77 })
  assert.deepEqual(locatePoster(binding(3), spans, [...shots.slice(0, 2), { frame: 66 }]), {
    shot: 3,
    source: 66,
    frame: 57,
  })
  assert.throws(() => locatePoster(binding(4), spans, shots), /posterShot/)
  assert.equal(locatePoster(cut, spans, shots), undefined)
  for (const n of [0, -1, 1.7, 5, '1', null]) assert.throws(() => binding(n), /posterShot/)
})
