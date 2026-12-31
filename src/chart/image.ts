/** @file 弹体造型的存档结构。图集和动作按名字引用，图片始终来自作品的像素库。 */
import type { Bullet } from '../engine/index.ts'
import type { ArtBook } from '../author/index.ts'
import {
  inputInteger as integer,
  inputObject as object,
  inputChoice as pick,
  assertInput as valid,
} from '../author/index.ts'
import type { Chart } from './model.ts'

export const orientations = ['upright', 'body', 'flight'] as const
export const pictureFits = ['frame', 'contain', 'stretch'] as const
export const blends = ['instead', 'over', 'beneath'] as const
export const spriteBounds = { scale: [10, 500], rate: [5, 500] } as const

/** @brief 相对判定框等比适配后再乘缩放。朝向只影响图像，不能用来改变实际撞击和擦弹范围。 */
export interface Picture {
  source: string
  clip: string
  /** @brief frame 保留画格，contain 按整段可见并集等比缩放，stretch 分别对齐两轴。 */
  fit?: (typeof pictureFits)[number]
  turn: (typeof orientations)[number]
  draw: (typeof blends)[number]
  scale: number
  rate: number
}
export function readPicture(raw: unknown, path: string): Picture {
  const v = object(raw, path)
  const { source, clip } = v
  valid(typeof source === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,47}$/.test(source), path + '.source')
  valid(
    typeof clip === 'string' &&
      clip.length > 0 &&
      clip.length <= 80 &&
      clip.trim() === clip &&
      !/[\x00-\x1f\x7f]/.test(clip),
    path + '.clip',
  )
  return {
    source,
    clip,
    ...(v.fit === undefined ? {} : { fit: pick(pictureFits, v.fit, path + '.fit') }),
    turn: pick(orientations, v.turn, path + '.turn'),
    draw: pick(blends, v.draw, path + '.draw'),
    scale: integer(v.scale, spriteBounds.scale, path + '.scale'),
    rate: integer(v.rate, spriteBounds.rate, path + '.rate'),
  }
}
export function* projectiles(waves: readonly { chart?: Chart }[]) {
  for (const [wave, w] of waves.entries()) {
    for (const row of w.chart?.cues ?? []) {
      if (row.kind === 'fire' && row.image) yield { wave, id: row.id, ...row.image }
    }
  }
}
export function hasPicture(book: ArtBook | undefined, pic: Picture) {
  const file = book?.sources.find((s) => s.id === pic.source)
  return !!file && Object.hasOwn(file.asset.clips, pic.clip)
}

/** @brief 一组实际发出的弹体共用一份已校验的样式。弱引用允许框外销毁后立即回收。 */
const pictures = new WeakMap<Bullet, Picture>()
export const pictureKind = 'pier/art'
export function markPicture(b: Bullet, style: Picture) {
  pictures.set(b, style)
}
/** @brief 查询实际弹体的造型。未绑定图集时返回 undefined。 */
export function pictureOf(b: Bullet): Readonly<Picture> | undefined {
  return pictures.get(b)
}
