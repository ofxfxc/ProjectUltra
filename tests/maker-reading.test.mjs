/** @file 作者试读与对象脚本共享 World。测试用同一组数据分别排版、代入结算和正式启动。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { originalMap } from '../src/maker/project/placement.ts'
import { Book } from '../src/maker/editor/speech/book.ts'
import { Recital } from '../src/maker/editor/speech/reading.ts'
import { maxSpeech } from '../src/maker/project/speech.ts'

const line = (text, other) => ({ text: { 'zh-CN': text, en: text + '!', ja: text + '。' }, ...other })
const at = 'prop-elevator'
function project() {
  const d = fresh()
  const p = { ...newPiece(at, { x: 540, y: 331 }, 'talk'), ...line('原稿'), show: 'on', watch: 'F' }
  d.rooms = [{ id: 'room-floor', map: originalMap(), pieces: [p] }]
  return {
    draft: d,
    id: at,
    locale: 'zh-CN',
    room: 'room-floor',
    flags: [],
    rows: [
      line('离开', {
        tests: [{ key: 'done', off: true }],
        answers: [
          line('留下', { reply: line('好吧').text }),
          line('呼叫', { tests: [{ key: 'E' }], challenge: true, send: { channel: 'D', write: 'on' } }),
        ],
      }),
      line('抵达', { tests: [{ key: 'D' }] }),
    ],
  }
}

test('编辑与撤销只发生在工作副本。移动项时身份、条件和译文一起移动', () => {
  const s = project()
  const p = s.draft.rooms[0].pieces[0]
  const b = new Book({ ...p, speech: s.rows }, 'zh-CN')
  assert.ok(b.select(0, 1))
  assert.equal(b.answer.text.ja, '呼叫。')
  assert.equal(b.shift(1), false)
  assert.ok(b.shift(-1))
  assert.equal(b.pick, 0)
  assert.equal(b.answer.text.en, '呼叫!')
  assert.ok(b.answer.challenge)
  b.update((_, a) => {
    a.text.ja = '移'
  }, 'caption')
  b.update((_, a) => {
    a.text.ja = '移動'
  }, 'caption')
  assert.ok(b.undo())
  assert.equal(b.answer.text.ja, '呼叫。')
  assert.ok(b.undo(true))
  assert.equal(b.answer.text.ja, '移動')
  assert.ok(b.remove())
  assert.equal(b.pick, -1)
  assert.ok(b.insert(true))
  assert.ok(b.shift(-1))
  b.act((d) => {
    d.challenge = true
  })
  assert.ok(!b.rows[1].challenge)
  assert.ok(b.undo())
  assert.ok(b.undo())
  assert.equal(b.index, 1)
  assert.equal(b.select(-1), false)
  assert.equal(b.select(0, 3), false)
  assert.deepEqual(s, projectWithId(s.draft.id))
  function projectWithId(id) {
    const other = project()
    other.draft.id = id
    return other
  }
})

test('行、分支均有边界。输入失败不改旧稿，删光选项后才允许改成自动事件', () => {
  const b = new Book(project().draft.rooms[0].pieces[0], 'zh-CN')
  assert.equal(b.row.text['zh-CN'], '原稿')
  assert.equal(b.remove(), false)
  for (let i = 0; i < maxSpeech.answers; i++) assert.ok(b.option())
  assert.equal(b.option(), false)
  assert.throws(
    () =>
      b.update((l) => {
        l.auto = true
      }),
    /auto/,
  )
  assert.ok(!b.row.auto)
  for (let i = 0; i < maxSpeech.answers; i++) {
    b.select(0, 0)
    b.remove()
  }
  assert.equal(b.row.answers, undefined)
  b.update((l) => {
    l.auto = true
  })
  assert.equal(b.option(), false)
  for (let i = 1; i < maxSpeech.lines; i++) assert.ok(b.insert())
  assert.equal(b.insert(), false)
  assert.equal(b.rows.length, maxSpeech.lines)
})

test('排版试样允许看隐藏物件和不可选的分支，不触发战斗，不推进进度', () => {
  const s = project()
  for (const answer of [-1, 0, 1]) {
    const r = new Recital({ ...s, locale: 'en', index: 0, answer })
    assert.equal(r.world.room.id, s.room)
    assert.ok(r.started)
    assert.equal(r.world.dialogue.text, answer === 0 ? '好吧!' : '离开!')
    assert.equal(r.world.dialogue.choices.length, answer === 0 ? 0 : 2)
    assert.equal(r.next(), false)
    assert.equal(r.world.encounter, undefined)
    assert.equal(r.active('D'), false)
    r.dispose()
  }
  const hidden = new Recital(s)
  assert.ok(!hidden.started)
  hidden.dispose()
})

test('试读按可见性、选项和胜负结算，离开试读不影响下一次开始', () => {
  const s = project()
  for (const result of ['safe', 'quiet', 'lost']) {
    const r = new Recital({ ...s, flags: ['F', 'E'] })
    assert.equal(r.world.dialogue.choices.length, 2)
    assert.equal(r.finish(result), false)
    assert.equal(r.active('D'), false)
    assert.equal(r.next(2), false)
    assert.equal(r.next(1), true)
    assert.equal(r.world.encounter, 'dusk')
    assert.equal(r.active('D'), false)
    assert.equal(r.finish(result), true)
    assert.equal(r.active('D'), result !== 'lost')
    assert.equal(r.world.dialogue?.text, result === 'lost' ? undefined : '抵达')
    r.dispose()
  }
  const r = new Recital({ ...s, flags: ['F'] })
  assert.deepEqual(
    r.world.dialogue.choices.map((c) => c.text),
    ['留下'],
  )
  assert.ok(r.next(0))
  assert.equal(r.world.dialogue.text, '好吧')
  r.next()
  assert.equal(r.world.dialogue, undefined)
  r.dispose()
})
