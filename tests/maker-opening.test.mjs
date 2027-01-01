import test from 'node:test'
import assert from 'node:assert/strict'
import { library } from './art-helper.mjs'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { openingFor, defaultOpening } from '../src/maker/project/opening.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { publicDraft } from '../src/maker/files.ts'
import { scriptReport } from '../src/maker/publish/script.ts'
const create = () => {
  const d = fresh()
  d.opening = {
    ...defaultOpening(),
    subtitle: { 'zh-CN': '海的尽头', en: 'Private header', ja: '' },
    art: { source: 'art-1', clip: '高兴', fit: 'cover' },
  }
  d.art = library()
  d.art.bindings = {}
  d.art.sources.push({ ...d.art.sources[0], id: 'other' })
  return d
}
test('开场的专用素材和公开副标题随单页保留。移除开场后不附带隐藏原画', () => {
  const d = create()
  d.multilingual = false
  const out = publicDraft(d)
  assert.deepEqual(
    out.art.sources.map((s) => s.id),
    ['art-1'],
  )
  assert.deepEqual(out.opening.subtitle, { 'zh-CN': '海的尽头', en: '', ja: '' })
  assert.equal(typeof openingFor(out).art, 'function')
  assert.equal(openingFor(out).subtitle, '@opening.caption')
  assert.equal(makeGame(out).locales['zh-CN']['opening.caption'], '海的尽头')
  assert.ok(!JSON.stringify(scriptReport(out)).includes('Private header'))
  assert.equal(d.opening.subtitle.en, 'Private header')
  delete d.opening
  assert.equal(openingFor(publicDraft(d)), undefined)
  assert.equal(publicDraft(d).art, undefined)
})
test('开场导入不接受非法档位、样式或丢失的片段。空白翻译只保留分隔线', () => {
  const d = create()
  d.multilingual = true
  assert.equal(makeGame(readDraft(d)).locales.ja['opening.caption'].trim(), '')
  assert.deepEqual(readDraft(d).opening, d.opening)
  for (const patch of [
    { slots: 0 },
    { slots: 1.5 },
    { slots: 13 },
    { side: 'bad' },
    { accent: 'blue' },
    { still: 1 },
    { art: { ...d.opening.art, clip: 'bad' } },
    { art: { ...d.opening.art, source: 'bad' } },
    { subtitle: { ...d.opening.subtitle, en: 'x\ny' } },
  ]) {
    assert.throws(() => readDraft({ ...d, opening: { ...d.opening, ...patch } }), /opening/)
  }
})
test('暂停开场可保留配置。单页连同未引用封面和私有副标题一并裁去', () => {
  const d = create()
  d.opening.paused = true
  const data = publicDraft(d)
  assert.equal(data.opening, undefined)
  assert.equal(data.art, undefined)
  assert.deepEqual(readDraft(d).opening, d.opening)
  assert.equal(openingFor(d), undefined)
  assert.equal(makeGame(d).locales['zh-CN']['opening.caption'], undefined)
})
