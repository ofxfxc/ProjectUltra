import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WaveRun, pluginAPI, practiceCount, practiceName } from '../src/engine/index.ts'
import { reviewWave } from '../src/author/index.ts'
import { project } from '../src/example/project.ts'
import demos from '../src/example/demos.json' with { type: 'json' }
import { verifyDemos, installDemos } from '../tools/demos.mjs'

test('示例的每个独立练习波次都有按键输入的完整无伤解，并实际触发关键机制', () => {
  const stats = {}
  for (const clip of demos) {
    const label = practiceName(project.encounters[clip.encounter], clip.wave)
    const { verified, complete, actual, contacts } = reviewWave({ ...project, locale: 'en' }, clip)
    assert.ok(verified && complete, label)
    assert.ok(
      clip.runs.every((run) => run.length === 2),
      label,
    )
    assert.ok(
      clip.runs.some((run) => run[1] !== 0),
      label,
    )
    assert.equal(actual.hits, 0, label)
    assert.ok(actual.emitted > 0, label)
    stats[label] = contacts
  }
  // 覆盖示例项目登记的全部遭遇，不把波次数量固定在引擎中。
  const waves = Object.values(project.encounters).reduce((n, s) => n + practiceCount(s), 0)
  assert.equal(new Set(demos.map((t) => JSON.stringify([t.encounter, t.wave]))).size, waves)
  assert.equal(demos.length, waves)
  assert.equal(stats['@wave.targets'].break, 7)
  assert.equal(stats['@wave.counterpoint'].perfect, 11)
  assert.equal(stats['@wave.spring'].bounce, 9)
  assert.equal(stats['@wave.fan'].graze, 12)
  assert.equal(stats['@angler.coils'].perfect, 12)
  assert.equal(stats['@angler.bloom'].purify, 10)
  assert.deepEqual(stats['@wave.sync'], { break: 3, parry: 2, pickup: 2 })
})

test('无伤验收会拒绝重复录像、只过前半段、受击和伪造的成绩', () => {
  const record = new WaveRun(project, 'warden', 0)
  record.step()
  const short = record.tape()
  assert.ok(reviewWave(project, short).verified)
  assert.throws(() => verifyDemos(project, [short]), /未覆盖完整/)
  while (record.step()) {}
  const hit = record.tape()
  assert.ok(hit.result.hits > 0)
  assert.throws(() => verifyDemos(project, [hit]), /受击/)
  hit.result.hits = 0
  assert.throws(() => verifyDemos(project, [hit]), /结果与当前项目不同/)
  assert.throws(() => verifyDemos(project, [demos[0], demos[0]]), /多份/)
})

test('批量登记只替换指定波次，去掉未声明字段，有一份无效时保留原表', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'ultra-demos-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const path = join(root, 'demo.json')
  const first = join(root, 'first.json')
  const second = join(root, 'second.json')
  const existing = JSON.stringify([demos[2], demos[0]])
  await writeFile(path, existing)
  await writeFile(first, JSON.stringify({ ...demos[0], extra: 'delete me' }))
  await writeFile(second, '{}')
  await assert.rejects(installDemos([first, second], path))
  assert.equal(await readFile(path, 'utf8'), existing)
  await writeFile(second, JSON.stringify(demos[1]))
  await installDemos([first, second], path)
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), [demos[2], demos[0], demos[1]])
})

test('回放校验向观察者提供真实帧号与只读碰撞快照。在观察者抛错或异步返回后释放插件', () => {
  const source = new WaveRun(project, 'warden', 0)
  while (source.step()) {}
  const tape = source.tape()
  source.dispose()
  const frames = []
  let open = 0
  const extensions = [
    {
      id: 'demo.observer',
      api: pluginAPI,
      setup() {
        open++
        return () => {
          open--
        }
      },
    },
  ]
  const r = reviewWave(project, tape, {
    extensions,
    onContact(frame, hit) {
      assert.ok(Object.isFrozen(hit))
      if (hit.kind === 'hit') frames.push([frame, hit])
    },
  })
  assert.equal(open, 0)
  assert.ok(r.complete && r.verified && frames.length > 0)
  assert.equal(frames.length, r.actual.hits)
  assert.equal(frames.length, r.contacts.hit)
  for (const [frame, hit] of frames) {
    const p = WaveRun.replay(project, tape, frame, extensions)
    try {
      assert.ok(p.arena.contacts.some((c) => c.id === hit.id && c.kind === 'hit' && c.time === hit.time))
      assert.equal(p.frames, frame)
    } finally {
      p.dispose()
    }
  }
  const problem = Error('observer')
  assert.throws(
    () =>
      reviewWave(project, tape, {
        extensions,
        onContact() {
          throw problem
        },
      }),
    (error) => error === problem,
  )
  assert.equal(open, 0)
  assert.throws(
    () =>
      reviewWave(project, tape, {
        extensions,
        async onContact() {
          throw problem
        },
      }),
    /同步/,
  )
  assert.equal(open, 0)
})
