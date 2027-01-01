/** @file 校对各出图规格和不允许成为文件名的外部输入。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { jobs, plates } from '../tools/artwork/plates.ts'

const languages = [
  { locale: 'zh-CN', suffix: 'schinese' },
  { locale: 'en', suffix: 'english' },
  { locale: 'ja', suffix: 'japanese' },
]
test('商店四个画幅和库中的标题按语言分别绘制，公共图只出一份', () => {
  assert.deepEqual(
    Object.entries(plates).map(([id, p]) => [id, p.width, p.height]),
    [
      ['header', 920, 430],
      ['small', 462, 174],
      ['main', 1232, 706],
      ['vertical', 748, 896],
      ['background', 1438, 810],
      ['capsule', 600, 900],
      ['banner', 920, 430],
      ['hero', 3840, 1240],
      ['logo', 1280, 720],
      ['shortcut', 256, 256],
      ['app', 184, 184],
      ['cover', 630, 500],
    ],
  )
  const list = jobs(languages)
  assert.equal(list.length, 28)
  assert.equal(new Set(list.map((item) => item.file)).size, list.length)
  assert.equal(list.filter((item) => !item.locale).length, 4)
  assert.deepEqual(
    jobs(languages, ['small', 'app', 'small']).map((item) => item.file),
    ['store/small_schinese.png', 'store/small_english.png', 'store/small_japanese.png', 'icons/app.jpg'],
  )
})
test('画笔不能通过语言标签、后缀或画幅名写出目录，重复项没有覆盖顺序', () => {
  for (const bad of [
    null,
    {},
    [],
    ['en'],
    new Array(49).fill(languages[0]),
    [languages[0], languages[0]],
    [...languages, { locale: 'pt', suffix: 'english' }],
    [...languages, { locale: 'ZH-cn', suffix: 'another' }],
    [{ locale: 'en"><div', suffix: 'eng' }],
    [{ locale: 'zh', suffix: '../../unsafe' }],
    [{ locale: 'ja', suffix: 'unsafe.png' }],
    [{ locale: 'en', suffix: 'English' }],
  ])
    assert.throws(() => jobs(bad), /语言/)
  for (const bad of [[], ['main', '__proto__'], ['constructor'], ['../store']])
    assert.throws(() => jobs(languages, bad), /画幅/)
})
