/** @file 将行走帧和地图物件送进同一深度缓冲。插件仍可在原有 npc、walker 图层装饰造型。 */
import type { Game, Actor, Point3, NPC } from '../../engine/index.ts'
import { drawWalker, walkerFrame } from '../../kit/walkers.ts'
import { Pixel, facet } from '../../kit/art/pixel.ts'
import { PixelFrames } from '../../player/space/frames.ts'
import { layers } from '../../player/layers.ts'
import type { PixelStage } from '../../player/space/stage.ts'
import { gold, gull, ink, mint, navy, orange, paper, pink, red, steel, white } from './figures.ts'
import { attendant, impression } from './remnants.ts'
import { flightLevel, posture } from './messenger.ts'
import { stand } from './layout.ts'
import { Mason } from './solid.ts'

const walks = new PixelFrames<HTMLCanvasElement>(40, 40, 96)
const sprites = new PixelFrames(112, 128, 72)
const yOrigin = 96
const key = [0, 1, 3, 5, 3, 1]

function hero(stage: PixelStage, game: Game, time: number, index: number, actor: Actor, at: Point3) {
  const down = game.party[index].hp === 0
  const id = index ? 'ally-' + index : '$hero'
  // 未装插件时，直接使用行走图的原始 40 × 40 格。两倍大小的图交由舞台缩放。
  if (!layers.walker.active(game.events)) {
    const tile = walkerFrame(index, actor, time, down)
    const tex = walks.draw(tile, (c) => c.drawImage(tile, 0, 0))
    stage.sprite(at, tex, id, { scale: 2, anchorY: 37 / 40, flip: actor.dir === 'left' })
    return
  }
  const tex = sprites.draw(undefined, (c) => {
    c.translate(56 - actor.x, yOrigin - actor.y)
    layers.walker.draw(game.events, { c, game, time, index, actor }, () =>
      drawWalker(c, index, actor, time, down),
    )
  })
  stage.sprite(at, tex, id, { anchorY: yOrigin / 128 })
}

/** @brief 飘落和收起使用同一张信封图。 */
export function stamped(p: Pixel, bright: boolean) {
  p.rect(-12, -15, 24, 16, ink)
  p.rect(-11, -16, 22, 18, ink)
  p.rect(-10, -14, 20, 14, orange)
  p.rect(-10, -14, 20, 11, bright ? white : gold)
  facet(p, paper, [-10, -1], [-1, -10], [9, -1])
  p.line(-10, -14, -1, -6, red)
  p.line(0, -6, 9, -14, red)
  p.line(-9, -13, -1, -8, orange)
  p.line(0, -8, 8, -13, orange)
  p.oval(0, -7, 3, 3, red)
  p.rect(-1, -9, 2, 2, pink)
  p.star(0, -7, 1, gold)
  p.star(-13, -14, bright ? 2 : 1, paper)
  p.star(13, -2, bright ? 1 : 2, white)
}

/** @brief 海星灯的折射相位。发光面与底座共同使用地面锚点。 */
export function star(p: Pixel, k: number) {
  p.oval(0, -2, 12, 3, ink)
  p.oval(0, -3, 10, 2, steel)
  p.rect(-3, -8, 7, 6, navy)
  p.rect(-1, -8, 2, 6, mint)
  p.rect(-8, -10, 17, 3, ink)
  p.rect(-6, -10, 13, 1, gold)
  const x = 5 + k,
    y = -25
  for (let i = 0; i < 2; i++) {
    const r = i ? x - 2 : x
    const h = i ? 10 : 13
    const c = i ? gold : ink
    facet(
      p,
      c,
      [0, y - h],
      [r * 0.42, y - 4],
      [r + 2, y],
      [r * 0.42, y + 3],
      [0, y + h],
      [-r * 0.42, y + 3],
      [-r - 2, y],
      [-r * 0.42, y - 4],
    )
  }
  p.star(0, y, Math.round(x * 0.53), white)
  p.rect(-x - 6, y - 4, 2, 2, mint)
  p.rect(x + 4, y + 4, 2, 2, gold)
}

/** @brief 码头、折潮岬两侧的同款渡船牌。 */
export function ferry(p: Pixel) {
  p.rect(-3, -32, 6, 32, ink)
  p.rect(-1, -31, 2, 31, orange)
  p.rect(-14, -30, 28, 20, ink)
  p.rect(-12, -28, 24, 16, steel)
  p.rect(-11, -27, 22, 14, navy)
  facet(p, mint, [-8, -19], [8, -19], [5, -16], [-4, -16])
  facet(p, paper, [-1, -20], [-1, -26], [6, -20])
  p.line(-3, -24, -3, -20, white)
  p.rect(-8, -15, 16, 1, steel)
}

/** @brief 一个对象可自由选择世界位置、飞行高度与贴图。深度测试和点击沿用对象 ID。 */
function object(stage: PixelStage, game: Game, time: number, npc: NPC, fold: number) {
  const w = game.world
  const k = key[Math.floor(time * 8) % 6]
  const blink = time % 3.8 < 0.14
  const wing = posture(w)
  const feathers = Math.round((wing?.wing ?? 0) * 6)
  const bob = Math.round(Math.sin(time * 3.6))
  let result = ''
  let height = 0,
    frame = 0
  switch (npc.id) {
    case 'tide-star':
      frame = k
      break
    case 'gull':
      height = flightLevel(w, fold)
      frame = feathers * 2 + Number(blink)
      break
    case 'keeper':
      result = ['pacified', 'defeated', 'frozen'].find((tag) => w.has('tide.tock.' + tag)) ?? ''
      frame = k * 10 + bob * 2 + Number(blink)
      break
    case 'postmark':
      result = String(npc.data)
      frame = k * 2 + Number(blink)
      break
    case 'letter':
      height = 11 + bob * 3
      frame = Number(k > 1)
      break
    case 'bell':
      return
  }
  const at = stand(npc, fold, height)
  const changing = layers.npc.active(game.events)
  const shape = sprites.draw(changing ? undefined : npc.id + ':' + result + ':' + frame, (c) => {
    c.translate(56 - npc.x, yOrigin - npc.y)
    layers.npc.draw(game.events, { c, game, time, npc }, () => {
      c.translate(npc.x, npc.y)
      c.scale(2, 2)
      const p = new Pixel(c)
      if (npc.id === 'gull') gull(p, feathers / 6, false, blink)
      else if (npc.id === 'letter') stamped(p, !!frame)
      else if (npc.id === 'tide-star') star(p, k)
      else if (npc.id === 'keeper') attendant(p, result, k, blink, bob)
      else if (npc.id === 'postmark') impression(p, result, k, blink)
      else if (npc.id === 'boat') ferry(p)
    })
  })
  stage.sprite(at, shape, npc.id, {
    anchorY: yOrigin / 128,
    flip: !changing && npc.id === 'gull' && w.agent(npc.id)?.dir === 'left',
  })
}

export function actors(stage: PixelStage, game: Game, time: number, fold: number) {
  const w = game.world
  const group = [w.hero, ...w.followers]
  const m = new Mason(stage)
  for (const a of group) {
    if (fold < 0.9) {
      m.ground(a.x - 14, a.y - 5, 1.6, 28, 10, 0x241831)
      m.ground(a.x - 9, a.y - 8, 1.6, 18, 16, 0x241831)
    }
  }
  for (const npc of w.npcs) object(stage, game, time, npc, fold)
  for (let i = group.length - 1; i >= 0; i--) {
    const a = group[i]
    const at = stand(a, fold)
    // 保证折页时队首总在同伴前面。
    at.y += (group.length - i) * fold * 2
    hero(stage, game, time, i, a, at)
  }
}
