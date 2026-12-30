/** @file 离线动作台。只改表现层的局部时间，取景不推进游戏或输入。 */
import type { ArtBinding, SpriteAsset } from '../../../author/index.ts'
import type { Direction } from '../../../engine/index.ts'
import {
  artStyle,
  costumeFrame,
  drawAsset,
  sampleSprite,
  type PartyPose,
} from '../../../player/index.ts'
import type { Ink } from '../../../player/paint.ts'
import {
  drawEnemy,
  drawFixture,
  drawParty,
  drawWalker,
  keeper,
  createTheme,
} from '../../../kit/index.ts'
import { sheetWindow, validCells, type Cells } from './cells.ts'
import type { Subject } from './catalog.ts'
import { requests } from './motion.ts'

export interface Model {
  target: Subject
  action: string
  source?: { binding: ArtBinding; asset: SpriteAsset }
}
const theme = createTheme()
const centerX = 192,
  centerY = 128

function original(c: Ink, target: Subject, action: string, t: number) {
  const { index = 0, part, icon } = target
  const [key, facing] = action.split('.')
  if (icon)
    return drawFixture(c, icon, 0, 0, t, {
      active: key === 'on' || key === 'turnOn',
      changed: key.startsWith('turn') ? t % 1.3 : undefined,
    })
  if (part === 'guide') return keeper(c, 0, 0, t)
  if (part === 'portrait')
    return theme.portrait?.(c, target.index === undefined ? 'guide' : String(index), t, key === 'talk')
  if (part === 'hunter' || part === 'enemy') {
    if (part === 'hunter') {
      c.translate(0, -27)
      c.scale(0.23, 0.23)
    }
    return drawEnemy(
      c,
      index,
      0,
      0,
      t,
      key === 'ready' ? 100 : 0,
      ['hurt', 'frozen', 'defeated'].includes(key),
      key === 'tired',
    )
  }
  if (part === 'walker') {
    return drawWalker(
      c,
      index,
      {
        x: 0,
        y: 0,
        dir: (facing ?? 'down') as Direction,
        walk: ['run', 'walk'].includes(key) ? t : -1,
        running: key === 'run',
      },
      t,
      key === 'ko',
    )
  }
  if (part === 'card') {
    c.beginPath()
    c.rect(-24, -21, 49, 42)
    c.clip()
    c.translate(0, 43)
  }
  return drawParty(c, index, 0, 0, t, key as PartyPose)
}

export function pick(model: Model) {
  if (!model.source) return
  const { binding, asset } = model.source
  return sampleSprite(
    asset,
    requests(model.action),
    0,
    artStyle(costumeFrame(model.target.place), binding),
  )
}

function board(c: Ink) {
  c.fillStyle = '#0a0917'
  c.fillRect(0, 0, 384, 256)
  c.fillStyle = '#111024'
  for (let x = 0; x < 24; x++) for (let y = x % 2; y < 16; y += 2) c.fillRect(x * 16, y * 16, 16, 16)
}

/** @brief 按整个动作的独立画幅取景，不因透明裁边或大小不同的关键帧产生抖动。 */
export function viewpoint(model: Model) {
  const { fit, anchor } = costumeFrame(model.target.place)
  let left = -fit.w * anchor.x,
    top = -fit.h * anchor.y,
    right = left + fit.w,
    bottom = top + fit.h
  const choice = pick(model)
  if (model.source && choice) {
    const {
      asset,
      binding: { dx = 0, dy = 0 },
    } = model.source
    const scale = choice.options.scale ?? 1
    for (const { value } of asset.clips[choice.name].frames) {
      const { w, h } = value.trim ?? value
      left = Math.min(left, dx - w * scale * anchor.x)
      right = Math.max(right, dx + w * scale * (1 - anchor.x))
      top = Math.min(top, dy - h * scale * anchor.y)
      bottom = Math.max(bottom, dy + h * scale * (1 - anchor.y))
    }
  }
  const w = right - left,
    h = bottom - top
  const room = Math.min(352 / w, 224 / h)
  // 刚好能 1:1 展示的原画优先保留整像素。超出画布才缩小。
  const z = w <= 384 && h <= 256 ? Math.max(1, Math.floor(room)) : room
  return {
    z,
    ax: Math.round(centerX - ((left + right) * z) / 2),
    ay: Math.round(centerY - ((top + bottom) * z) / 2),
  }
}

/** @brief 不传取景参数时固定为 1:1，原点保持在角色的标准位置。 */
export function stage(c: Ink, model: Model, seconds: number, view?: ReturnType<typeof viewpoint>) {
  board(c)
  const { target, action, source } = model
  const { fit, anchor } = costumeFrame(target.place)
  const { z, ax, ay } = view ?? { z: 1, ax: centerX, ay: centerY + Math.round((anchor.y - 0.5) * fit.h) }
  const x = ax + Math.round(z * (source?.binding.dx ?? 0)),
    y = ay + Math.round(z * (source?.binding.dy ?? 0))
  c.save()
  c.lineWidth = 1
  c.strokeStyle = '#494263'
  c.setLineDash([3, 4])
  c.strokeRect(
    Math.round(ax - fit.w * z * anchor.x) + 0.5,
    Math.round(ay - fit.h * z * anchor.y) + 0.5,
    Math.floor(fit.w * z),
    Math.floor(fit.h * z),
  )
  c.setLineDash([])
  c.translate(x, y)
  c.scale(z, z)
  if (source)
    drawAsset(c, source.asset, 0, 0, requests(action), seconds, {
      ...artStyle({ fit, anchor }, source.binding),
      rate: 1,
    })
  else original(c, target, action, seconds)
  c.restore()
  c.strokeStyle = '#75f5d6'
  c.lineWidth = 1
  c.beginPath()
  c.moveTo(x + 0.5, y - 4)
  c.lineTo(x + 0.5, y + 5)
  c.moveTo(x - 4, y + 0.5)
  c.lineTo(x + 5, y + 0.5)
  c.stroke()
}

/** @brief 原图模式显示编号和当前帧裁切框。frame 的矩形仍使用未经缩放的原始像素。 */
export function sheet(
  c: Ink,
  source: HTMLCanvasElement,
  model: Model,
  seconds: number,
  grid?: Cells,
  hover?: number,
) {
  board(c)
  const { left, top, width, height, sx, sy } = sheetWindow(source)
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(source, left, top, width, height)
  if (grid && validCells(source, grid)) {
    const cw = width / grid.columns,
      ch = height / grid.rows
    c.fillStyle = '#bcbcf573'
    if (cw >= 4)
      for (let i = 1; i < grid.columns; i++) c.fillRect(Math.round(left + cw * i), top, 1, height)
    if (ch >= 4) for (let j = 1; j < grid.rows; j++) c.fillRect(left, Math.round(top + ch * j), width, 1)
    if (cw >= 25 && ch >= 21) {
      c.font = '11px monospace'
      c.textBaseline = 'top'
      for (let j = 0; j < grid.rows; j++)
        for (let i = 0; i < grid.columns; i++) {
          const x = Math.round(left + cw * i),
            y = Math.round(top + ch * j)
          c.fillStyle = '#151128df'
          c.fillRect(x + 1, y + 1, 22, 14)
          c.fillStyle = '#ffe566'
          c.fillText(String(j * grid.columns + i + 1), x + 3, y + 2)
        }
    }
  }
  if (model.source) {
    const { asset, binding } = model.source
    const { frame } = sampleSprite(asset, requests(model.action), seconds, { aliases: binding.aliases })
    c.strokeStyle = '#69ffce'
    c.lineWidth = 1
    c.strokeRect(
      Math.round(left + frame.x * sx) + 0.5,
      Math.round(top + frame.y * sy) + 0.5,
      Math.max(1, Math.round(frame.w * sx) - 1),
      Math.max(1, Math.round(frame.h * sy) - 1),
    )
  }
  if (grid && hover && validCells(source, grid)) {
    const cw = width / grid.columns,
      ch = height / grid.rows
    const x = Math.floor(left + ((hover - 1) % grid.columns) * cw)
    const y = Math.floor(top + Math.floor((hover - 1) / grid.columns) * ch)
    c.fillStyle = '#ffcb523a'
    c.fillRect(x, y, cw, ch)
    c.strokeStyle = '#ffce51'
    c.lineWidth = 1
    c.strokeRect(x + 0.5, y + 0.5, Math.max(1, cw - 1), Math.max(1, ch - 1))
    c.font = 'bold 14px monospace'
    c.textBaseline = 'top'
    c.fillStyle = '#ffc955'
    const text = '#' + hover,
      labelWidth = Math.ceil(c.measureText(text).width) + 12
    const corner = x < 100 && y < 52 ? 380 - labelWidth : 4
    c.fillRect(corner, 4, labelWidth, 23)
    c.fillStyle = '#0b0611'
    c.fillText(text, corner + 6, 8)
  }
  c.restore()
}
