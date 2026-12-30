import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { styles, layoutDialogue } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { readSpeechStyle, dialogueSizes, dialogueColors } from '../src/maker/project/speech-style.ts'
import { t } from '../src/maker/examples/film-lines.ts'

const panel = {
  dock: 'bottom',
  portraitSide: 'right',
  portraitSize: 60,
  nameSize: 0,
  size: 26,
  height: 165,
  border: '#dd6688',
  choicesPerRow: 1,
}
function scene() {
  const d = fresh()
  const p = newPiece('prop-old', { x: 182, y: 288 }, 'talk')
  const text = t('同一句话', 'Same', '同じ')
  p.speech = [
    { text, face: 'hero', panel, answers: [{ text, reply: text }, { text }] },
    { text, face: 'hero' },
  ]
  d.pieces = [p]
  return d
}
test('样式键独立于显示文本。选项回复继承，跨语言、存读档和下一句不会错用上一句样式', () => {
  const d = readDraft(scene())
  assert.deepEqual(d.pieces[0].speech[0].panel, panel)
  const g = new Game(makeGame(d)),
    w = g.world
  assert.equal(w.interact('prop-old'), true)
  function style() {
    const line = w.dialogue
    const base = { bounds: { w: 590 }, font: 'fantasy' }
    const style = styles.dialogue.resolve(g.events, base, { line, game: g })
    assert.equal(style.font, 'fantasy')
    return layoutDialogue(line, true, style)
  }
  const a = style()
  assert.equal(a.bounds.w, 590)
  assert.equal(a.bounds.y, 246)
  assert.equal(a.nameSize, 0)
  assert.equal(a.size, 26)
  assert.ok(a.face.x > a.body.x)
  assert.equal(a.buttons.at(-1).action, 'next')
  const ok = () => w.step(1 / 60, new Set(), new Set(['ok']))
  ok()
  assert.equal(style().size, 26)
  assert.ok(w.dialogue.layout)
  const snapshot = g.save()
  assert.ok(g.restore(snapshot))
  assert.equal(style().size, 26)
  ok()
  assert.equal(w.dialogue.layout, undefined)
  assert.equal(style().size, 24)
  assert.ok(style().face.x < style().body.x)
  g.dispose()
})
test('逐项拒绝越界尺寸和无法在浏览器重现的色值，诊断保留台词路径', () => {
  for (const [key, [lo, hi]] of Object.entries(dialogueSizes)) {
    for (const n of [lo, hi]) assert.equal(readSpeechStyle({ [key]: n }, 'test')[key], n)
    for (const n of [lo - 1, hi + 1, '14', NaN, Infinity, 0.5]) {
      assert.throws(() => readSpeechStyle({ [key]: n }, 'line.panel'), new RegExp('line.panel.' + key))
    }
  }
  for (const k of dialogueColors)
    for (const c of ['#eee', '#ffffffaa', 'olive', 42])
      assert.throws(() => readSpeechStyle({ [k]: c }, 'panel'))
  for (const bad of [{ portraitSide: 'above' }, { nameSize: 9 }, { dock: 'start' }]) {
    const d = scene()
    d.pieces[0].speech[0].panel = bad
    assert.throws(() => readDraft(d), /panel/)
  }
})
