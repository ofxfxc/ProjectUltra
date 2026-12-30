import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, Projection } from '../src/engine/index.ts'
import { PixelStage, pixelTexture } from '../src/player/index.ts'
import { gardenTiles, gardenId } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { siding } from '../src/maker/project/lens/sides.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { buildRelief } from '../src/maker/project/lens/relief.ts'

test('每种地形都能起墙，单格到连续砖列的像素密度固定，侧面不会意外穿孔', () => {
  for (const tile of ['base', ...gardenTiles])
    for (const h of [1, 18, 35, 144]) {
      const a = siding(tile, h, 24)
      const b = siding(tile, h, 120)
      assert.equal(a.front.repeatX, 0.5)
      assert.equal(b.front.repeatX, 2.5)
      assert.equal(a.front.texture, b.front.texture)
      assert.equal(a.front.texture.height, Math.ceil(h / 2))
      for (const { texture } of Object.values(a)) {
        const bytes = new Uint8Array(texture.pixels.buffer)
        for (let i = 3; i < bytes.length; i += 4) assert.equal(bytes[i], 255, tile)
      }
    }
})
test('立体墙顶沿用地图纹理，侧面可点选，俯视收起后原来的墙体不会挡手', () => {
  const d = fresh()
  const ground = (d.map.ground = blankGround())
  ground.base[3 * 32 + 5] = gardenId('wall', true)
  const game = new Game(makeGame(d))
  const plan = freshLens()
  const stage = new PixelStage(180, 144, 1)
  const blue = pixelTexture(['a'], { a: 0x4499cc }).pixels[0]
  const floor = { width: 768, height: 432, pixels: new Uint32Array(768 * 432).fill(blue) }
  const eye = new Projection({ x: 132, y: 84, z: 22, cx: 90, cy: 72, tilt: 1.1 })
  stage.begin(eye)
  buildRelief(stage, floor, plan, game.world)
  function hit(p) {
    const { x, y } = eye.project(p)
    const slot = stage.pick(x, y)
    assert.equal(slot.id, 'ground/5/3')
    return stage.pixels[Math.floor(y) * 180 + Math.floor(x)]
  }
  assert.equal(hit({ x: 132, y: 84, z: 54 }), blue)
  assert.notEqual(hit({ x: 132, y: 96, z: 31 }), blue)
  stage.begin(new Projection({ x: 132, y: 84, cx: 90, cy: 72 }))
  buildRelief(stage, floor, plan, game.world)
  assert.equal(stage.pick(90, 72), undefined)
  game.dispose()
})
