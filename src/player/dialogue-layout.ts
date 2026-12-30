/** @file 地图对白的布局。绘制和触摸读取相同的矩形。 */
import type { Dialogue, Game, Letter, Rect } from '../engine/index.ts'
import type { Ink } from './paint.ts'
import { limit, type Typeface } from './typography.ts'

/** @brief 对话卡片的外观。bounds 按 768 × 432 的逻辑像素给出。 */
export interface DialogueStyle extends Typeface {
  bounds?: Partial<Rect>
  /** @brief 在上、下方选择遮挡面积较小的一侧。矩形用屏幕像素表示，显式 bounds.y 优先。 */
  avoid?: readonly Readonly<Rect>[]
  /** @brief 均衡每个手动断行内部的短段。默认开启，false 沿用逐行填满。 */
  balance?: boolean
  portraitSize?: number
  /** @brief 设为零时隐藏姓名并让正文使用该行。 */
  nameSize?: number
  choiceSize?: number
  choicesPerRow?: number
  background?: string
  border?: string
  speakerColor?: string
  selectedColor?: string
  draw?: (c: Ink, panel: DialoguePanel) => void
}

/** @brief 主题可按角色、剧情节点、语言或场景切换排版。脱离游戏排版时第二个参数可为空。 */
export type DialogueTheme = DialogueStyle | ((line: Dialogue, game?: Game) => DialogueStyle | undefined)

/** @brief 按钮及翻页控件共享的可点击区域。index 是选择目标。 */
export interface ChoiceArea extends Rect {
  index: number
  action: 'choice' | 'previous' | 'next'
}

/** @brief 传给自定义绘制器的当前页快照。drawDefault 可在底图或覆盖物之间调用。 */
export interface DialoguePanel {
  line: Dialogue
  time: number
  layout: DialogueLayout
  letters: readonly Letter[]
  shown: number
  page: number
  pages: number
  complete: boolean
  drawDefault: () => void
}

/** @brief 已为头像、姓名、正文和翻页条分配独立空间的布局。 */
export interface DialogueLayout {
  bounds: Rect
  face?: Rect
  left: number
  right: number
  nameY: number
  nameSize: number
  body: Rect
  size: number
  rows: number
  lineHeight: number
  choiceSize: number
  buttons: ChoiceArea[]
}

/** @brief 累计与角色矩形重叠的面积。同分时保留顶部，避免在两侧来回闪动。 */
function dock(x: number, w: number, h: number, areas: DialogueStyle['avoid']) {
  const top = Math.min(21, Math.floor((432 - h) / 2))
  if (!Array.isArray(areas) || !areas.length) return 21
  const bottom = 432 - top - h
  const cost = (y: number) => {
    let occupied = 0
    for (const a of areas) {
      if (!a || ![a.x, a.y, a.w, a.h].every(Number.isFinite)) continue
      const width = Math.max(0, Math.min(x + w, a.x + a.w) - Math.max(x, a.x))
      const height = Math.max(0, Math.min(y + h, a.y + a.h) - Math.max(y, a.y))
      occupied += width * height
    }
    return occupied
  }
  return cost(bottom) < cost(top) ? bottom : top
}

/** @brief 为对话、肖像和选择行分配空间，触摸命中与实际画面共享结果。 */
export function layoutDialogue(
  line: Dialogue,
  hasFace: boolean,
  style: DialogueStyle = {},
): DialogueLayout {
  const box = style.bounds
  const w = limit(box?.w, 688, 256, 768),
    h = limit(box?.h, 178, 128, 432)
  const x = limit(box?.x, (768 - w) / 2, 0, 768 - w),
    y = limit(box?.y, dock(x, w, h, style.avoid), 0, 432 - h)
  const portrait = limit(style.portraitSize, 88, 0, Math.min(h - 32, Math.floor(w / 3)))
  const face =
    hasFace && portrait
      ? { x: x + 24, y: y + Math.floor((h - portrait) / 2), w: portrait, h: portrait }
      : undefined
  const left = face ? face.x + face.w + 24 : x + 32,
    right = x + w - 28
  const nameSize =
    !line.speaker || style.nameSize === 0
      ? 0
      : limit(style.nameSize, 20, 10, Math.min(40, Math.floor(h / 5)))
  const choiceSize = limit(style.choiceSize, 22, 10, Math.min(38, Math.floor(h / 5)))
  const nameY = y + 15 + Math.floor(nameSize / 2)
  const choiceY = y + h - 18 - Math.floor(choiceSize / 2)
  const top = nameSize ? nameY + Math.ceil(nameSize / 2) + 6 : y + 19
  const bottom = choiceY - Math.ceil(choiceSize / 2) - 6
  const size = limit(style.size, 24, 10, Math.min(64, bottom - top, Math.floor((right - left) / 3)))
  const lineHeight = limit(style.lineHeight, size + 6, size, bottom - top)
  const rows = Math.max(1, Math.floor((bottom - top - size) / lineHeight) + 1)
  const first = top + Math.floor((bottom - top - (rows - 1) * lineHeight) / 2)
  const body = { x: left + size + 1, y: first, w: right - left - size - 1, h: rows * lineHeight }
  const buttons: ChoiceArea[] = []
  const margin = face ? left : x + 4
  const count = limit(style.choicesPerRow, 3, 1, Math.max(1, Math.floor((x + w - 82 - margin) / 80)))
  const start = Math.floor(line.selected / count) * count,
    n = Math.min(count, line.choices.length - start)
  const paging = line.choices.length > count
  const begin = face ? (paging ? left + 34 : left) : x + 42,
    end = x + w - 44
  const add = (index: number, action: ChoiceArea['action'], a: number, b: number) => {
    buttons.push({
      index,
      action,
      x: a,
      y: choiceY - Math.floor(choiceSize / 2) - 8,
      w: b - a,
      h: choiceSize + 16,
    })
  }
  if (start > 0) add(start - count, 'previous', margin, begin)
  for (let i = 0; i < n; i++)
    add(
      start + i,
      'choice',
      Math.round(begin + (i * (end - begin)) / n),
      Math.round(begin + ((i + 1) * (end - begin)) / n),
    )
  if (start + count < line.choices.length) add(start + count, 'next', end, x + w - 4)
  return {
    bounds: { x, y, w, h },
    face,
    left,
    right,
    nameY,
    nameSize,
    body,
    size,
    rows,
    lineHeight,
    choiceSize,
    buttons,
  }
}
