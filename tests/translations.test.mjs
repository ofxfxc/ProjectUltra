import { test } from 'node:test'
import assert from 'node:assert/strict'
import { I18n } from '../src/engine/index.ts'
import { exportTranslation, readTranslation, TranslationIssue } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'
import { siteMessages } from '../src/locales/index.ts'

function sample() {
  const i18n = new I18n('en', playerMessages, siteMessages, project.locales, {
    en: { parcel: { one: '{count} box', other: '{count} boxes' }, note: '{who} listens.{wait:0.3}' },
  })
  return { i18n, ref: exportTranslation(project.id, i18n) }
}

test('可导出、增加语种、试译、回退与还原，包括复数。导出和载入均不共享可变对象', () => {
  const { i18n, ref } = sample()
  for (const key of ['site.begin', 'title.name', 'hero.loy', 'bag.empty', 'cmd.attack'])
    assert.ok(ref.messages[key], key)
  const edited = structuredClone(ref)
  edited.locale = 'fr_CA'
  edited.messages.parcel = { one: '{count} colis', other: '{count} colis' }
  edited.messages.note = '{wait:0.3}{who} écoute.'
  edited.extra = 1
  const next = readTranslation(ref, edited)
  assert.equal(next.locale, 'fr-CA')
  assert.ok(!('extra' in next))
  assert.equal(i18n.dictionary(next.locale), undefined)
  i18n.replace(next.locale, next.messages)
  i18n.use(next.locale)
  edited.messages.parcel.one = '?'
  next.messages.parcel.one = '!'
  const copy = i18n.dictionary()
  copy.parcel.one = '*'
  assert.equal(i18n.t('parcel', { count: 1 }), '1 colis')
  assert.equal(i18n.t('note', { who: 'Loy' }), '{wait:0.3}Loy écoute.')
  i18n.replace(next.locale, undefined)
  assert.equal(i18n.t('parcel', { count: 1 }), '1 box')
  assert.equal(i18n.dictionary(next.locale), undefined)
  i18n.use('en')
  const before = i18n.locales
  i18n.replace('en', { note: 'Short' })
  assert.equal(i18n.t('note'), 'Short')
  i18n.replace('en', ref.messages)
  assert.deepEqual(i18n.locales, before)
  assert.deepEqual(i18n.dictionary(), ref.messages)
})

test('无效项目、标签和词条应返回对应键，不能覆盖已有词典', () => {
  const { i18n, ref } = sample()
  for (const [reason, key, mutate] of [
    ['format', 'format', (f) => (f.messages = null)],
    ['project', 'project', (f) => (f.project = 'other')],
    ['locale', 'locale', (f) => (f.locale = 'not a tag')],
    ['missing', 'note', (f) => delete f.messages.note],
    [
      'unknown',
      '__proto__',
      (f) => Object.defineProperty(f.messages, '__proto__', { enumerable: true, value: 1 }),
    ],
    ['tags', 'note', (f) => (f.messages.note = 'Hello {who}')],
    ['tags', 'note', (f) => (f.messages.note = '{who} {who} {wait:0.3}')],
    ['text', 'note', (f) => (f.messages.note = '  ')],
    ['text', 'note', (f) => (f.messages.note = [])],
    ['missing', 'parcel.other', (f) => delete f.messages.parcel.other],
    ['unknown', 'parcel.ever', (f) => (f.messages.parcel.ever = '{count}')],
    ['tags', 'parcel.one', (f) => (f.messages.parcel.one = 'One box')],
  ]) {
    const file = structuredClone(ref)
    mutate(file)
    assert.throws(
      () => readTranslation(ref, file),
      (e) => e instanceof TranslationIssue && e.key === key && e.reason === reason,
    )
    assert.deepEqual(i18n.dictionary(), ref.messages)
  }
  assert.throws(() => exportTranslation(project.id, i18n, 'de'), TranslationIssue)
  assert.throws(() => i18n.replace('?', {}), RangeError)
})

test('三个发行词典可整包往返，标题、语音标记与运行检查器在同一份文件', () => {
  const tr = new I18n('en', playerMessages, siteMessages, project.locales)
  const ref = exportTranslation(project.id, tr)
  for (const tag of ['zh-CN', 'ja', 'en']) {
    const next = exportTranslation(project.id, tr, tag)
    const file = readTranslation(ref, JSON.parse(JSON.stringify(next)))
    assert.deepEqual(file, next)
  }
})

test('额外语言可按文件登记和更新。校验失败或试图替换内置语种时不触碰旧文件', async (t) => {
  const { installLanguage, verifyLanguages } = await import('../tools/locale.mjs')
  const { mkdtemp, rm, writeFile, readFile } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const root = await mkdtemp(join(tmpdir(), 'ultra-translation-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const registry = join(root, 'imports.json')
  const input = join(root, 'team translation.json')
  await writeFile(registry, '{}')
  const tr = new I18n('en', playerMessages, siteMessages, project.locales)
  const pack = exportTranslation(project.id, tr)
  const install = async (locale) => {
    await writeFile(input, '\uFEFF' + JSON.stringify({ ...pack, locale }))
    return installLanguage(input, registry)
  }
  await install('fr-ca')
  await install('fr')
  pack.messages['title.name'] = 'Demain'
  await install('fr')
  const raw = await readFile(registry, 'utf8')
  const next = JSON.parse(raw)
  assert.deepEqual(verifyLanguages(next), ['fr-CA', 'fr'])
  assert.equal(next.fr['title.name'], 'Demain')
  assert.equal(next['fr-CA']['title.name'], tr.t('title.name'))
  await assert.rejects(install('ja'), /内置/)
  delete pack.messages['state.guard']
  await assert.rejects(install('de'), (e) => e.key === 'state.guard')
  assert.equal(await readFile(registry, 'utf8'), raw)
})
