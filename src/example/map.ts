import type { Actor, Game, NPC, World } from '../engine/index.ts'
import { layer, Pixel } from './art/pixel.ts'
import { sky, twinkle } from './art/sky.ts'
import { tower, light } from './art/tower.ts'
import { island } from './art/island.ts'
import { keeper, beacon } from './sprites.ts'
import { drawParty } from './party.ts'
import { drawWarden } from './warden.ts'
import { market } from './art/market.ts'
import { hall } from './art/vault.ts'
import { vault } from './chapter.ts'
import { cameraFor } from '../engine/index.ts'

type Canvas = CanvasRenderingContext2D
const names: Record<string, string> = { pier: '星灯码头', cape: '海岬夜市', vault: '倒行钟塔' }
const coral = '#ff8279'
const white = '#fffaf3'
const black = '#080611'
let pier: HTMLCanvasElement | undefined
let cape: HTMLCanvasElement | undefined
let stamp: Canvas | undefined

/** @brief 只绘制港口风景，供标题画面和过场使用。 */
export function drawCover(c: Canvas, time: number) {
  backdrop(c, undefined, time)
}

function backdrop(c: Canvas, world: World | undefined, time: number) {
  pier ??= layer((p) => {
    sky(p)
    tower(p, 274, 132)
    island(p)
  })
  if (world?.room.id === 'vault') {
    hall(c, world, time)
    return
  }
  const night = world?.room.id === 'cape'
  if (night) cape ??= layer(market)
  c.save()
  c.drawImage(night ? cape! : pier, 0, 0)
  c.scale(2, 2)
  const p = new Pixel(c)
  if (!night) light(p, 274, 132, time, world?.has('lit') ? 1 : 0.72)
  twinkle(p, time)
  c.restore()
}

function vendor(c: Canvas, x: number, y: number, t: number) {
  c.save()
  c.translate(x, y)
  c.scale(2, 2)
  const p = new Pixel(c)
  const n = Math.round(Math.sin(t * 3))
  p.oval(0, -1, 11, 2, '#130f26')
  p.oval(0, -9, 9, 9, '#31194a')
  p.oval(0, -10, 7, 7, '#bf395f')
  p.rect(-2, -8, 4, 7, '#f8a645')
  p.oval(0, -15 + n, 9, 7, '#170d2c')
  p.rect(-5, -15 + n, 2, 4, '#feeda7')
  p.rect(3, -15 + n, 2, 4, '#feeda7')
  p.oval(0, -21 + n, 12, 3, '#491948')
  p.oval(0, -22 + n, 11, 2, '#ee5a54')
  p.oval(0, -25 + n, 7, 4, '#be3043')
  p.rect(-7, -24 + n, 15, 2, '#ffb63f')
  p.star(2, -24 + n, 2, '#fffdbe')
  c.restore()
}

function objects(c: Canvas, npc: NPC, world: World, time: number) {
  const { id, x, y } = npc
  const p = new Pixel(c)
  if (id === 'guide') return keeper(c, x, y, time)
  if (id === 'shop') return vendor(c, x, y, time)
  if (id === 'chest') {
    p.rect(x - 20, y - 31, 40, 31, '#1e1132')
    p.rect(x - 18, y - 29, 36, 26, '#91343c')
    p.rect(x - 18, y - 27, 36, 5, '#ed644c')
    for (const dx of [-14, 10]) p.rect(x + dx, y - 29, 4, 26, '#ffd462')
    p.rect(x - 19, y - 18, 38, 4, '#fcb859')
    p.rect(x - 5, y - 20, 10, 11, '#ffe58c')
    p.rect(x - 2, y - 17, 4, 5, '#200f29')
    p.star(x + 14, y - 35 + Math.sin(time * 3) * 3, 4, '#fff')
    return
  }
  if (id === 'guardian') {
    c.save()
    c.translate(x, y - 67)
    c.scale(0.72, 0.72)
    drawWarden(c, 0, 0, time, 0)
    c.restore()
    return
  }
  if (id === 'echo' || id === 'end') {
    p.glow(x, y - 28, 36, '#ffee7a', 0.5)
    p.star(x, y - 28, 10 + Math.round(3 * Math.sin(time * 4)), '#ffe869')
    return
  }
  const paired = id === 'pair'
  const lit = world.has(paired ? 'pairDone' : id === 'bell' ? 'rest' : 'lit')
  beacon(c, x, y, time, lit)
  if (paired && !lit) butterflies(c, npc, time)
}

/** @brief 为剧情角色绘制肖像。传入的画布坐标已经移到头像中心。 */
export function portrait(c: Canvas, id: string, t: number, speaking: boolean) {
  c.beginPath()
  c.rect(-46, -46, 92, 92)
  c.clip()
  c.translate(0, speaking ? Math.round(Math.sin(t * 23) * 2) : 0)
  if (id === 'guide') {
    c.scale(1.9, 1.9)
    keeper(c, 0, 30, t)
  } else if (id === 'vendor') {
    c.scale(1.9, 1.9)
    vendor(c, 0, 32, t)
  } else if (id === 'warden') {
    c.scale(1.2, 1.2)
    drawWarden(c, 0, 48, t, 0)
  } else {
    c.scale(2.4, 2.4)
    drawParty(c, Number(id) || 0, 0, 46, t, 'idle')
  }
}

function panel(c: Canvas, x: number, y: number, w: number, h: number, edge = white) {
  c.fillStyle = black
  c.fillRect(x - 2, y - 2, w + 4, h + 4)
  c.fillStyle = edge
  c.fillRect(x, y, w, h)
  c.fillStyle = black
  c.fillRect(x + 3, y + 3, w - 6, h - 6)
}

function label(c: Canvas, text: string, x: number, y: number, size = 18, color = white) {
  c.font = size + 'px UltraPixel,"Noto Sans CJK SC",sans-serif'
  c.fillStyle = color
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}

function characters(c: Canvas, game: Game, time: number) {
  // 先按原始尺寸绘制队员，再对完整图案进行最近邻采样，避免缩放时像素之间出现细缝。
  if (!stamp) {
    const buffer = document.createElement('canvas')
    buffer.width = buffer.height = 128
    stamp = buffer.getContext('2d')!
  }
  const sprite = stamp
  const world = game.world
  const cast: { y: number; draw: () => void }[] = []
  for (const npc of world.npcs) {
    cast.push({
      y: npc.y,
      draw() {
        objects(c, npc, world, time)
      },
    })
  }
  const actors = [world.hero, ...world.followers]
  const places = formation(game, actors)
  for (let i = actors.length - 1; i >= 0; i--) {
    const actor = actors[i]
    cast.push({
      y: actor.y,
      draw() {
        c.save()
        c.translate(Math.round(places[i]), Math.round(actor.y))
        c.fillStyle = '#11143288'
        c.fillRect(-16, -3, 32, 6)
        c.fillRect(-12, -5, 24, 10)
        if (actor.dir === 'left') c.scale(-1, 1)
        const pose = game.party[i].hp === 0 ? 'ko' : actor.walk >= 0 ? 'walk' : 'idle'
        sprite.clearRect(0, 0, 128, 128)
        drawParty(sprite, i, 64, 92, actor.walk >= 0 ? actor.walk : time, pose)
        c.drawImage(sprite.canvas, -46, -66, 92, 92)
        c.restore()
      },
    })
  }
  cast.sort((a, b) => a.y - b.y)
  for (const entry of cast) entry.draw()
}

// 房间入口处历史轨迹还不够长，静止且重合的队员先排成一列。
function formation(game: Game, actors: readonly Readonly<Actor>[]) {
  const places = actors.map((a) => a.x)
  const last = actors[actors.length - 1]
  if (last.walk >= 0) return places
  const { id, spawn } = game.world.room
  const atSpawn =
    (last.x === spawn.x && last.y === spawn.y) ||
    game.project.rooms.some((room) =>
      room.exits?.some((exit) => exit.to === id && exit.spawn?.x === last.x && exit.spawn.y === last.y),
    )
  if (!atSpawn) return places
  const side = last.dir === 'left' ? 1 : -1
  let missing = 0
  for (let i = 1; i < actors.length; i++) {
    const a = actors[i],
      prev = actors[i - 1]
    if (a.x !== last.x || a.y !== last.y) continue
    missing += Math.max(0, 32 - Math.hypot(a.x - prev.x, a.y - prev.y))
    places[i] = Math.max(34, Math.min(734, a.x + side * missing))
  }
  return places
}

function butterflies(c: Canvas, npc: NPC, time: number) {
  c.save()
  c.translate(npc.x, npc.y - 50)
  c.scale(2, 2)
  const p = new Pixel(c)
  for (const side of [-1, 1]) {
    const x = Math.round(side * Math.cos(time * 1.6) * 20)
    const y = Math.round(side * Math.sin(time * 1.6) * 8)
    const w = Math.round(3 + Math.sin(time * 13 + side))
    const color = side === 1 ? '#79fbee' : coral
    p.glow(x, y, 12, color, 0.6)
    p.rect(x - w, y - 2, 2 * w + 1, 2, color)
    p.rect(x - w + 1, y, 2 * w - 1, 2, color)
    p.rect(x, y - 2, 1, 5, '#31204f')
    p.rect(x, y - 2, 1, 1, white)
  }
  c.restore()
}

function signs(c: Canvas, world: World, time: number, offset: number) {
  c.textAlign = 'center'
  panel(c, 20, 20, 130, 42)
  new Pixel(c).star(41, 41, 7, coral)
  label(c, names[world.room.id] ?? world.room.id, 94, 40)
  for (const exit of world.room.exits ?? []) {
    if (exit.requires && !world.has(exit.requires)) continue
    if (exit.x < offset || exit.x > offset + 768) continue
    const dir = exit.x > 384 ? 1 : -1
    const x = dir === 1 ? 686 : 82
    const y = exit.y - 30
    panel(c, x - 59, y - 18, 118, 36)
    label(c, names[exit.to] ?? exit.to, x - 12 * dir, y - 1, 16)
    c.fillStyle = coral
    for (let j = -3; j <= 3; j++) {
      c.fillRect(
        x + dir * (45 - Math.abs(j) * 2 + Math.round(2 * Math.sin(time * 4))) - 2,
        y + 2 * j - 1,
        5,
        2,
      )
    }
  }
  if (world.has('credits')) {
    panel(c, 235, 20, 298, 42)
    label(c, world.has('sunrise') ? '晨潮 · 第一章完' : '长夜 · 第一章完', 384, 41, 22, '#ffd466')
  }
  const npc = world.nearby
  if (!npc) return
  c.translate(-offset, 0)
  const y = npc.y - (npc.id === 'guardian' ? 155 : 84) + Math.round(Math.sin(time * 4) * 3)
  panel(c, npc.x - 15, y - 15, 30, 30)
  label(c, 'Z', npc.x, y - 1, 19)
  c.fillStyle = coral
  for (let j = 0; j < 3; j++) c.fillRect(npc.x - 6 + j * 2, y + 18 + j * 2, 12 - j * 4, 2)
}

/**
 * @brief 绘制示例探险地图、可交互物件、队伍与对话。所有进度由游戏实例提供。
 * @param c 使用 768 × 432 逻辑坐标的画布上下文。
 * @param game 当前游戏实例。
 * @param time 自启动以来的秒数，仅用于表现动画。
 */
export function drawMap(c: Canvas, game: Game, time: number): void {
  c.save()
  c.imageSmoothingEnabled = false
  const cam = game.world.room.id === 'vault' ? cameraFor(vault, game.world.hero) : { x: 0, y: 0 }
  c.save()
  c.translate(-cam.x, -cam.y)
  backdrop(c, game.world, time)
  characters(c, game, time)
  c.restore()
  if (!game.world.dialogue && !game.shop) signs(c, game.world, time, cam.x)
  c.restore()
}
