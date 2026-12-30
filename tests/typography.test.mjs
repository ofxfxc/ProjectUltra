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

test('对白在上下方避开角色，作者坐标优先。没有发言人时正文可利用姓名行', () => {
  const avoid = [{ x: 202, y: 102, w: 80, h: 71 }]
  const bottom = layoutDialogue(line, true, { avoid })
  assert.equal(bottom.bounds.y, 432 - 21 - 178)
  assert.ok(bottom.buttons.every((r) => r.y > bottom.bounds.y))
  const pinned = layoutDialogue(line, true, { avoid, bounds: { y: 5 } })
  assert.equal(pinned.bounds.y, 5)
  const high = layoutDialogue(line, true, { avoid: [...avoid, { x: 140, y: 241, w: 96, h: 108 }] })
  assert.equal(high.bounds.y, 21)
  const plain = layoutDialogue({ ...line, speaker: '' }, true)
  assert.equal(plain.nameSize, 0)
  assert.ok(plain.body.y < high.body.y)
  assert.equal(layoutDialogue(line, true, { nameSize: 0 }).nameSize, 0)
})
test('短句均衡与紧排在同一框内可切换，保留已显字素和手动换行', () => {
  const c = context(),
    box = new DialogueBox()
  const d = { ...line, text: '这个问题。请回答。', choices: [] }
  let rendered
  const style = {
    size: 24,
    bounds: { w: 275 },
    draw: (ctx, p) => {
      rendered = p
    },
  }
  const sample = () => {
    box.layout(c, d, undefined, style)
    box.draw(c, d, 0)
    return rendered.letters
      .filter((g) => !g.y)
      .map((g) => g.value)
      .join('')
  }
  const first = sample()
  assert.equal(first, '这个问题。')
  box.advance(0, new Set(['ok']), new Set())
  style.balance = false
  assert.ok(sample().length > first.length)
  assert.equal(rendered.complete, true)
  style.balance = true
  d.text = '这个问题。请\n回答。'
  assert.equal(sample(), '这个问题。请')
})

test('换头像列不改变正文宽度、选项顺序或分页。点击框不经过头像，两侧边距可切换', () => {
  for (const w of [256, 319, 420, 512, 688, 768])
    for (const h of [128, 166, 178, 240, 432])
      for (const size of [0, 44, 88, 120, 900])
        for (let selected = 0; selected < 5; selected++) {
          const opts = { portraitSize: size, bounds: { w, h }, choicesPerRow: 2 }
          const sample = { ...line, selected }
          const left = layoutDialogue(sample, true, { ...opts, dock: 'top' })
          const right = layoutDialogue(sample, true, { ...opts, dock: 'bottom', portraitSide: 'right' })
          assert.equal(left.bounds.y + right.bounds.y + h, 432)
          assert.equal(left.body.w, right.body.w)
          assert.deepEqual(
            left.buttons.map((b) => b.index),
            right.buttons.map((b) => b.index),
          )
          let prev = right.bounds.x
          for (const b of right.buttons) {
            assert.ok(b.w > 0 && b.x >= prev)
            prev = b.x + b.w
            if (right.face) assert.ok(prev <= right.portraitClip.x)
          }
          if (right.face) assert.ok(right.body.x + right.body.w <= right.portraitClip.x)
        }
  assert.equal(layoutDialogue(line, true, { bounds: { y: 114 }, dock: 'top' }).bounds.y, 114)
})
