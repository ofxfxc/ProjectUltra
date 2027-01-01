import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  I18n,
  Lifetime,
  fieldDefaults,
  plainSpeech,
  validSpeechMarkup,
  typeset,
} from '../src/engine/index.ts'
import { exportTranslation, readTranslation } from '../src/author/index.ts'
import { transcript } from '../src/author/transcript.ts'

const pack = {
  en: {
    prompt: '{hero} · Press {bind:key.ok=Z} to confirm.',
    hero: 'Reed',
    line: '{voice:2}{bind:station=Market}{wait:0.2} {bind:platform=?}',
    total: { one: '{count} ticket to {bind:city=Bay}', other: '{count} tickets to {bind:city=Bay}' },
  },
  ja: { prompt: '{hero} · {bind:key.ok=Ｚ}で決定。', hero: 'アシ' },
}

test('有缺省文字的变量在词条、普通文本、复数和嵌套消息中按当前界面取值', () => {
  const tr = new I18n('en', pack)
  const scope = new Lifetime('town')
  const set = tr.bindFields(scope)
  const args = { hero: '@hero' }
  assert.equal(tr.t('prompt', args), 'Reed · Press Z to confirm.')
  set({ 'key.ok': 'K', hero: 'Other', city: 'Quay' })
  assert.equal(tr.t('prompt', args), 'Reed · Press K to confirm.')
  assert.equal(tr.t('prompt'), '{hero} · Press K to confirm.')
  assert.equal(tr.t('prompt', { ...args, 'key.ok': 'J' }), 'Reed · Press J to confirm.')
  assert.equal(tr.resolve('Map {bind:city=Bay} / {who}'), 'Map Quay / {who}')
  assert.equal(tr.resolve('@@prompt'), '@prompt')
  assert.equal(tr.t('total', { count: 1 }), '1 ticket to Quay')
  assert.equal(tr.t('total', { count: 2 }), '2 tickets to Quay')
  tr.use('ja')
  assert.equal(tr.t('prompt', args), 'アシ · Kで決定。')
  set({})
  assert.equal(tr.t('prompt', args), 'アシ · Ｚで決定。')
  scope.dispose()
  set({ 'key.ok': 'X' })
  assert.equal(tr.t('prompt', args), 'アシ · Ｚで決定。')
})

test('场景优先级、乱序撤销与相同内容复用。隐藏值变化不冲掉正在显示的文字', () => {
  const tr = new I18n('en', pack)
  const high = new Lifetime('boss'),
    low = new Lifetime('host'),
    last = new Lifetime('last')
  const top = tr.bindFields(high, 4),
    bottom = tr.bindFields(low, -1),
    recent = tr.bindFields(last, 4)
  const base = tr.version
  top({ station: 'Hall', platform: 4 })
  const v = tr.version
  assert.ok(v > base)
  top({ platform: '4', station: 'Hall' })
  bottom({ station: 'Lake', platform: 0 })
  assert.equal(tr.version, v)
  recent({ station: 'Moon' })
  assert.equal(plainSpeech(tr.t('line')), 'Moon 4')
  high.dispose()
  assert.equal(plainSpeech(tr.t('line')), 'Moon 0')
  last.dispose()
  assert.equal(plainSpeech(tr.t('line')), 'Lake 0')
  low.dispose()
  assert.equal(plainSpeech(tr.t('line')), 'Market ?')
})

test('原子写入，绑定不能注入演出指令或把读取转成词典引用', () => {
  const tr = new I18n('en', pack)
  const owner = new Lifetime('text')
  const set = tr.bindFields(owner)
  const data = { station: '@hero', platform: 7 }
  set(data)
  data.station = 'secret'
  const id = tr.version
  for (const value of [Infinity, NaN, {}, null, undefined, '{color:#123456}', 'a\nb', false]) {
    assert.throws(() => set({ platform: 12, station: value }))
  }
  assert.throws(() => set({ 'key name': 0 }))
  assert.throws(() => tr.bindFields(owner, NaN))
  assert.equal(tr.version, id)
  assert.equal(tr.t('line'), '{voice:2}@hero{wait:0.2} 7')
  assert.equal(fieldDefaults('{bind:a=X} {bind:b=Y} {who}'), 'X Y {who}')
  assert.equal(validSpeechMarkup('{bind:key.ok=Z}'), true)
  assert.equal(validSpeechMarkup('{bind:key.ok=}'), false)
  assert.equal(validSpeechMarkup('{bind:hi={shake:2}}'), false)
  assert.equal(fieldDefaults('{wait:2}{reset}'), '{wait:2}{reset}')
  assert.equal(
    typeset('Use {bind:key.ok=Z}')
      .map((g) => g.value)
      .join(''),
    'Use Z',
  )
})

test('翻译可以改缺省键名，漏掉、伪造或重复变量会指出词条。导出保留模板，不泄漏存档值', () => {
  const tr = new I18n('en', pack)
  tr.bindFields(new Lifetime('progress'))({ station: 'secret' })
  const ref = exportTranslation('pier', tr, 'en')
  const revised = (prompt) =>
    readTranslation(ref, { ...ref, locale: 'fr', messages: { ...ref.messages, prompt } })
  assert.equal(revised('{hero} · {bind:key.ok=Entrée}').locale, 'fr')
  for (const prompt of [
    '{hero}',
    '{hero} {bind:key.back=X}',
    '{hero} {bind:key.ok=}',
    '{hero} {bind:key.ok=A} {bind:key.ok=Z}',
  ])
    assert.throws(
      () => revised(prompt),
      (e) => e.reason === 'tags' && e.key.includes('prompt'),
    )
  const line = transcript(tr, ['en']).find((t) => t.key === 'line')
  assert.equal(line.raw, pack.en.line)
  assert.equal(line.plain, 'Market ?')
})
