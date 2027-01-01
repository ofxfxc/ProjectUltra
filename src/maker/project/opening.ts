/** @file 开场外观、标题副行和进度槽。旧草稿没有这个字段，仍使用直接开局。 */
import type { ArtBook } from '../../author/index.ts'
import { titleSides, drawAssetRegion, sampleSpriteFrame, type TitleOptions } from '../../player/index.ts'
import type { Draft } from './draft.ts'
import { integer, object, pick, valid, translated, type Translation } from './schema.ts'

export const coverSizes = ['cover', 'contain'] as const
export const openingLimits = { slots: [1, 12] as const, caption: 56 }
/** @brief 主标题沿用作品名。素材用稳定图集 ID 和片段 ID，允许静帧和完整动画。 */
export interface Opening {
  slots: number
  side: (typeof titleSides)[number]
  accent: string
  subtitle?: Translation
  still?: boolean
  /** @brief 暂停时只在私有草稿保留，发行会重新计算引用。 */
  paused?: true
  art?: { source: string; clip: string; fit: (typeof coverSizes)[number] }
}
export const defaultOpening = (): Opening => ({ slots: 3, side: 'left', accent: '#ffdf78' })

/** @brief 开场页面通过键读取当前语种。未写的语言用分隔线，不显示别的语种。 */
export function readOpening(value: unknown, art?: ArtBook): Opening {
  const r = object(value, 'opening')
  valid(typeof r.accent === 'string' && /^#[a-f\d]{6}$/i.test(r.accent), 'opening.accent')
  const out: Opening = {
    slots: integer(r.slots, openingLimits.slots, 'opening.slots'),
    side: pick(titleSides, r.side, 'opening.side'),
    accent: r.accent,
  }
  if (r.paused !== undefined) {
    valid(typeof r.paused === 'boolean', 'opening.paused')
    if (r.paused) out.paused = true
  }
  if (r.subtitle !== undefined) {
    const line = translated(r.subtitle, openingLimits.caption, 'opening.subtitle')
    valid(
      Object.values(line).every(
        (v) =>
          !/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(
            v,
          ),
      ),
      'opening.subtitle',
    )
    out.subtitle = line
  }
  if (r.still !== undefined) {
    valid(typeof r.still === 'boolean', 'opening.still')
    out.still = r.still
  }
  if (r.art !== undefined) {
    const a = object(r.art, 'opening.art')
    const sheet = art?.sources.find((s) => s.id === a.source)
    valid(!!sheet, 'opening.art.source')
    valid(typeof a.clip === 'string' && Object.hasOwn(sheet.asset.clips, a.clip), 'opening.art.clip')
    out.art = { source: sheet.id, clip: a.clip, fit: pick(coverSizes, a.fit, 'opening.art.fit') }
  }
  return out
}

/** @brief 保持原画布锚点与裁剪留白。不按每帧非透明范围重新居中。 */
function cover(d: Draft, a: NonNullable<Opening['art']>): TitleOptions['art'] {
  const sheet = d.art?.sources.find((s) => s.id === a.source)
  if (!sheet) return
  const asset = sheet.asset
  return ({ c, time }) => {
    const frame = sampleSpriteFrame(asset, a.clip, time)
    const { x, y, w, h } = frame.trim ?? { x: 0, y: 0, w: frame.w, h: frame.h }
    const scale = (a.fit === 'cover' ? Math.max : Math.min)(768 / w, 432 / h)
    drawAssetRegion(c, asset, frame, {
      x: Math.round((768 - w * scale) / 2 + x * scale),
      y: Math.round((432 - h * scale) / 2 + y * scale),
      w: Math.round(frame.w * scale),
      h: Math.round(frame.h * scale),
    })
  }
}
/** @brief 下载的单页和独立工程共用同一份播放器设置。 */
export function openingFor(d: Draft): (TitleOptions & { slots: number }) | undefined {
  const o = d.opening
  if (o && !o.paused)
    return {
      slots: o.slots,
      style: { side: o.side, accent: o.accent },
      still: o.still,
      version: d.imprint?.version,
      subtitle: o.subtitle ? '@opening.caption' : undefined,
      art: o.art ? cover(d, o.art) : undefined,
    }
}
