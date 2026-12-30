/** @file 战斗子菜单。名称、协作头像和价格独立排版，命中区始终由引擎的 MenuButton 决定。 */
import type { MenuButton, Rect } from '../../engine/index.ts'
import type { Skin } from '../battle.ts'
import { layers, type BattleView } from '../layers.ts'
import { styles } from '../styles.ts'
import { fitLabel, label, limit, type Typeface } from '../typography.ts'

/** @brief 行动、法术、背包和自定义分支的共同外观。所有尺寸均为逻辑像素。 */
export interface ListStyle extends Typeface {
  helpers?: 'faces' | 'marks' | 'hidden'
  prices?: 'line' | 'hint' | 'both' | 'hidden'
  priceSize?: number
  hintSize?: number
  hintSeconds?: number
  color?: string
  selected?: string
  muted?: string
  price?: string
  divider?: string
  warning?: string
  /** @brief 允许脚本自行控制说明分页，从 0 起。 */
  hintPage?: number
}

/** @brief 每项在本帧的战斗上下文。owner 是行动所属对手的稳定 ID，法术、物品和普通分支不带此值。 */
export interface ListRow extends BattleView {
  button: MenuButton
  selected: boolean
  owner?: string
}
/** @brief 合并样式后的子菜单条目。 */
export interface ListView extends ListRow {
  style: ListStyle
  skin: Skin
  price?: { label: string; size: number; width: number }
}
/** @brief 协作头像单独裁切，index 为队员实际下标。 */
export interface HelperView extends ListView {
  index: number
  rect: Rect
  unavailable: boolean
}

/** @brief 复用队伍状态栏原画，先裁切再按像素比例缩放，队员不可用时在角落标记。 */
export function paintHelper(view: Readonly<HelperView>) {
  const { c, rect, index, battle, time, skin, unavailable } = view
  const x = rect.x + Math.floor(rect.w / 2),
    y = rect.y + Math.floor(rect.h / 2)
  c.save()
  c.translate(x, y)
  c.scale(0.5, 0.5)
  const pose = battle.combat.party[index].hp ? 'idle' : 'ko'
  layers.sprite.draw(battle.events, { c, battle, time, place: 'card', index, x: 0, y: 43, pose }, () =>
    skin.drawParty(c, index, 0, 43, time, pose),
  )
  c.restore()
  if (unavailable) {
    c.fillStyle = view.style.warning ?? '#ff756f'
    for (let i = -4; i <= 4; i++) {
      c.fillRect(x + 6 + i, y + 6 + i, 2, 2)
      c.fillRect(x + 6 + i, y + 6 - i, 2, 2)
    }
  }
}

function assistants(v: ListView, left: number, cy: number, space: number, tint: string) {
  const { c, battle, button, style } = v
  const { helpers, obstacle } = button.opt
  if (!helpers?.length || style.helpers === 'hidden' || space < 22) return 0
  const show = style.helpers === 'marks' || button.h < 23 ? 0 : Math.min(3, Math.floor(space / 26))
  let used = 0
  const count = Math.min(helpers.length, show)
  for (const index of helpers.slice(0, count)) {
    if (!battle.combat.party[index]) continue
    const r = { x: left + used, y: cy - 11, w: 24, h: 22 }
    const unavailable = !!(obstacle && 'helper' in obstacle && obstacle.helper === index)
    const view = { ...v, index, rect: r, unavailable }
    c.save()
    c.beginPath()
    c.rect(r.x, r.y, r.w, r.h)
    c.clip()
    layers.helper.draw(battle.events, view, () => paintHelper(view))
    c.restore()
    used += 26
  }
  if (count < helpers.length && space - used >= 20) {
    const rest = helpers.length - count
    const mark = rest === 1 && !count ? '+' : '+' + rest
    used += Math.ceil(label(c, mark, left + used, cy, space - used - 3, 16, tint, style.font).width) + 4
  }
  return used
}

/** @brief 统一计算价格、头像与名称占地。价格过长时先让给名称，说明区仍能查看。 */
export function paintEntry(view: Readonly<ListView>) {
  const { c, button, style, battle, selected, time } = view
  const { opt, x, y, w, h } = button
  const cy = y + Math.floor(h / 2)
  const short = !!opt.cost && opt.cost > battle.combat.availableTP
  const tint =
    opt.disabled || short
      ? (style.muted ?? '#b897b9')
      : opt.highlight && Math.cos(time * 6.28) > 0.12
        ? '#ffe650'
        : selected
          ? (style.selected ?? '#fff9f0')
          : (style.color ?? '#fff9f0')
  const right = x + w - 8
  let left = x + 34
  let available = right - left
  if (view.price) {
    const price = view.price
    label(
      c,
      price.label,
      right,
      cy,
      price.width,
      price.size,
      short ? (style.warning ?? '#ff786a') : (style.price ?? '#ffb55f'),
      style.font,
      'right',
    )
    available -= price.width + 10
  }
  const portraits = assistants(view, left, cy, Math.floor(available * 0.43), tint)
  left += portraits
  available -= portraits
  return (
    label(c, opt.text, left, cy, available, limit(style.size, 24, 10, h - 4), tint, style.font).value !==
    opt.text
  )
}

/** @internal 按原始条目和敌人解析风格，供绘制与右侧说明共用。 */
export function listEntry(v: BattleView, button: MenuButton, skin: Skin) {
  const row = { ...v, button, selected: button.index === v.battle.cursor, owner: button.opt.owner }
  const style = styles.list.resolve(v.battle.events, { ...skin.list }, row)
  const view: ListView = { ...row, skin, style }
  const { opt, h, w } = button
  const available = w - 42
  if (opt.cost && style.prices !== 'hint' && style.prices !== 'hidden' && available >= 110) {
    const amount = opt.cost + ' TP'
    const size = limit(style.priceSize, 16, 10, h - 3)
    const width = Math.min(74, Math.floor(available * 0.33))
    const fit = fitLabel(v.c, amount, width, size, 12, style.font)
    if (fit.value === amount) view.price = { label: amount, size: fit.size, width: Math.ceil(fit.width) }
  }
  return view
}

export function drawEntry(view: ListView) {
  const {
    c,
    button: { x, y, w, h },
  } = view
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  try {
    let clipped = false
    layers.entry.draw(view.battle.events, view, () => {
      clipped = paintEntry(view)
    })
    return clipped
  } finally {
    c.restore()
  }
}
