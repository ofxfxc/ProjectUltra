/** @file 使用打包后的玩家页，让真实插件通过路线检查；失败时核对截图和停止时刻。 */
import assert from 'node:assert/strict'
import { localesBrowser } from './tour-locales-browser.mjs'
import { verifyBrowser } from './tour-verify-browser.mjs'
import { compareBrowser } from './tour-compare-browser.mjs'
import { stillsBrowser } from './tour-stills-browser.mjs'
import { wordsBrowser } from './tour-words-browser.mjs'
import { profileBrowser } from './tour-timings-browser.mjs'
import { recorderBrowser } from './tour-desk-browser.mjs'
import { installMixer } from '../tools/tour/mixer.ts'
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
  await recorderBrowser(browser, packed, locked, run)
  await stillsBrowser(browser, packed, locked, run)
  await wordsBrowser(browser, packed, locked, run)
  await profileBrowser(browser, packed, locked, run)
  await compareBrowser(browser)
  await verifyBrowser(browser)
  await localesBrowser(browser)
  // 即使机器上没有外部编码器，仍可复验每帧的原图和真实 Web Audio 输出。
  let frames = 0
  const replay = await walk(browser, packed, locked, {
    movie: {
      async setup(page) {
        await page.addInitScript(installMixer, run.frame)
      },
      async push(bytes) {
        if (!frames) assert.ok(bytes?.length)
        frames++
      },
      async finish(page, result) {
        await page.evaluate(() => window.tourMixer.finish())
        const audio = Buffer.from(
          await page.evaluate((n) => window.tourMixer.sample(0, n), result.frame),
          'base64',
        )
        assert.equal(audio.length, frames * 3200)
        assert.ok(audio.some((b) => b !== 0))
      },
    },
  })
  assert.equal(replay.error, undefined)
  assert.equal(frames, run.frame)
  assert.deepEqual(replay.changes, run.changes)
  assert.deepEqual(replay.shots, run.shots)
  await assert.rejects(walk(browser, 'different', locked), /SHA-256/)
  const carried = await walk(browser, packed, {
    ...locked,
    steps: [
      { keys: ['Down'], expect: { focus: 'continue' } },
      { keys: ['Down', 'V'], carry: ['Down'], expect: { focus: 'continue' } },
      { keys: ['Down'], expect: { focus: 'rehearsal' } },
    ],
  })
  assert.equal(carried.error, undefined)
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
