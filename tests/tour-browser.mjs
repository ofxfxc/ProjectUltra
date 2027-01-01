/** @file 使用打包后的玩家页，让真实插件通过路线检查；失败时核对截图和停止时刻。 */
import assert from 'node:assert/strict'
import { digest, walk } from '../tools/tour/runner.mjs'

export async function tourBrowser(browser, packed) {
  const plan = {
    title: '练习室 / Practice room',
    locale: 'ja',
    format: 'ultra.tour/1',
    steps: [
      { frames: 2, shot: '始まり', expect: { activity: 'title', focus: 'new' } },
      { keys: ['Down'] },
      { keys: ['Down'], expect: { focus: 'rehearsal' } },
      { keys: ['Z'], expect: { focus: 'study/0' } },
      { keys: ['Up'], expect: { focus: 'study/9' } },
      { keys: ['Z'] },
      { keys: ['Z'], until: { activity: 'rehearsal' }, limit: 30 },
      { frames: 8, shot: '練習', expect: { stage: 'activity' } },
      { keys: ['C'], expect: { focus: 'begin' } },
    ],
  }
  const images = []
  const run = await walk(browser, packed, plan, { onImage: (s, raw) => images.push([s, digest(raw)]) })
  assert.equal(run.error, undefined)
  assert.equal(run.shots.length, 2)
  assert.notEqual(run.shots[0].sha256, run.shots[1].sha256)
  assert.equal(run.browser, browser.version())
  for (const [shot, sum] of images) assert.equal(shot.sha256, sum)
  const locked = { ...plan, sha256: run.html }
  await assert.rejects(walk(browser, 'different', locked), /SHA-256/)
  const wrong = await walk(browser, packed, {
    ...locked,
    steps: [{ until: { room: 'wrong' }, limit: 3 }, { keys: ['Z'] }],
  })
  assert.match(wrong.error, /第 1 步.*第 3 帧.*room.*wrong.*pier/)
  assert.equal(wrong.steps.length, 1)
  assert.equal(wrong.shots[0].frame, 3)
  const blocked = await walk(browser, packed, { ...locked, steps: [{ button: 'save' }] })
  assert.match(blocked.error, /不能操作 save/)
  assert.equal(blocked.frame, 0)
  console.log('PASS 输入路线、离线插件、断言超时截图与发布版本绑定')
}
