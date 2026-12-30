/** @file 地图对话、脚本与战斗结算共用同一个世界。这里直接推进世界时钟，不跳过剧情游标。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { issue, gamePage, importFile } from '../src/maker/files.ts'
import { link, watches, sends } from '../src/maker/editor/board.ts'
import { spareWire } from '../src/maker/editor/court.ts'
import { phrases } from '../src/maker/project/speech.ts'

const kit = {
  files: {
    'src/page.html':
      '<html lang="zh-CN"><title>Game</title>ULTRA_FONT<!-- NOTICES --><!-- SCRIPT --></html>',
    'vendor/NOTICES.txt': 'Copyright',
  },
  script: '/* compiled */',
  font: 'cGl4ZWw=',
}
const words = (text) => ({ 'zh-CN': text, en: 'PRIVATE ' + text, ja: '個人 ' + text })
const say = (text, opt) => ({ text: words(text), ...opt })
const send = (channel, write = 'on') => ({ channel, write })
const tap = (w) => w.step(1 / 60, new Set(), new Set(['ok']))
const who = 'prop-radio'

function radio() {
  const d = fresh()
  d.multilingual = true
  d.pieces = [
    {
      ...newPiece(who, { x: 578, y: 350 }, 'talk'),
      label: words('电台'),
      speech: [
        say('', { auto: true, send: send('A') }),
        say('值班的是谁？', {
          voice: 0,
          speed: 29,
          name: words('听筒'),
          face: 'self',
          tests: [{ key: 'A' }, { key: 'done', off: true }],
          answers: [
            say('说出暗号', { tests: [{ key: 'H' }], send: send('G') }),
            say('把话筒放下', { reply: words('下次再说。') }),
            say('接通', { reply: words('听见了。'), challenge: true, send: send('D', 'toggle') }),
          ],
        }),
        say('没有信号', { tests: [{ key: 'A', off: true }, { key: 'D' }] }),
        say('早安', { tests: [{ key: 'safe' }, { key: 'H' }], any: true, manner: 'gold', face: 'ally' }),
        say('晚安', { tests: [{ key: 'quiet' }] }),
      ],
    },
    { ...newPiece('prop-key', { x: 640, y: 334 }, 'switch'), channel: 'H' },
    { ...newPiece('prop-lamp', { x: 211, y: 334 }, 'idle'), watch: 'D', show: 'on' },
  ]
  return d
}
function run(d = radio()) {
  return new Game(makeGame(readDraft(d)))
}
test('无声事件先执行。按可见编号选分支，读档后继续同一行，回复不重复触发动作', () => {
  const d = radio(),
    game = run(d),
    w = game.world
  assert.equal(issue(d), undefined)
  assert.equal(w.interact(who), true)
  assert.equal(w.has(wire('A')), true)
  assert.equal(w.dialogue.speaker, '听筒')
  assert.equal(w.dialogue.voice, 0)
  assert.equal(w.dialogue.speed, 29)
  assert.equal(w.dialogue.portrait, undefined)
  assert.deepEqual(
    w.dialogue.choices.map((v) => v.text),
    ['把话筒放下', '接通'],
  )
  const data = JSON.parse(JSON.stringify(game.save()))
  const other = run(d)
  assert.equal(other.restore(data), true)
  assert.equal(JSON.stringify(other.world.dialogue), JSON.stringify(w.dialogue))
  tap(other.world)
  assert.equal(other.world.dialogue.text, '下次再说。')
  tap(other.world)
  assert.equal(other.world.dialogue, undefined)
  assert.ok(!other.world.has(wire('D')))
  assert.equal(w.selectChoice(1), true)
  tap(w)
  assert.equal(w.encounter, 'dusk')
  assert.ok(!w.has('done') && !w.has(wire('D')))
  w.resume(true, true)
  assert.ok(w.has('done') && w.has('safe') && !w.has('quiet'))
  assert.ok(w.has(wire('D')))
  assert.equal(w.dialogue.text, '听见了。')
  assert.ok(w.npcs.some((n) => n.id === 'prop-lamp'))
  tap(w)
  assert.equal(w.dialogue.text, '{color:#ffcd57}早安')
  assert.equal(w.dialogue.portrait, '1')
  tap(w)
  assert.ok(!w.dialogue && w.has(wire('D')))
  game.dispose()
  other.dispose()
})
test('败退不会写入选项通道。击败敌人后的分支与和平路线分离', () => {
  for (const won of [false, true]) {
    const game = run(),
      w = game.world
    w.interact(who)
    w.selectChoice(1)
    tap(w)
    w.resume(won, false)
    assert.equal(w.has(wire('D')), won)
    assert.equal(w.has('quiet'), won)
    assert.ok(!w.has('safe'))
    if (won) {
      tap(w)
      assert.equal(w.dialogue.text, '晚安')
    } else assert.equal(w.dialogue, undefined)
    game.dispose()
  }
})
test('选择一条通道可被取消，后续台词读取实际提交的条件', () => {
  const g = run(),
    w = g.world
  g.events.on('script:before', (e) => {
    if (e.data.event.set === wire('A')) e.cancel()
  })
  w.interact(who)
  assert.ok(!w.has(wire('A')))
  assert.equal(w.dialogue, undefined)
  g.dispose()
})

test('原画物件、战斗规则与地图编辑器可以看到对白使用的通道', () => {
  const d = radio(),
    [p, key, light] = d.pieces
  assert.equal(link(p, light), 'D')
  assert.equal(link(key, p), 'H')
  assert.ok(sends(p, 'G') && watches(p, 'H'))
  assert.equal(spareWire(d), 'F')
})
test('三语逐项定位错误，单语发行去除非目标语言的姓名、选项和回答', () => {
  const d = radio()
  const [piece] = d.pieces
  const answer = piece.speech[1].answers[2]
  answer.reply.ja = ''
  assert.deepEqual(issue(d), {
    locale: 'ja',
    key: 'piece.text',
    reason: 'empty',
    piece: 0,
    line: 1,
    answer: 2,
  })
  answer.reply.ja = '{broken}'
  assert.equal(issue(d).reason, 'braces')
  d.multilingual = false
  const html = gamePage(d, kit)
  assert.ok(!html.includes('PRIVATE') && !html.includes('個人') && !html.includes('broken'))
  const restored = importFile(html)
  for (const part of phrases(restored.pieces[0].speech)) assert.equal(part.phrase.en, '')
  assert.equal(restored.pieces[0].speech[1].text['zh-CN'], '值班的是谁？')
})
test('完整工程校验，拒绝畸形动作、越界音色、隐形选项与错误文本', () => {
  const d = radio()
  assertProject(makeGame(readDraft(d)), {
    player: true,
    catalogs: { player: playerMessages },
    languages: ['zh-CN', 'en', 'ja'],
    simulate: 12,
  })
  for (const [key, value] of Object.entries({
    answers: [],
    tests: [{ key: 'Z' }],
    auto: true,
    speed: 200,
    voice: 99,
    send: { channel: 'A', write: 'true' },
    face: 'javascript',
    manner: 'unknown',
    name: words('换\n行'),
  })) {
    const edit = radio()
    edit.pieces[0].speech[1][key] = value
    assert.throws(() => readDraft(edit), new RegExp('speech.1.' + key))
  }
})

test('对白可借用另一物件的表情，保留三语和回应；删图后文字使用全宽', async () => {
  const { conversation, speechText } = await import('../src/maker/project/conversation.ts')
  const { spriteCostume } = await import('../src/player/costume.ts')
  const { subjects } = await import('../src/maker/editor/art/catalog.ts')
  const d = radio()
  const p = d.pieces[0]
  p.speech = [
    say('请回答', {
      face: 'portrait/prop-window',
      expression: 'tender',
      manner: 'wave',
      answers: [{ text: words('喂'), reply: words('是我。') }],
    }),
  ]
  assert.deepEqual(readDraft(d).pieces[0].speech, p.speech)
  const [line] = conversation(p, { 'portrait/prop-window': {} })
  assert.equal(line.portrait, 'prop-window')
  assert.equal(line.choices[0].lines[0].portrait, line.portrait)
  assert.ok(!conversation(p, {})[0].portrait)
  for (const locale of ['zh-CN', 'en', 'ja']) {
    const values = Object.values(speechText(p, locale, ''))
    assert.equal(values.filter((t) => t.startsWith('{wave:2}{face:tender}')).length, 2)
  }
  const poses = (speaking) =>
    spriteCostume({
      place: 'portrait',
      key: '0',
      expression: 'tender',
      speaking,
      x: 0,
      y: 0,
      time: 0,
    }).poses.map((v) => v.name)
  assert.deepEqual(poses(true), ['face.tender.talk', 'face.tender', 'talk', 'idle'])
  assert.deepEqual(poses(false), ['face.tender', 'idle'])
  for (const i of [0, 1])
    assert.ok(subjects(d).some((x) => x.keys[0] === 'portrait/' + i && x.index === i))
  for (const patch of [
    { face: 'portrait/' },
    { face: 'ref' },
    { expression: 'smile}{voice:7' },
    { expression: 'a'.repeat(65) },
    { expression: 4 },
  ]) {
    const copy = structuredClone(d)
    Object.assign(copy.pieces[0].speech[0], patch)
    assert.throws(() => readDraft(copy), /face|expression/)
  }
})
