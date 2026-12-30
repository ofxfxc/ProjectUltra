import test from 'node:test'
import assert from 'node:assert/strict'
import { I18n, EventBus, EventScope } from '../src/engine/index.ts'
import { SpeechTrack } from '../src/engine/encounter/speech.ts'
import {
  foeAnchor,
  layoutBubble,
  styles,
  prepareSpeech,
  balloon,
  invalidateBubble,
} from '../src/player/index.ts'

const none = new Set(),
  skip = new Set(['ok']),
  silent = () => {}
const dialogue = (text, source = 0, hold = 1) =>
  new SpeechTrack({ i18n: new I18n('en'), enemies: [{ name: 'G' }, { name: 'M' }, { name: 'K' }] }, [
    { source, lines: [{ text, hold, bubble: 'loud' }] },
  ])
function canvas() {
  const marks = []
  return {
    marks,
    save() {},
    restore() {},
    fillText(...args) {
      marks.push(args)
    },
    fillRect() {},
    measureText() {
      return { width: parseInt(this.font) }
    },
  }
}
test('安全区覆盖全部阵形。长台词的每一页都在说话者和队伍之间', () => {
  for (let n = 1; n <= 3; n++)
    for (let party = 1; party <= 3; party++)
      for (let i = 0; i < n; i++) {
        const frame = dialogue('不会盖住伙伴的长句子。'.repeat(18), i).frame
        const at = foeAnchor(n, i)
        const { body, tip, pages, ends, padding, size, lineHeight } = layoutBubble(
          canvas(),
          frame,
          at,
          party,
          n,
        )
        assert.ok(body.x >= (party === 1 ? 188 : 236))
        assert.ok(tip.x < at.x - 36 && tip.y >= body.y && tip.y <= body.y + body.h)
        assert.ok(body.x + body.w < tip.x)
        assert.ok(body.y >= 10 && body.y + body.h <= 250)
        assert.ok(ends.length > 1)
        assert.equal(ends.at(-1), frame.glyphs.length)
        for (const page of pages)
          for (const g of page) {
            assert.ok(g.y + lineHeight <= body.h)
            assert.ok(g.x + size + 2 * padding <= body.w)
          }
      }
})
test('快进只显示当前页，下一次确认才翻页。改变字号与重排不会重置发言者', () => {
  const track = dialogue('甲乙丙丁戊己')
  const press = () => track.advance(0, skip, none, silent)
  for (const ends of [[0, 6], [1, 1, 6], [7], [3.5, 6], []])
    assert.throws(() => track.setPages(ends), RangeError)
  track.setPages([2, 4, 6])
  press()
  assert.equal(track.frame.text, '甲乙')
  assert.ok(track.frame.done)
  press()
  assert.equal(track.frame.page, 1)
  assert.ok(!track.frame.done)
  track.setPages([2, 5, 6])
  press()
  assert.equal(track.frame.text, '甲乙丙丁戊')
  assert.equal(track.frame.page, 1)
  track.advance(1.1, none, none, silent)
  assert.equal(track.frame.page, 2)
  press()
  assert.equal(track.frame.text, '甲乙丙丁戊己')
  press()
  assert.equal(track.active, false)
})
test('主题按组件名路由，按战况覆盖。作者可换画外壳并复用文字，字体重测不重置剧情', () => {
  const track = dialogue('甲\n乙\n丙\n丁\n戊', 1)
  const battle = {
    stage: 'speech',
    combat: { party: [1, 2, 3], enemies: [1, 2] },
    get speech() {
      return track.frame
    },
    setSpeechPages: (v) => track.setPages(v),
  }
  const c = canvas()
  let view
  const theme = {
    base: { size: 12 },
    variants: {
      loud: {
        width: 120,
        height: 80,
        font: 'Custom',
        size: 20,
        align: 'center',
        rows: 2,
        draw(ctx, v) {
          view = v
          assert.equal(ctx, c)
          v.drawText()
        },
      },
    },
    resolve: (b, l) => ({ color: b === battle && l.source === 1 ? 'orange' : 'red', tail: 0 }),
  }
  prepareSpeech(c, battle, theme)
  assert.equal(track.frame.pages, 3)
  track.advance(0, skip, none, silent)
  invalidateBubble(c)
  balloon(c, battle, [foeAnchor(2, 0), foeAnchor(2, 1)], theme)
  assert.deepEqual(
    c.marks.map((x) => x[0]),
    ['甲', '乙'],
  )
  assert.equal(view.body.w, 120)
  assert.equal(view.body.h, 80)
  assert.equal(view.tip.x, view.body.x + 120)
  assert.equal(view.size, 20)
  assert.equal(view.anchor.y, foeAnchor(2, 1).y)
  assert.equal(view.anchor.y, 180) // 下方敌人留出选令时抬高的角色面板
  assert.equal(c.fillStyle, 'orange')
  assert.match(c.font, /20px Custom/)
  assert.equal(view.line.page, 0)
  assert.equal(view.line.bubble, 'loud')
})
test('只有换行、空字符串和极端容器有稳定页界', () => {
  for (const text of ['', '\n'.repeat(12), '\n\n\n\n  甲\n\n\n\n  乙 ']) {
    const track = dialogue(text)
    const plan = layoutBubble(canvas(), track.frame, { x: 0, y: 0 }, 3, 3, {
      width: 0,
      height: -1,
      area: { w: 20, h: 0 },
      size: 200,
      padding: 100,
      tail: 900,
    })
    track.setPages(plan.ends)
    assert.ok(plan.size > 0 && plan.body.h <= plan.area.h)
    for (let i = 0; i < 20 && track.active; i++) track.advance(0, skip, none, silent)
    assert.equal(track.active, false)
  }
})

test('气泡脚本报错时回退到默认布局并显示当前页，记录来源', async () => {
  const { EventBus } = await import('../src/engine/index.ts')
  const track = dialogue('Ready')
  track.advance(0, skip, none, silent)
  const battle = { events: new EventBus(), speech: track.frame }
  const c = canvas()
  balloon(c, battle, [foeAnchor(1, 0)], {
    base: {
      draw() {
        throw Error('paint')
      },
    },
    resolve() {
      throw Error('layout')
    },
  })
  assert.ok(c.marks.length)
  assert.deepEqual(
    battle.events.diagnostics.issues.map((i) => [i.site, i.owner]),
    [
      ['style', 'loud'],
      ['draw', 'loud'],
    ],
  )
})

test('热插拔样式在分页前生效，影响本战斗和当前发言者，卸载后还原', () => {
  const events = new EventBus(),
    scope = new EventScope(events, 'reading')
  const t = dialogue('甲乙丙丁戊己庚辛壬癸'.repeat(4), 1)
  const b = {
    stage: 'speech',
    combat: { party: [1], enemies: [1, 2] },
    events,
    get speech() {
      return t.frame
    },
    setSpeechPages: (pages) => t.setPages(pages),
  }
  let sampled
  const c = canvas(),
    theme = {
      base: {
        size: 14,
        draw: (_c, v) => {
          sampled = v
        },
      },
    }
  const draw = () => {
    prepareSpeech(c, b, theme)
    balloon(c, b, [foeAnchor(2, 0), foeAnchor(2, 1)], theme)
    assert.equal(sampled.pages.length, b.speech.pages)
    return sampled.pages.length
  }
  const n = draw()
  styles.bubble.patch(scope, (style, { line }) =>
    line.source === 1 ? { ...style, size: 24, rows: 1 } : style,
  )
  styles.bubble.patch(scope, () => null)
  assert.ok(draw() > n)
  assert.equal(sampled.size, 24)
  assert.equal(events.diagnostics.issues[0].site, 'style.bubble')
  assert.equal(styles.bubble.resolve(new EventBus(), { size: 14 }, {}).size, 14)
  scope.dispose()
  assert.equal(draw(), n)
  assert.equal(sampled.size, 14)
})

test('加载无关词典时保留气泡页、口型、停顿和已读字素。同文的下一条发言仍独立计时', () => {
  const i18n = new I18n('en', { en: { line: 'A💌{wait:0.25}B' }, ja: { line: '手紙' } })
  const speech = new SpeechTrack({ i18n, enemies: [{ name: 'A' }] }, [
    {
      source: 0,
      lines: [
        { text: '@line', hold: 1 },
        { text: '@line', hold: 1 },
      ],
    },
  ])
  speech.setPages([2, 3])
  speech.advance(0.1, skip, none, silent)
  assert.equal(speech.frame.text, 'A💌')
  assert.equal(speech.frame.full, 'A💌B')
  speech.advance(0.4, none, none, silent)
  const current = speech.frame
  i18n.add({ en: { other: 'new key' } })
  assert.deepEqual(speech.frame, current)
  assert.equal(speech.frame.glyphs, current.glyphs)
  speech.advance(0.61, none, none, silent)
  assert.equal(speech.frame.page, 1)
  speech.advance(0.01, skip, none, silent)
  speech.advance(0.01, skip, none, silent)
  assert.equal(speech.frame.shown, 0)
  assert.notEqual(speech.frame.glyphs, current.glyphs)
  i18n.use('ja')
  assert.equal(speech.frame.full, '手紙')
})

test('同伴离开时，长对白的断行和页界不随尖角移动而变化', () => {
  const line = dialogue('还要等多久？在下一盏灯亮起来之前，我会一直等。'.repeat(9), 1).frame
  const dock = { x: 560, y: 102, clearance: 116 }
  const style = { width: 254, rows: 3 }
  const final = layoutBubble(canvas(), line, dock, 2, 1, style)
  for (let i = 0; i <= 24; i++) {
    const anchor = { x: 572, y: 60, clearance: 63 + i * 2, dock }
    const plan = layoutBubble(canvas(), line, anchor, 2, 1, style)
    assert.equal(plan.tip.x, anchor.x - anchor.clearance)
    assert.ok(plan.body.x >= 236)
    assert.deepEqual(plan.pages, final.pages)
    assert.deepEqual(plan.ends, final.ends)
  }
  const fixed = { ...style, area: { x: 248, y: 28, w: 190, h: 196 } }
  const at = layoutBubble(canvas(), line, { x: 572, y: 60, clearance: 63, dock }, 2, 1, fixed)
  assert.equal(at.tip.x, 438)
})
