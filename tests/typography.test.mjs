import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DialogueBox, layoutDialogue, fitLabel } from '../src/player/index.ts'

const line = {
  speaker: 'A',
  portrait: 'a',
  text: '午夜，雨。',
  selected: 0,
  choices: Array.from('东西南北中', (text) => ({ text })),
}
function context() {
  return {
    save() {},
    restore() {},
    font: '10px sans-serif',
    measureText(text) {
      return { width: parseInt(this.font) * Array.from(new Intl.Segmenter().segment(text)).length }
    },
  }
}

test('窄面板、巨幅头像和极端字号都保留正文和控件的独立列', () => {
  for (const w of [256, 420, 688, 768])
    for (const h of [128, 180, 250, 432]) {
      for (const selected of [0, 3, 4])
        for (const choicesPerRow of [1, 2, 3, 9]) {
          const g = layoutDialogue({ ...line, selected }, true, {
            bounds: { x: 800, y: 700, w, h },
            choicesPerRow,
            size: 75,
            choiceSize: 44,
            nameSize: 40,
            portraitSize: 300,
            lineHeight: NaN,
          })
          assert.ok(g.bounds.x + w <= 768 && g.bounds.y + h <= 432)
          const last = g.body.y + (g.rows - 1) * g.lineHeight + g.size / 2
          assert.ok(g.buttons.some((b) => b.index === selected && b.action === 'choice'))
          assert.ok(g.body.w >= g.size)
          for (const r of g.buttons) {
            assert.ok(r.x >= g.face.x + g.face.w)
            assert.ok(r.x + r.w <= g.bounds.x + w && r.y + r.h <= g.bounds.y + h)
            assert.ok(r.y + 8 >= last)
            assert.ok(r.w > 0)
          }
        }
    }
})
test('头像下方不会误选。自定义组件与点击共用一处布局，字体加载不重播已读正文', () => {
  const box = new DialogueBox(),
    c = context(),
    face = () => {}
  let render
  const theme = (d) => ({
    bounds: { x: 10, y: 150, w: 585, h: 198 },
    choicesPerRow: 2,
    size: d.portrait ? 26 : 24,
    draw: (_c, frame) => {
      render = frame
    },
  })
  box.layout(c, line, face, theme)
  box.advance(0, new Set(['ok']), new Set())
  box.draw(c, line, 0, face)
  assert.equal(render.complete, true)
  assert.equal(render.layout, box.geometry)
  const { face: r, buttons } = render.layout
  assert.equal(box.pick(r.x + 20, buttons[0].y + 8, line), undefined)
  for (const btn of buttons) assert.equal(box.pickTarget(btn.x + 5, btn.y + 10), btn)
  box.invalidate()
  box.layout(c, line, face, theme)
  assert.ok(box.complete)
})
test('长标签优先缩字号，再按字素裁切。组合字符、旗帜和家庭表情保持完整', () => {
  const c = context()
  assert.deepEqual(fitLabel(c, 'abc', 54, 20), { size: 18, width: 54, value: 'abc' })
  assert.equal(fitLabel(c, 'é🇨🇳👨‍👨‍👦‍👦茶鸡', 40, 10).value, 'é🇨🇳👨‍👨‍👦‍👦…')
  assert.equal(fitLabel(c, 'abc', 5, 20).value, '')
  assert.equal(c.font, '10px sans-serif')
})
