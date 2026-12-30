/** @file 离线图集。JSON 只存 QOI 像素、动作与署名，不接受图片 URL、回调或外部路径。 */
import {
  Animator,
  type Clip,
  type KeyPose,
  type SpriteClips,
  type SpriteFrame,
} from '../engine/index.ts'
import { decodeQoi, encodeQoi, type Raster } from './qoi.ts'

/** @brief 一份图像、若干可复用动作。由 createSpriteAsset 或 readSpriteAsset 校验并深冻结。 */
export interface SpriteAsset {
  readonly format: 'ultra.sprite/1'
  readonly width: number
  readonly height: number
  /** @brief QOI 文件的标准 Base64 文本，无数据 URL 前缀。 */
  readonly pixels: string
  readonly clips: SpriteClips
  /** @brief 留在导出文件里的作者和许可证信息。 */
  readonly credit?: string
}

/** @brief 按单个可交换图集计算的上限。frames 包括所有标签引用的帧，encoded 单位是字符。 */
export const spriteLimits = Object.freeze({
  side: 4096,
  pixels: 1024 * 1024,
  encoded: 1536 * 1024,
  tags: 64,
  frames: 2048,
  credit: 1024,
})
const verified = new WeakMap<SpriteAsset, object>()

/** @internal 沿同一图像编辑的所有不可变版本共享缓存键。键不持有旧动画或位图。 */
export function pixelKey(asset: SpriteAsset) {
  return verified.get(readSpriteAsset(asset))!
}

function valid(check: unknown, field: string): asserts check {
  if (!check) throw new RangeError('sprite.' + field)
}
function dict(v: unknown, field: string): Record<string, unknown> {
  valid(v !== null && typeof v === 'object' && !Array.isArray(v), field)
  return v as Record<string, unknown>
}
function integer(v: unknown, max: number, name: string, min = 0) {
  valid(typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max, name)
  return v
}
function label(v: unknown, field: string) {
  valid(
    typeof v === 'string' &&
      v.length > 0 &&
      v.length <= 80 &&
      v.trim() === v &&
      !/[\x00-\x1f\x7f]/.test(v),
    field,
  )
  return v
}
function base64(bytes: Uint8Array) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(s)
}
function open(encoded: unknown) {
  valid(typeof encoded === 'string' && encoded.length <= spriteLimits.encoded, 'pixels')
  let text: string
  try {
    text = atob(encoded)
  } catch {
    throw new RangeError('sprite.base64')
  }
  valid(btoa(text) === encoded, 'base64')
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i)
  const raster = decodeQoi(bytes, spriteLimits.pixels)
  valid(raster.colorspace === 0, 'colorspace')
  return raster
}
function size(width: unknown, height: unknown) {
  const w = integer(width, spriteLimits.side, 'width', 1)
  const h = integer(height, spriteLimits.side, 'height', 1)
  valid(w * h <= spriteLimits.pixels, 'area')
  return { width: w, height: h }
}

function pose(input: unknown, path: string, width: number, height: number): KeyPose<SpriteFrame> {
  const a = dict(input, path),
    v = dict(a.value, path + '.value')
  const x = integer(v.x, width, path + '.x'),
    y = integer(v.y, height, path + '.y')
  const w = integer(v.w, width - x, path + '.w'),
    h = integer(v.h, height - y, path + '.h')
  const value: SpriteFrame = { x, y, w, h }
  if (v.trim !== undefined) {
    const t = dict(v.trim, path + '.trim')
    const wide = integer(t.w, spriteLimits.side, path + '.trim.w', 1)
    const high = integer(t.h, spriteLimits.side, path + '.trim.h', 1)
    value.trim = Object.freeze({
      x: integer(t.x, wide - w, path + '.trim.x'),
      y: integer(t.y, high - h, path + '.trim.y'),
      w: wide,
      h: high,
    })
  }
  const { duration, ease, cue } = a
  valid(typeof duration === 'number' && duration >= 0.0001 && duration <= 3600, path + '.duration')
  const key: KeyPose<SpriteFrame> = { value: Object.freeze(value), duration }
  if (cue !== undefined) key.cue = label(cue, path + '.cue')
  if (ease !== undefined) {
    valid(
      ease === 'hold' || ease === 'linear' || ease === 'smooth' || ease === 'in' || ease === 'out',
      path + '.ease',
    )
    key.ease = ease
  }
  return Object.freeze(key)
}

function animation(input: unknown, width: number, height: number) {
  const clips = dict(input, 'clips')
  const entries = Object.keys(clips)
  valid(entries.length && entries.length <= spriteLimits.tags, 'tags')
  const out: Record<string, Clip<SpriteFrame>> = Object.create(null)
  let count = 0
  for (const name of entries) {
    label(name, 'name')
    const path = 'clips.' + name
    const { frames, repeat, pingPong, next } = dict(clips[name], path)
    valid(
      Array.isArray(frames) && frames.length && (count += frames.length) <= spriteLimits.frames,
      path + '.frames',
    )
    const clip: Clip<SpriteFrame> = {
      frames: Object.freeze(Array.from(frames, (f, i) => pose(f, path + '.' + i, width, height))),
    }
    if (repeat !== undefined)
      clip.repeat =
        repeat === 'loop' ? 'loop' : integer(repeat, Number.MAX_SAFE_INTEGER, path + '.repeat', 1)
    if (pingPong !== undefined) {
      valid(typeof pingPong === 'boolean', path + '.pingPong')
      clip.pingPong = pingPong
    }
    if (next !== undefined) clip.next = label(next, path + '.next')
    out[name] = Object.freeze(clip)
  }
  // 由播放端再次检查片段衔接和时长精度，防止工具与播放器的规则分叉。
  new Animator(out, entries[0])
  return Object.freeze(out)
}

function assemble(v: Record<string, unknown>, pixels: string, identity: object = {}) {
  const { width, height } = size(v.width, v.height)
  valid(pixels.length <= spriteLimits.encoded, 'pixels')
  const credit = v.credit
  valid(
    credit === undefined || (typeof credit === 'string' && credit.length <= spriteLimits.credit),
    'credit',
  )
  const clips = animation(v.clips, width, height)
  const asset: SpriteAsset = Object.freeze({
    format: 'ultra.sprite/1',
    width,
    height,
    pixels,
    clips,
    ...(credit !== undefined ? { credit } : {}),
  })
  verified.set(asset, identity)
  return asset
}

/** @brief 从一张 sRGB 位图和任意来源的 SpriteClips 构建可保存的图集。整个过程同步，不依赖画布。 */
export function createSpriteAsset(raster: Raster, clips: SpriteClips, credit?: string): SpriteAsset {
  const dimensions = size(raster.width, raster.height)
  valid(!raster.colorspace, 'colorspace')
  return assemble({ ...dimensions, clips, credit }, base64(encodeQoi(raster)))
}

/** @brief 清洗未知数据并校验图像、裁切区域、标签与时间。已校验的不可变实例可在编辑历史之间安全共享。 */
export function readSpriteAsset(input: unknown): SpriteAsset {
  if (verified.has(input as SpriteAsset)) return input as SpriteAsset
  const v = dict(input, 'root')
  valid(v.format === 'ultra.sprite/1', 'format')
  const { width, height } = size(v.width, v.height)
  const raster = open(v.pixels)
  valid(width === raster.width && height === raster.height, 'dimensions')
  return assemble(v, v.pixels as string)
}

/** @brief 解出新缓冲区。改动返回的像素不会影响原图、其他人物或撤销历史。 */
export function spritePixels(asset: SpriteAsset): Raster {
  return open(readSpriteAsset(asset).pixels)
}

/** @brief 编辑动画或署名时沿用已经校验的原始像素，跳过重复的解码。传入 undefined 的 credit 可清空署名。 */
export function reviseSprite(
  asset: SpriteAsset,
  changes: Partial<Pick<SpriteAsset, 'clips' | 'credit'>>,
): SpriteAsset {
  const base = readSpriteAsset(asset)
  return assemble(
    {
      width: base.width,
      height: base.height,
      clips: changes.clips ?? base.clips,
      credit: Object.hasOwn(changes, 'credit') ? changes.credit : base.credit,
    },
    base.pixels,
    pixelKey(base),
  )
}
