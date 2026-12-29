/** @file 在场景里按脚底的 y 坐标排列人物、机关和前景。 */
import type { NPC, World, AgentSave } from '../../engine/index.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import { drawMaestro } from '../maestro.ts'
import { drawSniplet } from './sniplet.ts'
import { ink, indigo, purple, lilac, white, warm, aqua, rose } from './city.ts'

type Canvas = CanvasRenderingContext2D

function signal(p: Pixel, t: number, first: boolean, on: boolean) {
  const color = on ? aqua : first ? warm : '#54beff'
  p.oval(0, -2, 12, 3, ink)
  p.rect(-5, -13, 11, 12, ink)
  p.rect(-3, -13, 7, 10, purple)
  p.rect(-2, -14, 2, 11, lilac)
  p.rect(-11, -13, 23, 4, ink)
  p.rect(-10, -12, 21, 2, rose)
  p.oval(0, -22, 11, 12, ink)
  p.oval(0, -22, 9, 10, color)
  p.oval(0, -22, 8, 9, indigo)
  p.oval(0, -31, 4, 4, ink)
  p.star(0, -31, 2, color)
  const top = -20 - Math.round(Math.sin(t * 4))
  p.oval(-3, top, 3, 2, color)
  p.rect(-1, top - 7, 2, 8, color)
  p.rect(-1, top - 7, 5, 2, color)
  if (!first) {
    p.rect(3, top - 7, 2, 8, color)
    p.oval(2, top, 3, 2, color)
  }
  p.glow(0, -22, 24, color, on ? 0.47 : 0.28)
}
function water(p: Pixel, empty: boolean) {
  p.rect(-13, -29, 26, 29, ink)
  p.rect(-11, -28, 21, 26, lilac)
  p.rect(-9, -24, 17, 16, indigo)
  p.rect(-8, -22, 15, 11, ink)
  p.rect(-8, -14, 16, 3, purple)
  p.rect(-2, -23, 4, 4, rose)
  p.rect(-1, -19, 2, 3, empty ? purple : aqua)
  p.oval(0, -34, 10, 9, ink)
  p.oval(0, -34, 8, 8, empty ? purple : '#24379d')
  if (!empty) {
    p.oval(0, -33, 7, 6, '#46a7fb')
    p.rect(-7, -35, 14, 2, aqua)
  }
  p.rect(-5, -39, 2, 5, white)
  for (let i = 0; i < 4; i++) p.rect(-8 + i * 5, -8, 2, 4, indigo)
}
function caseOf(p: Pixel, x: number, y: number, width: number, height: number, odd: boolean) {
  const main = odd ? '#a33c5e' : '#25637d'
  p.rect(x + width / 2 - 5, y - height - 4, 10, 6, ink)
  p.rect(x + width / 2 - 3, y - height - 2, 6, 4, lilac)
  p.rect(x, y - height, width, height, ink)
  p.rect(x + 2, y - height + 2, width - 4, height - 4, main)
  p.rect(x + 2, y - height + 2, width - 4, 2, odd ? rose : aqua)
  p.rect(x + 1, y - height + 5, width - 2, 1, ink)
  for (const dx of [x + 4, x + width - 7]) {
    p.rect(dx - 1, y - height, 5, height, ink)
    p.rect(dx, y - height + 1, 3, height - 2, '#b96b43')
    p.rect(dx, y - height + 5, 3, 3, warm)
  }
  p.rect(x + width / 2 - 2, y - height + 5, 5, 4, warm)
  p.rect(x + width / 2, y - height + 6, 1, 2, ink)
  p.rect(x + width / 2 - 5, y - 6, 8, 2, '#efc9a3')
}

function mark(p: Pixel, a: Readonly<AgentSave>, t: number) {
  if (a.state !== 'alert' && a.state !== 'search') return
  const y = -38 + 2 * Math.sin(t * 12)
  const found = a.state === 'alert'
  p.oval(0, 1 + y, 7, 8, ink)
  p.oval(0, y, 7, 8, found ? white : lilac)
  p.rect(-1, 7 + y, 3, 4, found ? white : lilac)
  const color = found ? '#e6374a' : ink
  p.rect(-1, y + 4, 3, 2, color)
  if (found) p.rect(-1, y - 5, 3, 8, color)
  else {
    p.rect(-3, y - 5, 6, 2, color)
    p.rect(-4, y - 4, 2, 3, color)
    p.rect(2, y - 4, 2, 4, color)
    p.rect(-1, y, 4, 2, color)
  }
}

function staff(c: Canvas, n: NPC, w: World, t: number) {
  const a = w.agent(n.id)
  const friend = n.id === 'snipfriend'
  c.save()
  c.scale(0.72, 0.72)
  c.translate(0, -24)
  if (a?.dir === 'right') c.scale(-1, 1)
  drawSniplet(c, t, { stride: a?.walk, friendly: friend }, n.id === 'east')
  c.restore()
  if (a) mark(new Pixel(c), a, t)
}

function frozen(c: Canvas) {
  const p = new Pixel(c)
  c.save()
  c.scale(0.72, 0.72)
  c.translate(0, -24)
  drawSniplet(c, 0, { hurt: true })
  c.restore()
  p.rect(-15, -34, 29, 33, '#6ad3ff99')
  p.rect(-13, -34, 1, 29, '#b5fdff')
  p.line(9, -34, -14, -13, '#b6eeff')
  p.line(13, -32, -13, -8, '#b6eeff')
  p.star(-10, -31, 3, '#eeffff')
  p.oval(0, -1, 17, 2, '#64c6ef')
}

/** @brief 给行李箱和冰雕分配真实的遮挡顺序。 */
export function props(c: Canvas, world: World, cast: { y: number; draw: () => void }[]) {
  if (world.room.id !== 'station') return
  for (const [i, r] of world.room.solids!.slice(0, 2).entries()) {
    cast.push({
      y: r.y + r.h,
      draw() {
        c.save()
        c.translate(r.x, r.y + r.h)
        c.scale(2, 2)
        const p = new Pixel(c)
        p.oval(r.w / 4, -1, r.w / 4 + 2, 4, ink)
        caseOf(p, 0, 0, i ? 38 : 30, 22, false)
        if (!i) caseOf(p, 29, -2, 28, 25, true)
        caseOf(p, 7, -21, 25, 15, true)
        c.restore()
      },
    })
  }
  for (const id of ['west', 'east']) {
    const a = world.agent(id)
    if (!a || !world.has(id + 'Ice')) continue
    cast.push({
      y: a.y,
      draw() {
        c.save()
        c.translate(Math.round(a.x), Math.round(a.y))
        c.scale(2, 2)
        frozen(c)
        c.restore()
      },
    })
  }
}

/** @brief 绘制第二章物件。 */
export function railwayActor(c: Canvas, n: NPC, w: World, t: number) {
  c.save()
  c.translate(Math.round(n.x), Math.round(n.y))
  c.scale(2, 2)
  const p = new Pixel(c)
  switch (n.id) {
    case 'signalA':
    case 'signalB':
      signal(p, t, n.id === 'signalA', w.has('boarding') || (n.id === 'signalA' && w.has('low')))
      break
    case 'rest':
      water(p, w.has('drank'))
      break
    case 'seat':
    case 'last':
    case 'curtain':
      p.glow(0, -15, 16, warm, 0.42)
      p.star(0, -15, Math.round(5 + 2 * Math.sin(t * 4)), white)
      break
    case 'snipfriend':
    case 'west':
    case 'east':
      staff(c, n, w, t)
      break
    case 'conductor':
      c.scale(0.32, 0.32)
      drawMaestro(c, 0, -89, t, 0)
      break
  }
  c.restore()
}
