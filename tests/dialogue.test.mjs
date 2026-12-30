import { test } from 'node:test'
import assert from 'node:assert/strict'
import { typeset, spokenBetween, glyphOffset, I18n } from '../src/engine/index.ts'
import { SpeechTrack } from '../src/engine/encounter/speech.ts'
import { balloon } from '../src/player/speech.ts'
import { Game, World } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { styles, DialogueBox } from '../src/player/index.ts'
import { StoryUI } from '../src/player/story.ts'

const none = new Set()
function canvas(advance = 12) {
  const drawn = []
  return {
    drawn,
    save() {},
    restore() {},
    fillRect() {},
    measureText: () => ({ width: advance }),
    fillText: (glyph, x, y) => drawn.push({ glyph, x, y }),
  }
}

test('音色、表情、静音和标点按字素生效，支持扩展声线与可重放抖动', () => {
  const glyphs = typeset(
    '{voice:99}{face:shock}{shake:12}{wave:4}e\u0301... \n🥁{voice:off}静{voice:28}音{reset}中',
    30,
    2,
  )
  assert.equal(glyphs[0].value, 'e\u0301')
  assert.equal(glyphs[0].face, 'shock')
  assert.equal(glyphs[0].shake, 10)
  assert.equal(spokenBetween(glyphs, 0, 8).voice, 99)
  assert.equal(spokenBetween(glyphs, 1, 8), undefined)
  assert.equal(spokenBetween(glyphs, 7, 9).voice, 28)
  assert.equal(glyphs.at(-1).voice, 2)
  assert.equal(glyphs.at(-1).face, undefined)
  assert.deepEqual(glyphOffset(glyphs.at(-1), 1, 0.2), { x: 0, y: 0 })
  const a = glyphOffset(glyphs[0], 0, 0.4)
  assert.deepEqual(a, glyphOffset(glyphs[0], 0, 0.4))
  assert.ok(Number.isInteger(a.x) && Number.isInteger(a.y))
})
test('敌方口型遇到停顿自动停止，按键快进不会触发末字发声', () => {
  const tr = new I18n('en', { en: { talk: '{face:sad}A!{wait:1}{face:smile}B' }, ja: { talk: 'おや' } })
  const track = new SpeechTrack({ i18n: tr, enemies: [{ name: 'Bob' }] }, [
    { source: 0, lines: [{ text: '@talk', voice: 8 }] },
  ])
  const events = []
  const advance = (dt, ...keys) => track.advance(dt, new Set(keys), none, (...e) => events.push(e))
  advance(0)
  assert.equal(track.frame.face, 'sad')
  assert.ok(track.frame.talking)
  advance(0.3)
  assert.equal(track.frame.text, 'A!')
  assert.ok(!track.frame.talking)
  advance(0, 'back')
  assert.equal(track.frame.text, 'A!B')
  assert.equal(track.frame.face, 'smile')
  assert.equal(track.frame.talking, false)
  tr.use('ja')
  assert.equal(track.frame.full, 'おや')
  assert.equal(track.frame.shown, 0)
  advance(0, 'ok')
  advance(0, 'ok')
  assert.equal(track.active, false)
  assert.deepEqual(events, [['talk', 8]])
})
test('战斗气泡分多页时按源字素索引显示，保留换行后的末页', () => {
  const c = canvas(60)
  const glyphs = typeset('  一\n二\n三\n四\n  五六七\n')
  const b = { speech: { source: 0, glyphs, shown: 2, clock: 0 } }
  const draw = () => {
    c.drawn.length = 0
    balloon(c, b, [{ x: 610, y: 130 }])
    return c.drawn.map((e) => e.glyph).join('')
  }
  assert.equal(draw(), '')
  b.speech.shown = 3
  assert.equal(draw(), '一')
  b.speech.shown = glyphs.length
  assert.equal(draw(), '五六七')
})
test('触摸对话分页时不提前选择，左右页箭头只移动光标', () => {
  const c = canvas(200)
  const ui = new StoryUI(c, {})
  const d = {
    speaker: '…',
    text: '1234567890',
    selected: 0,
    choices: ['a', 'b', 'c', 'd', 'e'].map((text) => ({ text })),
  }
  const game = {
    world: {
      dialogue: d,
      selectChoice: (index) => {
        d.selected = index
      },
    },
  }
  const tap = (x) => ui.touch(game, { x, y: 166 })
  const next = () => ui.box.advance(0, new Set(['ok']), none)
  assert.equal(tap(705), false)
  assert.ok(next())
  assert.equal(tap(705), false)
  assert.ok(next())
  assert.equal(tap(705), false)
  assert.ok(next())
  // 选项显示后点击空处、不可用的上一页和正文都不应发出确认。
  assert.equal(tap(48), true)
  assert.equal(tap(31), true)
  assert.equal(ui.touch(game, { x: 466, y: 93 }), true)
  assert.equal(d.selected, 0)
  assert.equal(tap(705), true)
  assert.equal(d.selected, 3)
  assert.equal(tap(540), false)
  assert.equal(d.selected, 4)
  assert.equal(tap(62), true)
  assert.equal(d.selected, 0)
  assert.equal(next(), false)
})

test('世界主题热替换后头像和选项同步排版，损坏的画笔只记录诊断，正文保留', () => {
  const g = new Game(project),
    c = canvas()
  Object.assign(c, { translate() {}, scale() {} })
  const line = { text: 'Hello', speaker: 'A', portrait: 'bad', choices: [{ text: 'Yes' }], selected: 0 }
  const box = new DialogueBox(),
    broken = () => {
      throw Error('no texture')
    }
  styles.dialogue.patch(g.world.scene, (s) => ({ ...s, size: 16, portraitSize: 54, draw: broken }))
  box.layout(c, line, broken, broken, g)
  assert.equal(box.geometry.size, 16)
  assert.equal(box.geometry.face.w, 54)
  const button = box.geometry.buttons[0]
  assert.ok(button.x > box.geometry.face.x + box.geometry.face.w)
  box.advance(5, none, none)
  box.draw(c, line, 0, broken)
  assert.equal(box.pickTarget(button.x + 2, button.y + 2).index, 0)
  assert.deepEqual(
    g.diagnostics.issues.map((d) => d.site),
    ['style', 'draw', 'portrait'],
  )
  assert.ok(c.drawn.some(({ glyph }) => glyph === 'H'))
  g.world.travel('cape')
  box.layout(c, line, broken, {}, g)
  assert.equal(box.geometry.face.w, 88)
})

test('脚本交谈对象使用稳定 ID，即使台词改成他人代读', () => {
  const w = new World([
    {
      id: 'dock',
      spawn: { x: 12, y: 25 },
      npcs: [{ id: 'wood', x: 51, y: 24, name: '木牌', lines: [{ speaker: '队长', text: '船期' }] }],
    },
  ])
  assert.equal(w.interlocutor, undefined)
  assert.ok(w.interact('wood'))
  assert.equal(w.interlocutor, 'wood')
  assert.equal(w.dialogue.speaker, '队长')
  w.step(1 / 60, none, new Set(['ok']))
  assert.equal(w.interlocutor, undefined)
})
