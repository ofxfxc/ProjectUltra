/** @file 战场边框、精确判定区、预警投影、弹体和灵魂的像素渲染。 */
import { sparks } from './contacts.ts'
import { drawPowers, drawUnderlay, soulColors } from './abilities.ts'
import type { Arena, Bullet } from '../../engine/index.ts'
import { frame, stamp, type Ink } from '../paint.ts'

/** @brief 调试层和自定义弹体画笔。画笔返回 true 时接管默认绘制。 */
export interface ArenaView {
  hitboxes?: boolean
  drawBullet?: (c: Ink, b: Bullet, a: Arena) => boolean
}

const heart = [
  '.###.###.',
  '#########',
  '#########',
  '#########',
  '.#######.',
  '..#####..',
  '...###...',
  '....#....',
]
const outline = [
  '..###...###..',
  '.#####.#####.',
  '###.#####.###',
  '##...###...##',
  '#.....#.....#',
  '#...........#',
  '##.........##',
  '.##.......##.',
  '..##.....##..',
  '...##...##...',
  '....##.##....',
  '.....###.....',
  '......#......',
]

function colorOf(b: Bullet) {
  if (b.dash === 'parry') return '#ff68db'
  if (b.dash === 'break' || b.durability) return '#369aff'
  if (b.exposure) return '#ae72ff'
  if (b.blocks && b.blocks > 1) return '#ffb632'
  if (b.rule === 'moving') return '#45e3ff'
  if (b.rule === 'still') return '#ff9434'
  if (b.rule === 'tp') return '#ffdc51'
  if (b.rule === 'heal') return '#49ff73'
  return b.kind === 'gold' ? '#ffcf54' : b.kind === 'ice' ? '#88c1ff' : '#fff'
}

// 每颗普通弹只需一次 drawImage。仅为一组常用尺寸和固定色板建立缓存。
const sprites = new Map<string, HTMLCanvasElement>()
function orb(c: Ink, x: number, y: number, size: number, color: string) {
  const key = color + size
  let sprite = sprites.get(key)
  if (!sprite) {
    sprite = document.createElement('canvas')
    sprite.width = sprite.height = size * 2
    const p = sprite.getContext('2d')!
    p.fillStyle = color
    for (let j = 0; j < 2 * size; j++) {
      const dx = Math.round(Math.sqrt(size * size - (j - size + 0.5) ** 2))
      p.fillRect(size - dx, j, 2 * dx, 1)
    }
    if (size > 3) {
      p.fillStyle = '#090913'
      p.fillRect(size - 2, size - 2, 4, 4)
      p.fillStyle = color
      p.fillRect(size - 1, size - 1, 2, 2)
    }
    sprites.set(key, sprite)
  }
  c.drawImage(sprite, x - size, y - size)
}

function paint(c: Ink, b: Bullet, debug: boolean) {
  const x = Math.round(b.x),
    y = Math.round(b.y)
  const color = colorOf(b),
    warn = b.age < b.warning
  const r = Math.max(1, Math.round(b.radius))
  if (b.rule === 'tp' && !b.shape && !warn && !debug) {
    c.fillStyle = color
    for (let i = 1 - r; i < r; i++) {
      const w = r - Math.abs(i)
      c.fillRect(x - w, y + i, w * 2, 1)
    }
    c.fillStyle = '#fff'
    c.fillRect(x - 1, y - r + 2, 2, Math.max(1, r * 2 - 4))
    return
  }
  if (!b.shape && !debug && b.dash === 'parry') {
    c.save()
    c.translate(x, y)
    c.fillStyle = warn ? '#fff6ae' : color
    const flash = warn && Math.sin(b.age * 34) > 0
    for (let j = -r + 1; j < r; j++) {
      const w = Math.round(Math.sqrt(r * r - j * j))
      c.fillRect(-w, j, 2 * w, 1)
      if (!flash && w > 3 && Math.abs(j) < r - 3) {
        c.fillStyle = '#360c26'
        c.fillRect(-w + 3, j, 2 * w - 6, 1)
        c.fillStyle = warn ? '#fff6ae' : color
      }
    }
    c.fillStyle = flash ? '#ed4771' : '#fff'
    const n = Math.max(2, Math.floor(r * 0.45))
    for (let j = -n; j <= n; j++) c.fillRect(Math.abs(j) - Math.floor(n * 0.6), j, 3, 1)
    c.restore()
    return
  }
  if (!b.shape && !warn && !debug && r <= 16) {
    orb(c, x, y, r, color)
    return
  }
  c.save()
  c.translate(x, y)
  if (b.angle) c.rotate(b.angle)
  c.strokeStyle = debug ? '#f641d5' : warn && b.kind !== 'pulse' ? '#ff3e4d' : color
  c.fillStyle = color
  if (warn) {
    c.globalAlpha = 0.6 + 0.4 * Math.cos(b.age * Math.PI * 12)
    c.setLineDash([5, 5])
  }
  c.lineWidth = debug ? 1 : 2
  const shape = b.shape
  if (shape?.type === 'rect') {
    const w = shape.width,
      h = shape.height
    if (b.kind === 'pulse' && !debug) {
      c.globalAlpha = warn ? 0.15 + 0.4 * (b.age / b.warning) : 0.74
      c.lineWidth = 3
      for (let i = -h; i < w + h; i += 22) {
        c.beginPath()
        c.moveTo(i - w * 0.5, -h * 0.5)
        c.lineTo(i - w * 0.5 + h, h * 0.5)
        c.stroke()
      }
    } else if (warn || debug) c.strokeRect(-w * 0.5, -h * 0.5, w, h)
    else {
      c.fillRect(-w * 0.5, -h * 0.5, w, h)
      if (w > 9 && h > 9) {
        c.fillStyle = '#1c1933'
        c.fillRect(3 - w * 0.5, 3 - h * 0.5, w - 6, h - 6)
      }
    }
  } else if (shape) {
    const l = shape.length * 0.5
    c.beginPath()
    c.moveTo(-l, 0)
    c.lineTo(l, 0)
    c.lineCap = 'round'
    if (warn && !debug) {
      c.setLineDash([])
      c.lineWidth = Math.max(1, 2 * b.radius)
      c.strokeStyle = '#ee3048'
      c.globalAlpha = 0.13 + (0.2 * b.age) / b.warning
      c.stroke()
      c.setLineDash([8, 6])
      c.lineWidth = 2
      c.strokeStyle = '#ff7170'
      c.globalAlpha = 0.58 + 0.42 * Math.cos(b.age * 29)
    } else {
      c.lineWidth = Math.max(1, 2 * b.radius)
      if (debug) c.globalAlpha = 0.5
    }
    c.stroke()
    if (!warn && !debug && b.radius >= 3) {
      c.strokeStyle = '#ff675c'
      c.lineWidth = b.radius
      c.stroke()
    }
  } else {
    c.beginPath()
    c.arc(0, 0, b.radius, 0, Math.PI * 2)
    if (debug || warn) c.stroke()
    else c.fill()
  }
  c.restore()
}

/** @brief 绘制带可衰减双层擦弹轮廓的灵魂。 */
function drawSoul(c: Ink, a: Arena, debug: boolean) {
  const x = Math.round(a.x),
    y = Math.round(a.y)
  const color = soulColors[a.mode]
  const flash = a.graze.intensity(a.time)
  c.save()
  c.translate(x, y)
  if (a.mode === 'dash' || a.mode === 'shot') c.rotate(-Math.PI / 2)
  if (a.mode === 'gravity') {
    c.rotate({ down: 0, right: -Math.PI / 2, left: Math.PI / 2, up: Math.PI }[a.soul.pull])
  }
  if (flash > 0) {
    c.globalAlpha = flash * 0.74
    stamp(c, outline, -19, -18, 3, color)
    c.globalAlpha = Math.max(0, flash * 1.4 - 0.24)
    stamp(c, outline, -13, -12, 2, '#fff')
  }
  c.globalAlpha = Math.floor(a.shield * 8) % 2 ? 0.46 : 1
  stamp(c, heart, -9, -8, 2, color)
  if (debug) {
    c.globalAlpha = 1
    for (const r of [a.radius + a.graze.radius, a.radius]) {
      c.strokeStyle = r === a.radius ? '#fff' : '#58ffac'
      c.lineWidth = 1
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
  }
  c.restore()
}

/** @brief 与物理模拟使用同一个旋转中心，支持指针逆变换和可视化判定。 */
export function drawArena(c: Ink, a: Arena, options: ArenaView = {}) {
  const { left, right, top, bottom, rotation } = a.board.current
  const w = right - left,
    h = bottom - top
  c.save()
  if (rotation) {
    c.translate((left + right) * 0.5, (top + bottom) * 0.5)
    c.rotate(rotation)
    c.translate(-(left + right) * 0.5, -(top + bottom) * 0.5)
  }
  const edge = a.time < 0.12 ? '#fff' : '#39f56a'
  frame(c, left - 7, top - 7, w + 14, h + 14, '#000', '#000', 2)
  frame(c, left - 5, top - 5, w + 10, h + 10, edge, '#000', 5)
  c.fillStyle = '#242438'
  c.fillRect(left - 4, bottom + 10, w + 8, 3)
  c.fillStyle = edge
  c.fillRect(left - 4, bottom + 10, Math.round((w + 8) * a.remaining), 3)
  c.beginPath()
  c.rect(left, top, w, h)
  c.clip()
  drawUnderlay(c, a)
  for (const b of a.bullets) {
    const r = b.extent
    if (b.x + r < left || b.x - r > right || b.y + r < top || b.y - r > bottom) continue
    if (!options.drawBullet?.(c, b, a)) paint(c, b, false)
    if (b.exposure && b.lit) {
      c.fillStyle = '#fff'
      c.fillRect(
        Math.round(b.x - b.extent),
        Math.round(b.y - b.extent - 5),
        Math.ceil((2 * b.extent * b.lit) / b.exposure),
        3,
      )
    }
    if (options.hitboxes) paint(c, b, true)
  }
  drawPowers(c, a)
  sparks(c, a)
  drawSoul(c, a, !!options.hitboxes)
  c.restore()
}
