/** @file 地图摆放与触发条件预览。通过真实的剧情状态机和场景重建来检验辅助显示。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { clearStart, acts, maxPieces, newPiece } from '../src/maker/project/pieces.ts'
import { Board, makePiece, pickPiece, link } from '../src/maker/editor/board.ts'

test('连续添加到上限时身份互不重复，坐标有效，复制后文本与信号各自编辑', () => {
  const d = fresh()
  d.pieces = []
  for (let i = 0; i < maxPieces; i++) {
    const piece = makePiece(d, acts[i % acts.length])
    assert.ok(clearStart(d.map, piece))
    assert.ok(!d.pieces.some((q) => q.x === piece.x && q.y === piece.y))
    d.pieces.push(piece)
  }
  assert.deepEqual(readDraft(d), d)
  const p = d.pieces[0]
  const copy = makePiece(d, p.act, p)
  copy.text.en = 'test'
  assert.notEqual(copy.id, p.id)
  assert.notEqual(copy.text.en, p.text.en)
})

test('选择重叠物件时当前选择优先，空地可直接放置', () => {
  const a = newPiece('prop-a', { x: 200, y: 324 }, 'save')
  const b = newPiece('prop-b', { x: 200, y: 325 }, 'idle')
  const list = [a, b]
  assert.equal(pickPiece(list, { x: 200, y: 324 }), b)
  assert.equal(pickPiece(list, { x: 200, y: 324 }, a), a)
  assert.equal(pickPiece(list, { x: 173, y: 300 }, a), b)
  assert.equal(pickPiece(list, { x: 200, y: 358 }), b)
  assert.equal(pickPiece(list, { x: 210, y: 368 }), undefined)
})

test('取景器模拟战后状态与信号。实玩重新生成世界，草稿没有预览标记', () => {
  const d = fresh()
  const lever = newPiece('prop-switch', { x: 132, y: 321 }, 'switch')
  const gate = newPiece('prop-idle', { x: 453, y: 321 }, 'idle')
  const reward = newPiece('prop-reward', { x: 542, y: 321 }, 'take')
  reward.show = 'safe'
  const secret = newPiece('prop-tell', { x: 672, y: 321 }, 'talk')
  secret.show = 'on'
  d.pieces = [lever, gate, reward, secret]
  assert.equal(link(lever, gate), 'A')
  assert.equal(link(gate, lever), undefined)
  assert.equal(link(lever, secret), 'A')
  const board = new Board()
  const frame = () => {
    const g = new Game(makeGame(d))
    board.preview(g)
    const ids = g.world.npcs.filter((p) => p.id.startsWith('prop-')).map((p) => p.id)
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
    return ids
  }
  const start = ['prop-switch', 'prop-idle']
  assert.deepEqual(frame(), start)
  board.id = gate.id
  assert.equal(board.selected(d), gate)
  board.on.add('A')
  board.ending = 'safe'
  assert.deepEqual(frame(), ['prop-switch', 'prop-reward', 'prop-tell'])
  board.ending = 'quiet'
  assert.deepEqual(frame(), ['prop-switch', 'prop-tell'])
  board.reset()
  assert.equal(board.editing, false)
  assert.equal(board.selected(d), undefined)
  assert.deepEqual(frame(), start)
})

test('新增物件优先避开实际队友的初始位置和角色的头部', () => {
  const d = fresh()
  const g = new Game(makeGame(d))
  const board = new Board()
  board.id = ''
  board.preview(g)
  assert.equal(board.followers.length, 1)
  const p = makePiece(d, 'save', undefined, board.followers)
  for (const n of [g.world.hero, ...g.world.followers, ...g.world.npcs]) {
    assert.ok(Math.abs(n.x - p.x) >= 47 || Math.abs(n.y - p.y) >= 68)
  }
  g.dispose()
})

test('物件可放到扩大的地图范围内，自动寻位会避开有阻挡的地面', async () => {
  const { blankGround, cellAt, openFoot } = await import('../src/maker/project/ground.ts')
  const { gardenId } = await import('../src/kit/index.ts')
  const d = fresh(),
    g = (d.map.ground = blankGround())
  g.base.fill(gardenId('deep', true))
  for (let i = 0; i < 32 * 18; i++) {
    const row = Math.floor(i / 32)
    if (row < 9 || (row >= 12 && row <= 14 && i % 32 >= 11 && i % 32 <= 14)) g.base[i] = gardenId('wood')
  }
  const p = makePiece(d, 'save')
  assert.ok(openFoot(g, p))
  assert.ok(p.y < 220)
  assert.ok(cellAt(p) >= 0)
  d.pieces = [p]
  assert.deepEqual(readDraft(d), d)
})
