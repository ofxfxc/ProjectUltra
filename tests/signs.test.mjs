import { test } from 'node:test'
import assert from 'node:assert/strict'
import { signs } from '../src/example/signs.ts'
import { project } from '../src/example/project.ts'
import { I18n, World } from '../src/engine/index.ts'

/** @brief 记录实际绘制的位置和宽度，模拟全角字和半角拉丁字形。 */
function render(i18n, hint) {
  const boxes = [],
    labels = []
  const c = {
    fillRect(x, y, width, height) {
      if (this.fillStyle === '#fffaf3') boxes.push({ x, y, width, height })
    },
    measureText(text) {
      const em = Number.parseInt(this.font)
      return {
        width: Array.from(text).reduce(
          (w, letter) => w + (letter.codePointAt(0) > 255 ? em : em / 2),
          0,
        ),
      }
    },
    fillText(text, x, y, max) {
      const natural = this.measureText(text).width
      const width = Math.min(max, natural)
      labels.push({ text, x, y, max, natural, left: x - width / 2, right: x + width / 2 })
    },
  }
  const world = new World(
    [
      {
        id: 'pier',
        spawn: { x: 354, y: 350 },
        bounds: { x: 0, y: 0, w: 960, h: 432 },
        exits: [
          { x: 220, y: 0, w: 5, h: 5, to: 'pier' },
          { x: 940, y: 0, w: 5, h: 5, to: 'pier' },
        ],
        npcs:
          hint !== undefined
            ? [
                {
                  id: 'helper',
                  name: 'Helper',
                  x: 324,
                  y: 330,
                  lines: [{ text: '...' }],
                  interaction: { promptY: hint - 330, promptX: 30 },
                },
              ]
            : [],
      },
    ],
    0,
    undefined,
    i18n,
  )
  world.record({ set: 'depart' })
  signs(c, world, 0, 200)
  return { boxes, labels }
}

test('三语地名与两个方向的出口牌留出星号、箭头和终章标题，完整容纳日语码头名', () => {
  for (const locale of ['zh-CN', 'en', 'ja']) {
    const { boxes, labels } = render(new I18n(locale, project.locales))
    assert.equal(boxes.length, 4)
    assert.equal(labels.length, 4)
    for (const [i, label] of labels.entries()) {
      const box = boxes[i]
      assert.ok(label.max >= label.natural, label.text)
      assert.ok(label.left >= box.x + 10 && label.right <= box.x + box.width - 10)
      assert.ok(Number.isInteger(label.x))
    }
    assert.ok(labels[0].left > 49)
    assert.ok(labels[1].left > 47 && labels[2].right < 721)
    assert.ok(boxes[0].x + boxes[0].width < boxes[3].x)
  }
})

test('自定义长译名限制最大宽度。出口牌扩展后仍避开滚动地图上的交互键', () => {
  const tr = { t: () => 'Very Long Room Name '.repeat(20) }
  for (const hint of [118, 135, 155, 166, 201, 220]) {
    const { boxes, labels } = render(tr, hint)
    assert.equal(boxes.length, 5)
    assert.ok(boxes[0].x + boxes[0].width <= boxes[3].x - 10)
    assert.ok(labels[1].left > 47 && labels[2].right < 721)
    assert.ok(labels[3].left > boxes[3].x && labels[3].right < boxes[3].x + boxes[3].width)
    assert.equal(labels[4].x, 154)
    assert.ok(Math.abs(labels[1].y - labels[4].y) >= 50)
    assert.equal(labels[2].y, 165)
  }
})
