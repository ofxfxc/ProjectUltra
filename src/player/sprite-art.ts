/** @file 已验证的离线角色图集。只按时间采样，暂停、回放和多次重绘都不会改变剧情游标。 */
import { pixelKey, readSpriteAsset, spritePixels, type SpriteAsset } from '../author/art.ts'
import { Animator, type Rect, type SpriteFrame } from '../engine/index.ts'
import { drawSprite, type SpriteOptions } from './sheet.ts'
import type { Ink } from './paint.ts'

/** @brief 依次尝试一组姿势。seconds 是动作局部秒数，progress 可用于将一个完整周期对齐到出招阶段。 */
export interface SpriteRequest {
  name: string
  seconds?: number
  progress?: number
  mirror?: boolean
  /** @brief 当前连续位移中的步行里程。与 runPixels 配对用于运动采样。 */
  walkPixels?: number
  /** @brief 当前连续位移中的跑步里程。 */
  runPixels?: number
}

/** @brief 每个对象的绘制参数。同一图集可以有不同的名称映射、翻转、速度与缩放。 */
export interface AssetStyle extends SpriteOptions {
  aliases?: Readonly<Record<string, string>>
  rate?: number
  /** @brief 对带里程的请求，指定走完一次循环所需的逻辑像素数。优先于时间倍率。 */
  walkCycle?: number
  /** @brief 奔跑周期距离，为 0 时继承步行值。 */
  runCycle?: number
  /** @brief scale 未指定时，按未裁切帧在此区域内等比缩放。放大时取整数像素倍数。 */
  fit?: { w: number; h: number }
}

/** @brief 已选中的动作、单帧和实际绘制参数。可供调试、点击检测和自定义层复用。 */
export interface SpriteSample {
  name: string
  frame: SpriteFrame
  seconds: number
  /** @brief 按里程取样时保留完整圈数，供逻辑步查询跨过的标记。 */
  turns?: number
  options: SpriteOptions
}

type Compiled = {
  defaultClip: string
  animator: Animator<SpriteFrame>
  lengths: Map<string, number>
  width: number
  height: number
}
const records = new WeakMap<SpriteAsset, Compiled>()

function compiled(sheet: SpriteAsset) {
  const cached = records.get(sheet)
  if (cached) return cached
  const { clips } = sheet
  const lengths = new Map<string, number>()
  let width = 1,
    height = 1
  for (const [name, clip] of Object.entries(clips)) {
    let length = 0
    for (const [i, f] of clip.frames.entries()) {
      const size = f.value.trim ?? f.value
      width = Math.max(width, size.w)
      height = Math.max(height, size.h)
      length += f.duration
      if (clip.pingPong && i > 0 && i < clip.frames.length - 1) length += f.duration
    }
    lengths.set(name, length)
  }
  const defaultClip = lengths.has('idle')
    ? 'idle'
    : lengths.has('default')
      ? 'default'
      : Object.keys(clips)[0]
  const record: Compiled = {
    animator: new Animator(clips, defaultClip),
    defaultClip,
    width,
    height,
    lengths,
  }
  records.set(sheet, record)
  return record
}

const surfaces = new WeakMap<object, HTMLCanvasElement>()
/** @brief 查询连续两次里程取样之间跨过的帧标记。只在逻辑步调用，绘制或暂停时不派发。 */
export function spriteCues(
  asset: SpriteAsset,
  pick: Pick<SpriteSample, 'name' | 'turns'>,
  from?: number,
) {
  if (pick.turns === undefined) return []
  return compiled(readSpriteAsset(asset)).animator.cycleCues(pick.name, from, pick.turns)
}

/** @internal 编辑器与游戏内部只读使用，禁止将缓存画布暴露给绘图脚本。 */
export function spriteSurface(asset: SpriteAsset) {
  const id = pixelKey(asset)
  const ready = surfaces.get(id)
  if (ready) return ready
  const raster = spritePixels(asset)
  const image = document.createElement('canvas')
  image.width = raster.width
  image.height = raster.height
  const ctx = image.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('sprite.canvas')
  const pixels = ctx.createImageData(raster.width, raster.height)
  pixels.data.set(raster.data)
  ctx.putImageData(pixels, 0, 0)
  surfaces.set(id, image)
  return image
}

/** @brief 在加载场景内预热共享纹理。不会改变动作或逻辑时钟。 */
export function prepareSprite(asset: SpriteAsset): void {
  const sheet = readSpriteAsset(asset)
  compiled(sheet)
  spriteSurface(sheet)
}

function fit(style: AssetStyle, width: number, height: number) {
  if (style.scale !== undefined) return style.scale
  if (!style.fit) return 1
  const scale = Math.min(style.fit.w / width, style.fit.h / height)
  return scale > 1 ? Math.floor(scale) : scale
}

/**
 * @brief 以未裁切帧的最大画幅计算整套动作的稳定矩形，坐标相对于绘图锚点。
 * @details 与 drawAsset 共用缩放和整像素规则。透明留白也参与计算，帧切换不会使头顶标记抖动。
 */
export function spriteBounds(asset: SpriteAsset, style: AssetStyle = {}) {
  const { width, height } = compiled(readSpriteAsset(asset))
  const scale = fit(style, width, height)
  const { x, y } = style.anchor ?? { x: 0.5, y: 1 }
  if (![x, y, scale].every(Number.isFinite) || scale <= 0) throw RangeError('sprite.style')
  const w = Math.round(width * scale),
    h = Math.round(height * scale)
  const left = Math.round(-width * scale * x) || 0,
    top = Math.round(-height * scale * y) || 0
  return { x: style.flipX ? -left - w : left, y: style.flipY ? -top - h : top, w, h }
}

/**
 * @brief 选择第一个可用的动作。若都缺失，按 idle、default、首个标签的顺序回退。
 * @details 每个请求可有不同的时钟。缺少受击图时，回退到待机图也能继续原本的呼吸节奏。
 */
export function sampleSprite(
  asset: SpriteAsset,
  poses: readonly SpriteRequest[],
  time: number,
  style: AssetStyle = {},
): SpriteSample {
  const sheet = readSpriteAsset(asset)
  const record = compiled(sheet)
  let name = record.defaultClip,
    at = time * (style.rate ?? 1),
    mirror = false
  let turns: number | undefined
  const { aliases, rate = 1, walkCycle = 0, runCycle = 0 } = style
  if (!Number.isFinite(walkCycle) || walkCycle < 0 || !Number.isFinite(runCycle) || runCycle < 0)
    throw RangeError('sprite.cycle')
  for (const req of poses) {
    const key = aliases && Object.hasOwn(aliases, req.name) ? aliases[req.name] : req.name
    const length = record.lengths.get(key)
    if (length === undefined) continue
    name = key
    mirror = req.mirror ?? false
    if (req.progress !== undefined) {
      // 在阶段末端停在本周期末帧，避免一帧闪回起手或跳过命中。
      at = Math.min(length - 1e-8, Math.max(0, req.progress) * length)
    } else if (walkCycle > 0 && req.walkPixels !== undefined && req.runPixels !== undefined) {
      // 两段里程分别按各自的步幅累加，切换跑步片段时保留同一只支撑脚。
      turns = req.walkPixels / walkCycle + req.runPixels / (runCycle || walkCycle)
      if (!Number.isFinite(turns) || req.walkPixels < 0 || req.runPixels < 0)
        throw RangeError('sprite.distance')
      at = ((turns + 1e-10) % 1) * length
    } else at = (req.seconds ?? time) * rate
    break
  }
  const scale = fit(style, record.width, record.height)
  if (!Number.isFinite(scale) || scale <= 0 || !Number.isFinite(rate) || rate <= 0)
    throw new RangeError('sprite.style')
  return {
    name,
    seconds: at,
    ...(turns === undefined ? {} : { turns }),
    frame: record.animator.sample(name, at),
    options: { anchor: style.anchor, flipX: mirror !== !!style.flipX, flipY: style.flipY, scale },
  }
}

/** @brief 直接按动作名和秒数采样一帧。适合已经选择好动作、需要大量重复绘制的弹体或粒子。 */
export function sampleSpriteFrame(asset: SpriteAsset, name: string, time: number) {
  return compiled(readSpriteAsset(asset)).animator.sample(name, time)
}

/**
 * @brief 将图集内的源矩形按两轴独立缩放到目标矩形，保持像素采样和调用方的画布状态。
 * @details 源区使用图集像素。目标区使用当前画布坐标，允许预先变换原点和角度。零面积不绘制。
 */
export function drawAssetRegion(
  c: Ink,
  asset: SpriteAsset,
  source: Readonly<Rect>,
  dest: Readonly<Rect>,
) {
  const sheet = readSpriteAsset(asset)
  const { x, y, w, h } = source
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    x < 0 ||
    y < 0 ||
    w < 0 ||
    h < 0 ||
    x + w > sheet.width ||
    y + h > sheet.height
  )
    throw RangeError('sprite.source')
  if (
    !Number.isFinite(dest.x) ||
    !Number.isFinite(dest.y) ||
    !Number.isFinite(dest.w) ||
    !Number.isFinite(dest.h) ||
    dest.w < 0 ||
    dest.h < 0
  )
    throw RangeError('sprite.destination')
  if (!w || !h || !dest.w || !dest.h) return
  const smooth = c.imageSmoothingEnabled
  try {
    if (smooth) c.imageSmoothingEnabled = false
    c.drawImage(spriteSurface(sheet), x, y, w, h, dest.x, dest.y, dest.w, dest.h)
  } finally {
    if (smooth) c.imageSmoothingEnabled = true
  }
}

/** @brief 在给定脚底或锚点绘制一帧。多个角色共享纹理和动画数据，姿势与时间互不影响。 */
export function drawAsset(
  c: Ink,
  asset: SpriteAsset,
  x: number,
  y: number,
  poses: readonly SpriteRequest[],
  time: number,
  style?: AssetStyle,
): SpriteSample {
  const sheet = readSpriteAsset(asset)
  const pick = sampleSprite(sheet, poses, time, style)
  drawSprite(c, spriteSurface(sheet), pick.frame, x, y, pick.options)
  return pick
}

/** @internal 已有逻辑帧游标的剧本轨直接寻址，不按浮点时钟逆推到某一帧。 */
export function drawTrackedFrame(
  c: Ink,
  asset: SpriteAsset,
  name: string,
  frame: number,
  style: AssetStyle,
) {
  const record = compiled(asset)
  const scale = fit(style, record.width, record.height)
  drawSprite(c, spriteSurface(asset), asset.clips[name].frames[frame].value, 0, 0, { ...style, scale })
}
