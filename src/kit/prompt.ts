/** @file 地图交互提示。按显示字形测量，避开队伍和邻近 NPC，可独立替换排版或绘制。 */
import type { Game, Interaction, NPC, Point, Rect } from '../engine/index.ts'
import type { Costume } from '../player/costume.ts'
import { focusArt } from './focus-art.ts'
import { castBody } from './areas.ts'
import { frame, type Ink } from '../player/paint.ts'
import { fontFace, fitLabel, limit } from '../player/typography.ts'

/** @brief 一次排版的输出。x 和 y 是外框左上角，字号与显示文本已经适配可用宽度。 */
export interface PromptLayout extends Rect {
  npc: NPC
  rules: Interaction
  text: string
  key: string
  font: string
  keyFont: string
  keyWidth: number
}

/** @brief 显示键、名称与字体可以在每次渲染时传入。传空 key 隐藏按键，传 draw 整体替换画面。 */
export interface PromptOptions {
  /** @brief 把人物脚底转换成屏幕锚点。返回空值可隐藏镜头外的提示。 */
  project?: (at: Point) => (Point & { scale?: number }) | undefined
  /** @brief 目标在屏幕上实际露出的区域。默认与图集包围盒合并，手写形状或投影物件也能留出空间。 */
  visible?: (npc: NPC) => Rect | undefined
  /** @brief frame 预留整个图集画格，clip 按动作的可见范围，visible 优先采用屏幕实际所见，缺失时回退到 clip。 */
  fit?: 'frame' | 'clip' | 'visible'
  /** @brief 提供当前造型请求。可用 npcCostume 追加开关、姿势与动作别名。 */
  costume?: (npc: NPC) => Costume
  key?: string
  name?: string
  size?: number
  font?: string
  maxWidth?: number
  /** @brief 额外的避让区，例如事件贴纸或地图边上的目标栏。 */
  avoid?: readonly Rect[]
  draw?: (c: Ink, layout: PromptLayout, game: Game) => void
}

function overlap(a: Rect, b: Rect) {
  const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  if (x <= 0) return 0
  const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return x * Math.max(0, y)
}

/** @brief 返回 768 × 432 地图上的可用位置。显式提示偏移优先，未指定时按重叠代价选位。 */
export function placePrompt(
  at: Point & { scale?: number },
  rules: Interaction,
  width: number,
  height: number,
  party: readonly Point[],
  occupied: readonly Rect[] = [],
  subject?: Rect,
): Rect {
  const w = limit(width, 92, 1, 752)
  const h = limit(height, 34, 1, 416)
  const box = (x: number, y: number): Rect => ({
    x: limit(x - w / 2, 8, 8, 760 - w),
    y: limit(y - h / 2, 8, 8, 424 - h),
    w,
    h,
  })
  if (rules.promptX !== undefined || rules.promptY !== undefined)
    return box(at.x + (rules.promptX ?? 0), at.y + (rules.promptY ?? -103))
  const base = castBody(at)
  const priority = [base, ...party.map(castBody)]
  let left = base.x,
    right = base.x + base.w,
    head = base.y,
    feet = base.y + base.h
  if (
    subject &&
    [subject.x, subject.y, subject.w, subject.h].every(Number.isFinite) &&
    subject.w > 0 &&
    subject.h > 0
  ) {
    priority.push(subject)
    left = Math.min(left, subject.x)
    right = Math.max(right, subject.x + subject.w)
    head = Math.min(head, subject.y)
    feet = Math.max(feet, subject.y + subject.h)
  }
  const gap = 6 * (at.scale ?? 1)
  const top = head - gap - h / 2
  const under = feet + gap + h / 2
  const west = left - gap - w / 2,
    east = right + gap + w / 2
  let best = box(at.x, top),
    cost = Infinity
  for (const [cx, cy] of [
    [at.x, top],
    [at.x - w / 3, top],
    [at.x + w / 3, top],
    [at.x, under],
    [west, at.y - 25],
    [east, at.y - 25],
    [west, (head + feet) / 2],
    [east, (head + feet) / 2],
    [at.x - w / 3, under],
    [at.x + w / 3, under],
    [at.x, top - 52],
    [at.x, under + 52],
    [at.x, 25],
    [at.x, 407],
  ]) {
    const r = box(cx, cy)
    let penalty = 0
    for (const obstacle of priority) penalty += overlap(r, obstacle) * 64
    for (const obstacle of occupied) penalty += overlap(r, obstacle)
    if (penalty < cost) {
      best = r
      cost = penalty
      if (!cost) break
    }
  }
  return best
}

/** @brief 返回当前焦点的排版，不提交交互或推进时间。没有焦点、对话中及商店内返回 undefined。 */
export function layoutPrompt(c: Ink, g: Game, options: PromptOptions = {}): PromptLayout | undefined {
  if (g.world.dialogue || g.shop) return
  const target = g.world.focus
  if (!target) return
  const { npc, rules } = target
  const location = options.project ?? ((p: Point) => p)
  const foot = location(npc)
  if (!foot) return
  const cap = limit(options.maxWidth, 224, 88, 720)
  const size = limit(options.size, 18, 12, 36)
  const h = Math.max(32, size + 14)
  const key = fitLabel(
    c,
    options.key ?? 'Z',
    Math.min(84, cap / 3),
    Math.min(19, size),
    12,
    options.font,
  )
  const keyWidth = key.value ? Math.max(h - 10, Math.ceil(key.width) + 10) : 0
  const padding = keyWidth ? keyWidth + 23 : 20
  const name = options.name ?? g.i18n.resolve(npc.name)
  const line = fitLabel(
    c,
    name.replace(/[\r\n]+/g, ' '),
    cap - padding,
    size,
    Math.max(12, size - 4),
    options.font,
  )
  const w = padding + Math.ceil(line.width)
  const nearby = g.world.npcs
    .filter((n) => n.id !== npc.id && !n.zone)
    .flatMap((n) => {
      const p = location(n)
      return p ? [castBody(p)] : []
    })
  if (options.avoid) nearby.push(...options.avoid)
  const group = [g.world.hero, ...g.world.followers].flatMap((actor) => {
    const p = location(actor)
    return p ? [p] : []
  })
  const area =
    rules.promptX === undefined && rules.promptY === undefined
      ? focusArt(g, npc, foot, options.visible?.(npc), options.fit, options.costume)
      : undefined
  const box = placePrompt(foot, rules, w, h, group, nearby, area)
  return {
    ...box,
    npc,
    rules,
    keyWidth,
    key: key.value,
    text: line.value,
    font: fontFace(line.size, options.font),
    keyFont: fontFace(key.size, options.font),
  }
}

function paint(c: Ink, { x, y, w, h, text, key, keyWidth, font, keyFont }: PromptLayout) {
  frame(c, x, y, w, h, '#fff', '#05040c', 2)
  c.textBaseline = 'middle'
  if (keyWidth) {
    c.fillStyle = '#ffdc5a'
    c.fillRect(x + 6, y + 5, keyWidth, h - 10)
    c.font = keyFont
    c.textAlign = 'center'
    c.fillStyle = '#120c22'
    c.fillText(key, Math.round(x + 6 + keyWidth / 2), Math.round(y + h / 2))
  }
  c.fillStyle = '#fff'
  c.font = font
  c.textAlign = 'left'
  c.fillText(text, x + (keyWidth ? keyWidth + 13 : 10), Math.round(y + h / 2))
}

/** @brief 显示本地化交互提示。自定义绘制也在独立的画布状态内执行。 */
export function drawPrompt(c: Ink, g: Game, options: PromptOptions = {}) {
  const layout = layoutPrompt(c, g, options)
  if (!layout) return
  c.save()
  try {
    ;(options.draw ?? paint)(c, layout, g)
    return layout
  } finally {
    c.restore()
  }
}
