/** @file 地图上的地点、出口与交互提示。面板宽度以当前译文和实际加载的字体为准。 */
import type { World } from '../engine/index.ts'
import { Pixel } from '../kit/index.ts'

type Canvas = CanvasRenderingContext2D
const coral = '#ff8279'
const white = '#fffaf3'
const black = '#080611'
const font = (size: number) => size + 'px UltraPixel,"Noto Sans CJK SC",sans-serif'

function panel(c: Canvas, x: number, y: number, w: number, h: number) {
  c.fillStyle = black
  c.fillRect(x - 2, y - 2, w + 4, h + 4)
  c.fillStyle = white
  c.fillRect(x, y, w, h)
  c.fillStyle = black
  c.fillRect(x + 3, y + 3, w - 6, h - 6)
}

/** @brief 只在译名超出可用区域时压缩。偶数宽度保证文字中心始终落在整像素。 */
function widthFor(c: Canvas, name: string, minimum: number, padding: number) {
  const width = 2 * Math.ceil((c.measureText(name).width + padding) / 2)
  // 地名牌从 x=20 开始，终曲标题从 x=235 开始，最长的地名仍留出 13 像素。
  return Math.min(202, Math.max(minimum, width))
}

function location(c: Canvas, name: string) {
  c.font = font(18)
  const w = widthFor(c, name, 130, 52)
  panel(c, 20, 20, w, 42)
  new Pixel(c).star(41, 41, 7, coral)
  c.fillStyle = white
  c.fillText(name, 33 + w / 2, 40, w - 52)
}

function exitSign(c: Canvas, name: string, dir: number, time: number, hintX: number, hintY: number) {
  c.font = font(16)
  const w = widthFor(c, name, 118, 46)
  const x = dir === 1 ? 745 - w / 2 : 23 + w / 2
  const overlap = Math.abs(hintX - x) < w / 2 + 22 && Math.abs(hintY - 166) < 52
  const y = !overlap ? 166 : Math.abs(hintY - 104) >= 52 ? 104 : 222
  panel(c, x - w / 2, y - 18, w, 36)
  c.fillStyle = white
  c.fillText(name, x - 12 * dir, y - 1, w - 46)
  c.fillStyle = coral
  const arrow = w / 2 - 14 + Math.round(2 * Math.sin(time * 4))
  for (let j = -3; j <= 3; j++) {
    c.fillRect(x + dir * (arrow - Math.abs(j) * 2) - 2, y + 2 * j - 1, 5, 2)
  }
}

function ending(world: World) {
  if (world.has('depart')) {
    if (world.has('silentEnd')) return 'ice'
    if (world.has('choirEnd')) return 'choir'
    return world.has('duet') ? 'ride' : 'stop'
  }
  if (world.has('credits') && world.room.id === 'vault') return world.has('sunrise') ? 'sun' : 'dark'
}

/** @brief 绘制固定在屏幕边缘的指示牌。交互提示随相机移动，出口箭头让开提示。 */
export function signs(c: Canvas, world: World, time: number, offset: number) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const name = (key: string) => world.i18n.t('map.' + key)
  location(c, name(world.room.id))
  const target = world.focus
  const npc = target?.npc
  const x = target
    ? Math.max(20, Math.min(748, Math.round(target.npc.x - offset + (target.rules.promptX ?? 0))))
    : 0
  const hint = target
    ? Math.max(23, Math.min(403, target.npc.y + (target.rules.promptY ?? -100), world.hero.y - 92))
    : 0
  for (const exit of world.room.exits ?? []) {
    if (!world.allows(exit)) continue
    if (exit.x < offset || exit.x > offset + 768) continue
    exitSign(c, name(exit.to), exit.x - offset > 384 ? 1 : -1, time, x, hint)
  }
  const title = ending(world)
  if (title) {
    panel(c, 235, 20, 298, 42)
    c.font = font(22)
    c.fillStyle = '#ffd466'
    c.fillText(name(title), 384, 41, 270)
  }
  if (!npc) return
  const y = Math.round(hint + Math.sin(time * 4) * 3)
  panel(c, x - 15, y - 15, 30, 30)
  c.font = font(19)
  c.fillStyle = white
  c.fillText('Z', x, y - 1, 19)
  c.fillStyle = coral
  for (let j = 0; j < 3; j++) c.fillRect(x - 6 + j * 2, y + 18 + j * 2, 12 - j * 4, 2)
}
