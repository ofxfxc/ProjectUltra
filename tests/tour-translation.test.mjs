/** @file 翻译操作路线仅改变作者文字和显式语言约束。 */
import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { translationTemplate, translate } from '../tools/tour/translation.ts'
import { attachments, routesFor, sampleRoutes } from '../tools/tour/attachments.mjs'
const input = [
  {
    format: 'ultra.tour/1',
    locale: 'fr',
    title: '__proto__',
    sha256: 'a'.repeat(64),
    steps: [
      {
        chapter: 'Même',
        keys: ['Z'],
        shot: 'constructor',
        note: 'Même',
        expect: { stage: 'fr', language: 'fr' },
      },
      {
        keys: ['Z'],
        carry: ['Z'],
        until: { stage: 'map', language: 'en' },
        limit: 70,
        expect: { language: '' },
      },
    ],
  },
]
const table = {
  format: 'ultra.tour.translation/1',
  captions: { ['__proto__']: 'An hour before dawn', constructor: 'The roof', Même: 'Earlier' },
  languages: { fr: 'en', en: 'fr' },
}
test('标题、章节和同文注释共用语言表。切换语言按作者映射，其他条件和输入保持原样', () => {
  const t = translationTemplate(input)
  assert.equal(Object.keys(t.captions).length, 3)
  assert.deepEqual(t.languages, { fr: '', en: '' })
  assert.ok(Object.hasOwn(t.captions, '__proto__'))
  const old = structuredClone(input)
  const [r] = translate(input, table)
  assert.deepEqual(old, input)
  assert.equal(r.locale, 'en')
  assert.equal(r.sha256, input[0].sha256)
  assert.equal(r.title, 'An hour before dawn')
  assert.deepEqual(r.steps[0], {
    chapter: 'Earlier',
    shot: 'The roof',
    note: 'Earlier',
    keys: ['Z'],
    expect: { stage: 'fr', language: 'en' },
  })
  assert.deepEqual(r.steps[1], {
    keys: ['Z'],
    carry: ['Z'],
    limit: 70,
    until: { stage: 'map', language: 'fr' },
    expect: { language: '' },
  })
})
test('缺词、无效语言、未支持的字段和超长翻译会标出位置。禁止通过语言表改写按键', async () => {
  assert.throws(() => translate(input, { ...table, keys: [] }), /translation/)
  assert.throws(() => translate(input, { ...table, captions: {} }), /__proto__/)
  assert.throws(() => translate(input, { ...table, languages: { fr: 'en' } }), /languages · en/)
  assert.throws(() => translate(input, { ...table, languages: { fr: 'en/..' } }), /无效/)
  assert.throws(
    () => translate(input, { ...table, captions: { ...table.captions, constructor: 'X'.repeat(121) } }),
    /shot/,
  )
  assert.throws(() => translate(input, { ...table, languages: null }), /languages/)
  await assert.rejects(() => attachments({ translation: 'x' }), /路线/)
  await assert.rejects(() => routesFor([], false, 'nonexistent'), /指定路线/)
  await assert.rejects(() => routesFor(['nonexistent'], true, 'nonexistent'), /请选择/)
})
test('英文和日文都从同一份操作脚本生成，每个用到的标记有对应文字，含设置菜单的语言轮换', async () => {
  const base = await sampleRoutes()
  const expected = translationTemplate(base)
  assert.equal(Object.keys(expected.captions).length, 205)
  for (const lang of ['en', 'ja']) {
    const path = 'docs/tours/translations/' + lang + '.json'
    const spec = JSON.parse(await readFile(path, 'utf8'))
    for (const k of ['languages', 'captions'])
      assert.deepEqual(Object.keys(spec[k]).sort(), Object.keys(expected[k]).sort())
    const routes = await routesFor([], true, path)
    assert.equal(routes.length, 5)
    for (const [i, r] of routes.entries()) {
      const raw = base[i]
      assert.equal(r.sha256, raw.sha256)
      assert.equal(r.locale, lang)
      assert.notEqual(r.title, raw.title)
      assert.equal(r.steps.length, raw.steps.length)
      for (const [n, s] of r.steps.entries()) {
        const { chapter, shot, note, expect, until, ...controls } = s
        const prev = raw.steps[n]
        const { chapter: a, shot: b, note: c, expect: d, until: e, ...source } = prev
        assert.deepEqual(controls, source)
        assert.deepEqual(
          [chapter, shot, note],
          [a, b, c].map((x) => x && spec.captions[x]),
        )
        for (const [current, old] of [
          [expect, d],
          [until, e],
        ]) {
          assert.deepEqual(
            current,
            old?.language ? { ...old, language: spec.languages[old.language] } : old,
          )
        }
      }
    }
    assert.deepEqual(
      routes[2].steps.flatMap((s) => s.expect?.language ?? []),
      lang === 'en' ? ['ja', 'zh-CN', 'en'] : ['zh-CN', 'en', 'ja'],
    )
  }
})
