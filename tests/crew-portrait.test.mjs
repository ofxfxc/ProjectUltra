/** @file 后续席位与旧稿使用同样的挂件、预览、头像和表情槽。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { layers } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { conversation } from '../src/maker/project/conversation.ts'
import { defaultPin, anchorForSeat } from '../src/maker/project/pin.ts'
import { pinOwner } from '../src/maker/project/attachments.ts'
import { seats, newCrew, newMember } from '../src/maker/project/crew/model.ts'
import { Board } from '../src/maker/editor/board.ts'
function setup(count = 6) {
  const d = fresh()
  d.crew = { ...newCrew(), members: seats.map((_, i) => newMember(i)), count }
  const text = { 'zh-CN': '你好', en: 'Hi', ja: 'やあ' }
  const guide = newPiece('prop-call', { x: 222, y: 326 }, 'talk')
  guide.speech = ['hero', 'ally', '$ally2', '$ally3', '$ally4', '$ally5'].map((face) => ({
    text,
    face,
    answers: [{ text, reply: text }],
  }))
  d.pieces = [
    guide,
    {
      ...newPiece('prop-star', { x: 141, y: 312 }, 'idle'),
      show: 'always',
      solid: false,
      pin: defaultPin('$ally4'),
    },
  ]
  return d
}
test('所有席位使用自己的头像，回复跟随说话人。漏写编号或越界不通过校验', () => {
  const d = readDraft(setup())
  const lines = conversation(d.pieces[0])
  assert.deepEqual(
    lines.map((l) => l.portrait),
    seats.map((_, i) => String(i)),
  )
  for (const line of lines) assert.equal(line.choices[0].lines[0].portrait, line.portrait)
  for (const id of ['$ally6', '$ally01', '$ally', '__proto__']) {
    const t = setup()
    t.pieces[1].pin.to = id
    assert.throws(() => readDraft(t), /pin.to/)
    t.pieces[1].pin.to = 'ally'
    t.pieces[0].speech[0].face = id
    assert.throws(() => readDraft(t), /face/)
  }
})
test('第五人单独佩戴挂件，预览识别六人坐标。缩编不转移给第一位同伴', () => {
  for (const count of [6, 4]) {
    const d = readDraft(setup(count))
    const g = new Game(makeGame(d))
    const board = new Board()
    board.preview(g)
    for (let i = 0; i < count; i++) {
      const id = anchorForSeat(i)
      const p = pinOwner(g.world, id)
      assert.equal(p, i === 0 ? g.world.hero : g.world.followers[i - 1])
      assert.equal(board.roots.get(id).x, Math.round(p.x))
    }
    const drawn = []
    const c = { save() {}, restore() {}, translate() {}, scale() {}, rotate() {} }
    layers.npc.wrap(g.scope, ({ npc }) => drawn.push(npc.id))
    for (let i = 0; i < count; i++) {
      layers.walker.draw(
        g.events,
        { c, game: g, index: i, time: 0.5, actor: pinOwner(g.world, anchorForSeat(i)) },
        () => drawn.push(i),
      )
    }
    assert.deepEqual(drawn, count === 6 ? [0, 1, 2, 3, 'prop-star', 4, 5] : [0, 1, 2, 3])
    g.dispose()
  }
})
