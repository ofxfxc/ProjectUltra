import { Pixel, random } from '../../kit/art/pixel.ts'
import { vault } from '../chapter.ts'
import type { World } from '../../engine/index.ts'

const midnight = '#080619',
  rim = '#6b509c',
  violet = '#312553',
  steel = '#706ea9',
  gold = '#f6b555'

function clock(p: Pixel, x: number, y: number, r: number, t: number) {
  for (const [inset, color] of [
    [0, midnight],
    [2, '#986364'],
    [4, gold],
    [5, '#4b3040'],
    [7, midnight],
  ] as const)
    p.oval(x, y, r - inset, r - inset, color)
  for (let i = 0; i < 60; i++) {
    const u = Math.sin((i * Math.PI) / 30),
      v = Math.cos((i * Math.PI) / 30)
    const d = i % 5 === 0 ? r - 14 : r - 10
    p.line(x + u * d, y + v * d, x + u * (r - 7), y + v * (r - 7), i % 5 === 0 ? '#ffe59a' : rim)
  }
  for (const [a, len] of [
    [Math.floor(t) * 0.12, r - 10],
    [t * 0.028 + 4, r * 0.55],
  ]) {
    p.line(x, y, x + Math.sin(a) * len, y - Math.cos(a) * len, '#ff8651')
    p.line(x + 1, y, x + 1 + Math.sin(a) * len, y - Math.cos(a) * len, '#fff7cd')
  }
  p.star(x, y, 5, gold)
}

function towerWindow(p: Pixel, x: number, sun: boolean) {
  const glow = sun ? '#ff9147' : '#1db7fc'
  const base = sun ? '#a14781' : '#285dbc'
  for (let i = -31; i <= 31; i++) {
    const y = Math.floor(Math.abs(i) * 0.75) + 7
    p.rect(x + i, y, 1, 102 - y, rim)
    p.rect(x + i, y + 1, 1, 101 - y, midnight)
    p.rect(x + i, y + 6, 1, 94 - y, steel)
    if (Math.abs(i) > 26) continue
    p.rect(x + i, y + 7, 1, 94 - y, base)
    p.rect(x + i, y + 7, 1, 2, glow)
    const dy = 52 - Math.abs(i % 13) * 1.4
    p.rect(x + i, dy, 1, 68 - dy, glow)
    p.rect(x + i, 71 + Math.sin(i * 0.3) * 3, 1, 23, base)
  }
  for (let j = -25; j < 26; j += 13) {
    p.rect(x + j, 36, 2, 65, midnight)
    p.line(x + j, 41, x + j + 6, 30, midnight)
    p.line(x + j + 6, 30, x + j + 13, 41, midnight)
  }
  p.oval(x, 36, 14, 14, midnight)
  p.oval(x, 36, 12, 12, base)
  p.star(x, 36, 10, glow)
  p.star(x, 36, 5, '#dcfaff')
  for (let i = 0; i < 3; i++) p.rect(x - 30, 91 + i * 3, 61, 1, midnight)
  p.glow(x, 59, 42, glow, 0.25)
}

function pillar(p: Pixel, x: number, foot: number) {
  p.rect(x - 10, 0, 21, foot, midnight)
  p.rect(x - 8, 0, 16, foot, '#241a49')
  p.rect(x - 8, 0, 2, foot, steel)
  p.rect(x + 5, 0, 2, foot, rim)
  for (let i = -4; i <= 4; i += 4) p.rect(x + i, 0, 2, foot, '#100c2e')
  for (const y of [20, foot - 23, foot - 9]) {
    p.rect(x - 14, y, 29, 9, midnight)
    p.rect(x - 13, y + 1, 27, 1, rim)
    p.rect(x - 12, y + 3, 25, 2, '#463364')
    p.rect(x - 13, y + 6, 27, 1, '#241b44')
  }
  p.rect(x - 2, 30, 5, 24, midnight)
  p.line(x, 30, x, 54, gold)
  p.star(x, 55, 5, '#ff8361')
  p.glow(x, 55, 15, '#ff5d33', 0.5)
}

function masonry(sun: boolean) {
  const layer = document.createElement('canvas')
  layer.width = vault.width
  layer.height = vault.height
  const c = layer.getContext('2d')!
  c.scale(2, 2)
  const p = new Pixel(c)
  const randomAt = random(254)
  p.rect(0, 0, 576, 216, midnight)
  for (let row = 0; row < 15; row++)
    for (let col = 0; col < 31; col++)
      p.rect(col * 20 - (row % 2) * 10, row * 8, 19, 7, randomAt() < 0.6 ? '#1a1438' : '#15122c')
  for (let x = 48; x < 576; x += 96) {
    towerWindow(p, x, sun)
    pillar(p, x - 48, 122)
    for (let j = 0; j < 3; j++) p.rect(x - 34, 102 + j * 4, 69, 2, violet)
  }
  for (let y = 0; y < 8; y++) {
    for (let i = 0; i < 25; i++) {
      const x = i * 24 - (y % 2) * 12
      p.rect(x, 121 + y * 11, 23, 10, randomAt() < 0.45 ? '#322655' : '#272044')
      p.rect(x, 121 + y * 11, 22, 1, '#443570')
      if (randomAt() > 0.3) p.rect(x + randomAt() * 10, 124 + y * 11, 8, 1, violet)
    }
  }
  for (const y of [146, 179]) {
    p.rect(0, y, 576, 4, '#542c68')
    p.rect(0, y, 576, 1, '#bb765d')
    for (let i = 0; i < 576; i += 6) p.rect(i, y + 2, 3, 1, gold)
  }
  p.rect(0, 150, 576, 29, '#4c184d')
  for (let i = 0; i < 576; i += 16) {
    for (const y of [152, 177]) p.line(i, y, i + 7, y, '#b23767')
    p.line(i, 156, i + 8, 164, '#893263')
    p.line(i + 8, 164, i, 172, '#893263')
  }
  for (let x = 0; x < 576; x += 32) {
    p.rect(x, 202, 31, 4, rim)
    p.rect(x, 203, 31, 4, violet)
    p.rect(x, 207, 31, 2, '#2c1b48')
    p.rect(x + 3, 208, 2, 6, steel)
  }
  for (const wall of vault.room.solids ?? []) {
    const x = (wall.x + wall.w / 2) / 2,
      y = (wall.y + wall.h) / 2
    p.rect(wall.x / 2, wall.y / 2, wall.w / 2, wall.h / 2, midnight)
    pillar(p, Math.round(x), Math.round(y))
    p.rect(wall.x / 2, y - 4, wall.w / 2, 4, '#453268')
  }
  return layer
}
const rooms = new Map<boolean, HTMLCanvasElement>()

/** @brief 钟塔的缓存背景、动态钟面与前景光尘，使用世界坐标。 */
export function hall(c: CanvasRenderingContext2D, w: World, time: number) {
  const day = w.has('sunrise')
  if (!rooms.has(day)) rooms.set(day, masonry(day))
  c.drawImage(rooms.get(day)!, 0, 0)
  c.save()
  c.scale(2, 2)
  const p = new Pixel(c)
  clock(p, 479, 67, 48, w.has('midnight') ? 0 : time)
  const r = random(107)
  for (let i = 0; i < 65; i++) {
    const x = r() * 576
    const y = (r() * 180 + time * ((i % 4) + 2)) % 180
    p.rect(x, y, 1, 1, i % 2 === 0 ? '#efd3ac' : steel)
  }
  c.restore()
}
