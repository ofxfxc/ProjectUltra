/** @file 地面编辑从输入格到条件取景、单步撤销和实际过桥。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { gardenId, gardenSolids } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { channels, wire } from '../src/maker/project/signals.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { blankGround, cols, size, cellAt, composite } from '../src/maker/project/ground.ts'
import { FloorBrush, FloorStroke, cursorAt, visibleLayers } from '../src/maker/editor/floor-brush.ts'
import { History } from '../src/maker/editor/history.ts'
import { fitsPier, moonCourt, spareWire } from '../src/maker/editor/court.ts'
import { eighthBell } from '../src/maker/examples/bell.ts'

const at = (x, y) => x + cols * y
const stone = gardenId('slate'),
  pad = gardenId('switch'),
  wall = gardenId('wall', true),
  plank = gardenId('wood')
const art = () => {
  const d = fresh()
  d.map.ground = blankGround()
  return d
}

test('大跨步补点和矩形回缩不修改原图。按一次撤销或重做恢复整笔', () => {
  const h = new History(art())
  const b = new FloorBrush()
  const line = new FloorStroke(h.draft.map, b, 0)
  line.move(31)
  line.move(size - 1)
  assert.equal(line.preview.base.filter((x) => x === plank).length, 32 + 17)
  assert.ok(h.draft.map.ground.base.every((x) => x === stone))
  h.edit((d) => (d.map.ground = line.preview))
  b.tool = 'box'
  b.choose('wall')
  const box = new FloorStroke(h.draft.map, b, at(8, 4))
  box.move(at(19, 15))
  assert.ok(box.skipped.has(cellAt(h.draft.map.spawn)))
  assert.ok(box.skipped.has(cellAt(h.draft.map.post)))
  assert.doesNotThrow(() => readDraft({ ...h.draft, map: { ...h.draft.map, ground: box.preview } }))
  box.move(at(3, 1))
  assert.equal(box.skipped.size, 0)
  assert.equal(box.preview.base.filter((x) => x === wall).length, 6 * 4)
  h.edit((d) => (d.map.ground = box.preview))
  assert.equal(h.move(false), true)
  assert.deepEqual(h.draft.map.ground, line.preview)
  assert.equal(h.move(false), true)
  assert.deepEqual(h.draft.map.ground, blankGround())
  assert.ok(h.move(true) && h.move(true))
  assert.deepEqual(h.draft.map.ground, box.preview)
  assert.equal(cursorAt(-800, -8), 0)
  assert.equal(cursorAt(1234, 450), size - 1)
  assert.equal(cursorAt(800, 24), at(31, 1))
  assert.throws(() => new FloorStroke(h.draft.map, b, size))
})

test('条件层填充不跨行、不过界，不会把继承格和显式同图格混为一片。可只改碰撞或恢复继承', () => {
  const d = art(),
    b = new FloorBrush()
  const g = d.map.ground
  for (let i = 0; i < size; i++) if (i % cols === 2) g.base[i] = wall
  b.layer = 'safe'
  b.choose('grass')
  b.tool = 'flood'
  const fill = new FloorStroke(d.map, b, at(1, 1))
  const grass = gardenId('grass')
  assert.equal(fill.preview.layers.safe.filter((x) => x === grass).length, 36)
  assert.equal(g.layers.safe, undefined)
  const active = visibleLayers(b.layer)
  assert.deepEqual([...active], ['done', 'safe'])
  d.map.ground = fill.preview
  b.tool = 'block'
  b.solid = true
  const block = new FloorStroke(d.map, b, 0)
  assert.equal(block.preview.layers.safe[0], gardenId('grass', true))
  assert.equal(composite(block.preview, 0, new Set()), stone)
  assert.equal(composite(block.preview, 0, active), gardenId('grass', true))
  b.sample(block.preview, 0)
  assert.equal(b.tile, 'grass')
  assert.equal(b.solid, true)
  d.map.ground = block.preview
  b.tool = 'erase'
  const erased = new FloorStroke(d.map, b, 0)
  assert.equal(erased.preview.layers.safe[0], 0)
  assert.equal(composite(erased.preview, 0, active), stone)
  d.map.ground = erased.preview
  d.map.ground.layers.safe[1] = stone
  b.choose('switch')
  b.tool = 'flood'
  assert.equal(new FloorStroke(d.map, b, 0).preview.layers.safe.filter((x) => x === pad).length, 1)
})

test('踏板不会修改外观，重放选中的信号并支持原位替换、独立拆除', () => {
  const d = art(),
    b = new FloorBrush()
  b.tool = 'plate'
  b.layer = 'B'
  b.plate = { channel: 'H', edge: 'leave', write: 'off' }
  const first = new FloorStroke(d.map, b, 21)
  first.move(25)
  assert.deepEqual(first.preview.plates, [{ cell: 21, ...b.plate }])
  assert.deepEqual(first.preview.layers, {})
  d.map.ground = first.preview
  b.plate.channel = 'D'
  const next = new FloorStroke(d.map, b, 21)
  assert.deepEqual(next.preview.plates, [{ cell: 21, ...b.plate }])
  assert.equal(first.preview.plates[0].channel, 'H')
  b.sample(first.preview, 21)
  assert.equal(b.plate.channel, 'H')
  b.tool = 'lift'
  const clear = new FloorStroke(d.map, b, 2)
  clear.move(27)
  assert.deepEqual(clear.preview, blankGround())
})

test('庭院不抢占物件或战斗规则的通道。全部用满仍可通行，越出码头的布局不能无损退回', () => {
  const d = eighthBell()
  assert.equal(spareWire(d), 'H')
  assert.equal(fitsPier(d), true)
  d.map.ground = moonCourt(d.map, 'H')
  assert.equal(fitsPier(d), true)
  assert.deepEqual(readDraft(d), d)
  d.map.spawn = { x: 376, y: 212 }
  assert.equal(fitsPier(d), false)
  d.pieces = channels.map((channel) => ({
    ...newPiece('prop-' + channel, { x: 282, y: 342 }, 'switch'),
    channel,
  }))
  const all = d.pieces
  d.pieces = all.slice(0, 8)
  assert.equal(spareWire(d), 'P')
  d.lineups = [
    {
      id: 'dusk',
      actors: ['enemy-0'],
      payouts: { 'enemy-0': { won: { signal: { channel: 'P', write: 'on' } } } },
    },
  ]
  assert.equal(spareWire(d), 'O')
  d.art = { bindings: { 'npc/prop-one': { routes: [{ input: 'switch/O/on', clip: 'idle' }] } } }
  assert.equal(spareWire(d), 'N')
  d.pieces = all
  assert.equal(spareWire(d), undefined)
  const g = moonCourt(d.map, spareWire(d))
  assert.equal(g.plates.length, 0)
  assert.equal(g.base[at(15, 8)], plank)
  assert.ok(!gardenSolids.includes(moonCourt(d.map, 'C').base[at(15, 8)]))
})

test('实际行走踩下侧岸机关后，越过原来会阻挡的水域，到达正殿。存档后桥面仍在', () => {
  const d = fresh()
  d.map.ground = moonCourt(d.map, 'H')
  const game = new Game(makeGame(readDraft(d)))
  const walk = (key, until) => {
    const held = new Set([key]),
      none = new Set()
    for (let i = 0; i < 300; i++) {
      if (until(game.world.hero)) return
      game.step(1 / 60, held, none)
    }
    assert.fail(key + ' ' + JSON.stringify(game.world.hero))
  }
  const bridge = () => game.world.tiles.get('ground', 16, 8)
  assert.equal(bridge(), gardenId('pool', true))
  walk('down', (p) => p.y >= 348)
  walk('left', (p) => p.x <= 88)
  assert.ok(game.world.has(wire('H')))
  assert.equal(bridge(), plank)
  assert.ok(game.restore(game.save()))
  walk('right', (p) => p.x >= 394)
  walk('up', (p) => p.y <= 102)
  assert.equal(bridge(), plank)
  assert.deepEqual(game.diagnostics.issues, [])
  game.dispose()
})

test('放大镜在所有格心取样与落笔一致，键盘跟随与连续平移不越界', () => {
  const view = new FloorBrush().camera
  for (const scale of [1, 2, 4]) {
    for (let i = 0; i < size; i++) {
      view.zoom(scale, i)
      const u = ((i % cols) * 24 + 12 - view.x) / view.w,
        v = (Math.floor(i / cols) * 24 + 12 - view.y) / view.h
      assert.ok(u > 0 && u < 1 && v > 0 && v < 1)
      assert.equal(cellAt(view.point(u, v)), i)
      for (const j of [0, 1, size - 2, size - 1, i]) {
        view.follow(j)
        const x = (j % cols) * 24,
          y = Math.floor(j / cols) * 24
        assert.ok(x >= view.x && x + 24 <= view.x + view.w && y >= view.y && y + 24 <= view.y + view.h)
      }
    }
    for (let i = 0; i < 20; i++) view.pan(-1, -1)
    assert.deepEqual(view.point(-0.5, -1), { x: 0, y: 0 })
    for (let i = 0; i < 20; i++) view.pan(1, 1)
    assert.equal(cellAt(view.point(1.7, 3.1)), size - 1)
  }
})

test('取景器按当前静态物件和通道判断路径，不改变底稿或推进剧情', async () => {
  const { FloorRoutes } = await import('../src/maker/editor/floor-route.ts')
  const { Board } = await import('../src/maker/editor/board.ts')
  const d = fresh()
  d.map.ground = moonCourt(d.map, 'H')
  const p = newPiece('prop-one', { x: 132, y: 204 }, 'save')
  d.pieces = [p]
  const board = new Board()
  board.floor.editing = true
  function observe(k) {
    board.floor.layer = k
    const g = new Game(makeGame(readDraft(d)))
    board.preview(g)
    const progress = JSON.stringify(g.save())
    const view = new FloorRoutes(g.world)
    view.to(at(16, 4))
    assert.equal(JSON.stringify(g.save()), progress)
    g.dispose()
    return view
  }
  const start = observe('base')
  assert.equal(start.cells[at(16, 4)], 'apart')
  assert.equal(start.length, 0)
  assert.equal(start.cells[at(5, 8)], 'blocked')
  assert.equal(start.cells[at(16, 8)], 'blocked')
  const on = observe('H')
  assert.ok(on.length > 240)
  assert.equal(on.cells[at(16, 4)], 'path')
  assert.equal(on.cells[at(16, 8)], 'path')
  p.solid = false
  assert.equal(observe('base').cells[at(5, 8)], 'path')
  assert.equal(start.cells[at(5, 8)], 'blocked')
})

test('叠看下层信号时只在当前层绘制，吸管和油漆桶按合成画面取样', () => {
  const { map } = art()
  const g = map.ground
  g.layers.A = Array(size).fill(0)
  g.layers.A[0] = g.layers.A[1] = plank
  g.layers.C = Array(size).fill(0)
  g.layers.C[1] = wall
  const brush = new FloorBrush()
  brush.lower.add('C').add('A')
  assert.deepEqual([...brush.active], [])
  brush.layer = 'A'
  assert.deepEqual([...brush.active], ['A'])
  brush.layer = 'B'
  assert.deepEqual([...brush.active], ['A', 'B'])
  brush.sample(g, 1)
  assert.equal(brush.tile, 'wood')
  brush.choose('star')
  brush.tool = 'flood'
  const edit = new FloorStroke(map, brush, 0)
  assert.deepEqual(edit.preview.layers.B.slice(0, 3), [gardenId('star'), gardenId('star'), 0])
  assert.equal(g.layers.B, undefined)
  assert.equal(edit.preview.layers.C[1], wall)
  brush.layer = 'safe'
  assert.deepEqual([...brush.active], ['A', 'C', 'done', 'safe'])
  brush.sample(g, 1)
  assert.equal(brush.tile, 'wall')
  assert.equal(brush.solid, true)
})
