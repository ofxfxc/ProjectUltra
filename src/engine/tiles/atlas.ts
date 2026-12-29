/** @file Tiled 图集和循环动画。动画帧使用图集局部编号，跳过 GID 的翻转位。 */
import type { TileSet, TiledOptions } from '../tiled.ts'
import { object, entries, integer, string, type Json } from './format.ts'

/** @brief 图集动画编译成累计毫秒时间，endMs 为帧终点，不含该时刻。 */
export interface TileAnimation {
  durationMs: number
  frames: readonly { id: number; endMs: number }[]
}

function timeline(set: Json, count?: number) {
  const result: Record<number, TileAnimation> = Object.create(null)
  function local(value: unknown) {
    const id = integer(value, 'tileid', 0)
    if (count !== undefined && id >= count) throw new RangeError('动画帧超出图集 ' + id)
    return id
  }
  let any = false
  for (const tile of entries(set.tiles ?? [])) {
    if (tile.animation === undefined) continue
    const id = local(tile.id)
    if (result[id]) throw new RangeError('重复的图块动画 ' + id)
    let durationMs = 0
    const frames = entries(tile.animation).map((frame) => {
      durationMs = integer(durationMs + integer(frame.duration, 'duration'), '动画时长')
      return { id: local(frame.tileid), endMs: durationMs }
    })
    if (!frames.length) throw new RangeError('空的图块动画 ' + id)
    result[id] = { durationMs, frames }
    any = true
  }
  return any ? result : undefined
}

/**
 * @brief 在给定游戏时间采样图块动画。普通图块直接返回原编号。
 * @param set 图集，来自 importTiled。
 * @param local 图块局部编号，已减去 firstgid。
 * @param seconds 当前逻辑时间，单位为秒，支持暂停、重放和跳帧。
 * @return 同一图集中的局部编号，不递归播放引用的另一段动画。
 */
export function tileFrame(set: TileSet, local: number, seconds: number) {
  const anim = set.animations?.[local]
  if (!anim) return local
  const tick = seconds * 1000
  if (!Number.isFinite(tick) || tick < 0) throw new RangeError('无效动画时间')
  const t = Math.floor(tick + 1e-7) % anim.durationMs
  let lo = 0,
    hi = anim.frames.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (anim.frames[mid].endMs > t) hi = mid
    else lo = mid + 1
  }
  return anim.frames[lo].id
}

export function tileset(raw: Json, options: TiledOptions, w: number, h: number): TileSet {
  const firstgid = integer(raw.firstgid, 'firstgid')
  const source = string(raw.source)
  if (source && !Object.hasOwn(options.tilesets ?? {}, source)) throw Error('缺少外部图集 ' + source)
  const set = source ? object(options.tilesets?.[source]) : raw
  if ((set.tilewidth ?? w) !== w || (set.tileheight ?? h) !== h)
    throw RangeError('图集与地图的格子尺寸必须一致')
  const count = set.tilecount === undefined ? undefined : integer(set.tilecount, 'tilecount')
  return {
    firstgid,
    columns: integer(set.columns, 'columns'),
    count,
    animations: timeline(set, count),
    margin: integer(set.margin ?? 0, 'margin', 0),
    spacing: integer(set.spacing ?? 0, 'spacing', 0),
    image: string(set.image),
  }
}
