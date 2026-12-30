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
  if (part === 'portrait') return theme.portrait?.(c, 'guide', t, key === 'talk')
  if (part === 'hunter' || part === 'enemy') {
    if (part === 'hunter') {
      c.translate(0, -27)
      c.scale(0.23, 0.23)
    }
    return drawEnemy(
      c,
      0,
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

/** @brief 使用同一组采样选项。原比例显示逻辑像素，放大时只使用整数倍。 */
export function stage(c: Ink, model: Model, seconds: number, zoom: boolean) {
  board(c)
  const { target, action, source } = model
  const { fit, anchor } = costumeFrame(target.place)
  const z = zoom ? Math.max(1, Math.floor(Math.min(328 / fit.w, 208 / fit.h))) : 1
  const baseline = centerY + Math.round((anchor.y - 0.5) * fit.h * z)
  const x = centerX + z * (source?.binding.dx ?? 0),
    y = baseline + z * (source?.binding.dy ?? 0)
  c.save()
  c.lineWidth = 1
  c.strokeStyle = '#494263'
  c.setLineDash([3, 4])
  c.strokeRect(
    Math.round(centerX - fit.w * z * 0.5) + 0.5,
    Math.round(centerY - fit.h * z * 0.5) + 0.5,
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

export interface Cells {
  columns: number
  rows: number
}
/** @brief 原图模式显示编号和当前帧裁切框。frame 的矩形仍使用未经缩放的原始像素。 */
export function sheet(c: Ink, source: HTMLCanvasElement, model: Model, seconds: number, grid?: Cells) {
  board(c)
  const { width: w, height: h } = source
  const s = Math.min(368 / w, 240 / h)
  const scale = s >= 1 ? Math.floor(s) : s
  const left = Math.round((384 - w * scale) / 2),
    top = Math.round((256 - h * scale) / 2)
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(source, left, top, Math.round(w * scale), Math.round(h * scale))
  if (grid && grid.columns > 0 && grid.rows > 0 && w % grid.columns === 0 && h % grid.rows === 0) {
    const cw = (w * scale) / grid.columns,
      ch = (h * scale) / grid.rows
    c.fillStyle = '#bcbcf573'
    if (cw >= 4)
      for (let i = 1; i < grid.columns; i++)
        c.fillRect(Math.round(left + cw * i), top, 1, Math.round(h * scale))
    if (ch >= 4)
      for (let j = 1; j < grid.rows; j++)
        c.fillRect(left, Math.round(top + ch * j), Math.round(w * scale), 1)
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
      Math.round(left + frame.x * scale) + 0.5,
      Math.round(top + frame.y * scale) + 0.5,
      Math.max(1, Math.round(frame.w * scale) - 1),
      Math.max(1, Math.round(frame.h * scale) - 1),
    )
  }
  c.restore()
}
