/** @file 静态核对表覆盖逐字器标记和词典真实记录，不展开插值。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { I18n, plainSpeech, typeset, validSpeechMarkup } from '../src/engine/index.ts'
import { transcript, TranslationIssue } from '../src/author/index.ts'
test('可读文本与逐字器同源。相邻标记、未知标记、变量、换行和组合字符保留正确', () => {
  const raw =
    '{face:hmm}{speed:8}Á👨‍👧{voice:off}{wait:1.2}\n{wave:3}{color:#ffd2f0}🌾{reset}{n}.{bad:tag}{voice:4}'
  assert.equal(plainSpeech(raw), 'Á👨‍👧\n🌾{n}.{bad:tag}')
  assert.equal(
    plainSpeech(raw),
    typeset(raw)
      .map((x) => x.value)
      .join(''),
  )
  assert.ok(!validSpeechMarkup(raw))
  assert.ok(validSpeechMarkup('{voice:1}甲{wait:0.1}{voice:2}乙'))
})
test('多个地区写法归一后去重。单复数逐行列出，保留相同正文的不同键，不产生回退项', () => {
  const tr = new I18n('fr-FR', {
    'fr-FR': { fruit: { one: '{n} pomme', other: '{n} pommes' }, echo: '{shake:2}Oui', reply: 'Oui' },
    de: { fruit: 'Obst', extra: 'Brot' },
  })
  const original = tr.locale
  const rows = transcript(tr, ['fr_fr', 'fr-FR', 'de'])
  assert.deepEqual(rows, transcript(tr).concat(transcript(tr, ['de'])))
  assert.equal(tr.locale, original)
  assert.deepEqual(
    rows.filter((x) => x.key === 'fruit').map((x) => [x.locale, x.form, x.plain]),
    [
      ['fr-FR', 'one', '{n} pomme'],
      ['fr-FR', 'other', '{n} pommes'],
      ['de', undefined, 'Obst'],
    ],
  )
  assert.deepEqual(
    rows.filter((x) => x.plain === 'Oui').map((x) => x.raw),
    ['{shake:2}Oui', 'Oui'],
  )
  assert.ok(!rows.some((x) => x.locale === 'fr-FR' && x.key === 'extra'))
  assert.throws(() => transcript(tr, ['xxx_bad_locale']), TranslationIssue)
})
