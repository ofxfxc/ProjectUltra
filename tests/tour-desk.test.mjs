/** @file 离线录制工具的输入边界、路线锁和导出文件。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { recorder } from '../tools/tour/desk.mjs'
import { gameFile } from '../tools/tour/desk/booth.ts'
import { routeFile, albumZip, json } from '../tools/tour/desk/files.ts'
import { digest } from '../tools/tour/runner.mjs'
import { fields, tourVersion } from '../tools/tour/plan.ts'
import { Session } from '../tools/tour/desk/session.ts'

const game = Buffer.from(
  '<head></head><main><canvas></canvas><button data-store="save"></button></main>',
)
const version = digest(game)
const tag = {
  title: '</script><img src=x> $&',
  locale: 'ja',
  format: tourVersion,
  steps: [{ frames: 3, shot: '本番' }],
}
const locked = { ...tag, sha256: version }
const state = Object.fromEntries(fields.map((k) => [k, k === 'language' ? 'ja' : '']))
const initial = { frame: 0, state }
const current = { frame: 3, state: { ...state, room: 'pier' } }
test('页面仅在明确选择时内置游戏和路线，并带齐两个许可', async () => {
  const [blank, handout] = await Promise.all([recorder(), recorder({ game, routes: [tag] })])
  for (const page of [blank, handout]) {
    assert.match(page, /connect-src 'none'/)
    assert.match(page, /ProjectUltra\n\nMIT License/)
    assert.match(page, /fflate\n\nMIT License/)
    assert.ok(!page.includes('<img src=x>'))
  }
  assert.ok(!blank.includes('id="included"'))
  const { game: data, routes } = JSON.parse(handout.match(/id="included">(.*?)<\/script>/s)[1])
  assert.deepEqual(routes, [locked])
  assert.equal(Buffer.from(data, 'base64').toString(), game.toString())
  await assert.rejects(recorder({ routes: [tag] }), /HTML/)
  await assert.rejects(recorder({ game: Buffer.from('X'), routes: [locked] }), /SHA-256/)
})
test('游戏使用输入字节的摘要，路线拒绝无效编码和未知字段', async () => {
  const sample = new File([game], 'title.html')
  assert.deepEqual(await gameFile(sample), { name: sample.name, html: game.toString(), sha256: version })
  await assert.rejects(gameFile(new File(['<html>'], 'game.html')), /file/)
  await assert.rejects(routeFile(new File([Uint8Array.of(255)], 'bad')), TypeError)
  await assert.rejects(routeFile(new File([json({ ...tag, run: 'x' })], 'route.json')), /tour.run/)
  assert.deepEqual(await routeFile(new File(['\uFEFF', json(locked)], 'a')), locked)
})
test('相册中的时间、状态、截图和步号在网页重演后仍相符', async () => {
  const source = { sha256: version }
  const events = []
  const scene = new Session(
    {
      ask: async (msg) => {
        if (msg.op === 'picture') return { png: 'iVBORw0KGgo=' }
        if (msg.op === 'audio') return {}
        assert.equal(msg.op, 'step')
        return { allowed: [], result: current, matched: false, changes: [current] }
      },
    },
    source,
    initial,
    { update() {}, fault: assert.fail },
  )
  await scene.replay(locked, 1, (i) => events.push(i), new AbortController().signal)
  assert.deepEqual(events, [1])
  assert.equal(scene.tape.shots, 1)
  const record = scene.plan(tag.title)
  const bytes = await albumZip(scene, record, 'ja', '')
  const zip = unzipSync(bytes)
  const content = (n) => Buffer.from(zip[n]).toString()
  const walk = JSON.parse(content('walk.json'))
  assert.equal(walk.steps[0].to, 3)
  assert.equal(walk.shots[0].frame, 3)
  assert.equal(walk.shots[0].sha256, digest(zip['screens/001.png']))
  assert.deepEqual(walk.changes, [initial, current])
  assert.deepEqual(walk.state, current.state)
  assert.ok(!content('index.html').includes(tag.title))
  for (const line of content('SHA256SUMS').trim().split('\n')) {
    const [hash, path] = line.split('  ')
    assert.equal(hash, digest(zip[path]))
  }
  assert.deepEqual(JSON.parse(content('route.json')), record)
  await assert.rejects(albumZip(scene, { ...record, sha256: 'f'.repeat(64) }, 'ja', ''), /mismatch/)
  await assert.rejects(albumZip(scene, { ...record, steps: [{ frames: 4 }] }, 'ja', ''), /frame/)
  scene.rename(scene.shots[0], { shot: 'B' })
  assert.equal(scene.plan('B').steps[0].shot, 'B')
  scene.rename(scene.shots[0])
  assert.equal(scene.plan('B').steps[0].shot, undefined)
})
