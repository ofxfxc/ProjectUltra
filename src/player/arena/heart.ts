/** @file 灵魂与擦弹外沿。空心像素心在子弹下方绘制，圆形判定只出现在显式调试层。 */
import { visualEffects } from '../visuals.ts'
import type { Arena } from '../../engine/index.ts'
import { stamp, type Ink } from '../paint.ts'
import { soulColors } from './abilities.ts'

/** @brief 原点为心的中心，已处理弹跳与方向，intensity 在 0–1 之间。 */
export type SoulPainter = (c: Ink, a: Arena, color: string, intensity: number) => void

export const heart = [
  '.###.###.',
  '#########',
  '#########',
  '#########',
  '.#######.',
  '..#####..',
  '...###...',
  '....#....',
]
const shell = [
  '..####.....####..',
  '.##..##...##..##.',
  '##....##.##....##',
  '#......###......#',
  '#...............#',
  '#...............#',
  '##.............##',
  '.##...........##.',
  '..##.........##..',
  '...##.......##...',
  '....##.....##....',
  '.....##...##.....',
  '......##.##......',
  '.......###.......',
  '........#........',
]

/** @brief 能力方向与入场时心的朝向一致。 */
export function soulAngle(a: Arena) {
  if (a.mode === 'dash' || a.mode === 'shot') return -Math.PI / 2
  if (a.mode === 'gravity')
    return { down: 0, right: -Math.PI / 2, left: Math.PI / 2, up: Math.PI }[a.soul.pull]
  return 0
}

function position(c: Ink, a: Arena) {
  const lift = Math.min(a.soul.powers.bounce.height, Math.max(0, a.y - a.box.top - 9))
  c.translate(Math.round(a.x), Math.round(a.y - lift))
  c.rotate(soulAngle(a))
}

/** @brief 空心护盾按擦弹强度从亮白回落到灵魂本色，不扩大受击范围。 */
export const heartShield: SoulPainter = (c, a, color, flash) => {
  const z = Math.max(0.8, Math.min(1.5, a.graze.scale.reach))
  c.scale(z, z)
  c.globalAlpha = flash * 0.95
  stamp(c, shell, -17, -15, 2, color)
  if (visualEffects(a.events, 'arena').reduceFlashes) return
  c.globalAlpha = Math.max(0, (flash - 0.43) * 1.55)
  stamp(c, shell, -17, -15, 2, '#fff')
}

export function grazeLayer(c: Ink, a: Arena, paint: SoulPainter | false = heartShield) {
  const flash = a.graze.intensity(a.time)
  if (!flash || !paint) return
  c.save()
  try {
    position(c, a)
    paint(c, a, soulColors[a.mode], flash)
  } finally {
    c.restore()
  }
}

export function drawSoul(c: Ink, a: Arena, debug: boolean, paint?: SoulPainter) {
  c.save()
  try {
    position(c, a)
    const color = soulColors[a.mode]
    const alpha =
      a.shield > 0 && visualEffects(a.events, 'arena').reduceFlashes
        ? 0.7
        : Math.floor(a.shield * 8) % 2
          ? 0.46
          : 1
    if (paint) paint(c, a, color, alpha)
    else {
      c.globalAlpha = alpha
      stamp(c, heart, -9, -8, 2, color)
    }
  } finally {
    c.restore()
  }
  if (!debug) return
  c.save()
  c.lineWidth = 1
  for (const r of [a.radius + a.graze.radius, a.radius]) {
    c.strokeStyle = r === a.radius ? '#fff' : '#58ffac'
    c.beginPath()
    c.arc(a.x, a.y, r, 0, Math.PI * 2)
    c.stroke()
  }
  c.restore()
}
