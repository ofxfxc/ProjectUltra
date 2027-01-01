import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, Projection } from '../src/engine/index.ts'
import { PixelStage, pixelTexture } from '../src/player/index.ts'
import { gardenId } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { cutFloor, buildRelief, ridges, groundStamp } from '../src/maker/project/lens/relief.ts'
function isle() {
  const d = fresh()
  const floor = (d.map.ground = blankGround())
  const p = (d.lens = freshLens())
  p.thickness = 48
  p.cutout = ['deep', 'wall']
  for (let row = 4; row < 9; row++)
    for (let x = 5; x < 9; x++) floor.base[row * 32 + x] = gardenId(row === 4 ? 'wall' : 'deep', true)
  return d
}
test('镂空材质只改画面，碰撞、进度与墙高保持。补上桥板后马上恢复遮挡', () => {
  const d = readDraft(isle())
  const g = new Game(makeGame(d)),
    grid = g.world.tiles,
    plan = d.lens
  const erased = []
  const ctx = { clearRect: (...v) => erased.push(v) }
  cutFloor(ctx, plan, grid)
  assert.deepEqual(
    erased,
    Array.from({ length: 5 }, (_, i) => [120, 96 + 24 * i, 96, 24]),
  )
  assert.equal(grid.get('ground', 5, 4), gardenId('wall', true))
  assert.deepEqual(ridges(plan, g.world), [])
  const old = groundStamp(plan, grid, 0)
  assert.equal(groundStamp(plan, grid, 10), old)
  grid.paint([{ layer: 'ground', col: 5, row: 4, value: gardenId('wood') }])
  assert.notEqual(groundStamp(plan, grid, 0), old)
  erased.length = 0
  cutFloor(ctx, plan, grid)
  assert.deepEqual(erased[0], [144, 96, 72, 24])
  plan.cutout = ['deep']
  assert.deepEqual(ridges(plan, g.world), [{ col: 6, row: 4, span: 3, tile: 'wall', height: 54 }])
  const key = groundStamp(plan, grid, 0)
  plan.cutout = []
  assert.notEqual(groundStamp(plan, grid, 0), key)
  assert.notEqual(groundStamp(plan, grid, 1), groundStamp(plan, grid, 0))
  g.dispose()
})
test('悬崖外壁有深度，洞口中央没有多余底板或点击目标，关闭厚度后不残留旧墙', () => {
  const d = isle(),
    g = new Game(makeGame(d))
  const stage = new PixelStage(188, 140, 1)
  const eye = new Projection({ x: 168, y: 156, z: -10, cx: 94, cy: 70, tilt: 0.9 })
  const floor = pixelTexture(['0'], { 0: 0 })
  const hit = (x, y, z) => {
    const p = eye.project({ x, y, z })
    return stage.pick(p.x, p.y)?.id
  }
  stage.begin(eye)
  buildRelief(stage, floor, d.lens, g.world)
  assert.equal(hit(168, 96, -20), 'field/base')
  assert.equal(hit(168, 156, 0), undefined)
  d.lens.thickness = 0
  stage.begin(eye)
  buildRelief(stage, floor, d.lens, g.world)
  assert.equal(hit(168, 96, -20), undefined)
  g.dispose()
})
test('错误的孔洞清单或异常底座厚度不能在导入时变成合法地图', () => {
  for (const cutout of [null, ['wall', 'wall'], ['empty'], { deep: true }, 1]) {
    const d = isle()
    d.lens.cutout = cutout
    assert.throws(() => readDraft(d), /lens.cutout/)
  }
  for (const n of [null, 2.5, -1, 193, Infinity]) {
    const d = isle()
    d.lens.thickness = n
    assert.throws(() => readDraft(d), /lens.thickness/)
  }
})

test('镂空地灯保留跨格动画，镂空水面无需让地板缓存失效', () => {
  const d = readDraft(isle())
  const g = new Game(makeGame(d))
  const grid = g.world.tiles,
    plan = d.lens
  plan.cutout.push('light', 'star')
  const changes = () => groundStamp(plan, grid, 0) !== groundStamp(plan, grid, 1)
  assert.ok(!changes())
  for (const tile of ['light', 'star']) {
    grid.paint([{ layer: 'ground', col: 5, row: 4, value: gardenId(tile) }])
    assert.ok(changes())
  }
  grid.paint([{ layer: 'ground', col: 5, row: 4, value: gardenId('deep') }])
  assert.ok(!changes())
})
