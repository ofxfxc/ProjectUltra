/** @file 作品版本与署名在工程、网页和内部核对包中保持一致。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { ledgerBrowser } from './ledger-browser.mjs'
import { publish } from './publishing-browser.mjs'
import { importFile } from '../src/maker/files.ts'

async function save(p, selector) {
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click(selector)])
  return readFile(await dl.path())
}
export async function identity(p, shot = async () => {}) {
  const profile = {
    slug: 'dawn-seams',
    version: '2.1.0-rc.2',
    byline: '小岛 🧵',
    notice: '演示署名\nNo personal details.',
  }
  await p.click('#export')
  if (!(await p.isVisible('#release-slug'))) await p.click('#imprint summary')
  const ok = () => p.isEnabled('dialog [data-download=zip]')
  assert.ok(await ok())
  await p.fill('#release-version', '2.')
  assert.equal(await ok(), false)
  assert.ok(await p.isVisible('#imprint-alert'))
  await p.fill('#release-slug', '../unsafe')
  await p.fill('#release-version', profile.version)
  assert.equal(await ok(), false)
  for (const key of ['slug', 'byline', 'notice']) await p.fill('#release-' + key, profile[key])
  assert.ok(await ok())
  assert.equal(await p.textContent('#imprint-result'), 'game-dawn-seams · ' + profile.version)
  await shot('imprint', p)
  const raw = await save(p, 'dialog [data-download=zip]')
  const files = unzipSync(raw)
  const pkg = JSON.parse(strFromU8(files['package.json']))
  assert.equal(pkg.name, 'game-dawn-seams')
  assert.equal(pkg.version, profile.version)
  assert.deepEqual(JSON.parse(strFromU8(files['src/draft.json'])).imprint, profile)
  const { html, web, review } = await publish(p)
  const d = importFile(html)
  assert.deepEqual(d.imprint, profile)
  assert.equal(strFromU8(files['CREDITS.txt']), strFromU8(unzipSync(web)['CREDITS.txt']))
  assert.equal(strFromU8(files['index.html']), html)
  await p.click('#export')
  assert.equal(await p.inputValue('#release-notice'), profile.notice)
  await p.fill('#release-version', 'x')
  await p.click('#close')
  const draft = JSON.parse((await save(p, 'header [data-download=json]')).toString('utf8'))
  assert.deepEqual(draft.imprint, profile)
  await p.click('#export')
  assert.equal(await p.inputValue('#release-version'), profile.version)
  await p.click('#imprint summary')
  await p.click('#close')
  console.log('PASS 发行署名、未完成输入回退、工程包与正式网页一致')
  await ledgerBrowser(p.context().browser(), { review, web, html })
  return { html, web, review, raw }
}
