/** @file 分支核对使用公开稿和运行词典，和实机播放共享同一组键。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { stitch } from '../src/maker/examples/stitch/index.ts'
import { publicDraft } from '../src/maker/files.ts'
import { scriptReport } from '../src/maker/publish/script.ts'

const words = (text) => ({ 'zh-CN': text, en: 'Private English', ja: 'Private Japanese' })
test('单语作品排除未选语种。父行与分支的条件分开，默认遭遇只交给选项，回复追到其所属选项', () => {
  const d = fresh('zh-CN')
  d.multilingual = false
  d.pieces = [
    {
      ...newPiece('prop-stone', { x: 578, y: 350 }, 'talk'),
      speech: [
        { text: words(''), auto: true, send: { channel: 'D', write: 'toggle' } },
        {
          text: words('藏好。'),
          manner: 'gold',
          challenge: true,
          tests: [{ key: 'A' }, { key: 'done', off: true }],
          any: true,
          answers: [
            { text: words('试试'), tests: [{ key: 'B' }], reply: words('别动。') },
            { text: words('躲开') },
          ],
        },
      ],
    },
  ]
  const s = scriptReport(publicDraft(d))
  assert.deepEqual(s.languages, ['zh-CN'])
  assert.doesNotMatch(JSON.stringify(s), /Private English|Private Japanese/)
  const cue = (k) => s.cues.find((c) => c.key === 'prop-stone.line.' + k)
  assert.equal(cue(0).effects, 'D ← toggle')
  assert.equal(cue(1).when, 'A | !done')
  assert.ok(!cue(1).effects)
  for (let i = 0; i < 2; i++) assert.equal(cue('1.pick.' + i).effects, 'battle → dusk')
  assert.equal(cue('1.pick.0').when, 'B')
  assert.equal(cue('1.pick.0.reply').parent, cue('1.pick.0').key)
  const line = s.text.find((t) => t.key === cue(1).key)
  assert.equal(line.plain, '藏好。')
  assert.equal(line.raw, '{color:#ffcd57}藏好。')
})
test('保留所有已选语种、复数、商店前置、敌人出招、分镜和三种结局，移除已暂停的店主台词', () => {
  const d = stitch('zh-CN', 'pier-1700000000000017')
  const s = scriptReport(publicDraft(d))
  assert.deepEqual(s.languages, ['zh-CN', 'en', 'ja'])
  const ids = new Set(s.cues.map((c) => c.key))
  for (const lang of s.languages) {
    const text = new Set(s.text.filter((t) => t.locale === lang).map((t) => t.key))
    for (const k of ids) assert.ok(text.has(k), lang + ' ' + k)
  }
  for (const c of s.cues) if (c.parent) assert.ok(ids.has(c.parent), c.parent)
  assert.ok(s.text.some((t) => t.form === 'one'))
  assert.deepEqual(new Set(s.text.map((t) => t.source)), new Set(['engine', 'player', 'project']))
  assert.ok(s.cues.some((c) => c.kind === 'caption'))
  assert.equal(s.cues.find((c) => c.kind === 'recipe' && c.trigger === 'clasp').when, 'read inch')
  assert.ok(
    s.cues.some(
      (c) => c.actor === 'enemy-1' && c.kind === 'move' && c.effects.includes('lock → attack'),
    ),
  )
  const ends = s.cues.filter((c) => c.actor === 'prop-lookout' && c.kind === 'choice')
  assert.deepEqual(
    ends.map((c) => c.effects),
    ['I ← on', 'J ← on', 'O ← on'],
  )
  assert.equal(ends[2].when, 'B')
  d.supplies.shops[0].front.paused = true
  const hidden = scriptReport(publicDraft(d))
  assert.ok(!hidden.text.some((t) => t.key.includes('.front.')))
  assert.ok(!hidden.cues.some((c) => c.kind === 'recipe'))
})
