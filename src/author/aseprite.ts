/** @file 读取 Aseprite 单张图集的 JSON，不发出网络请求。 */
import type { Clip, KeyPose } from '../engine/animation.ts'
import type { SpriteClips, SpriteFrame } from '../engine/sprite.ts'

type Dict = Record<string, unknown>
function object(value: unknown, where: string): Dict {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError(where + ' 应是对象')
  return value as Dict
}
function int(value: unknown, where: string, min = 0) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min)
    throw RangeError(where + ' 的数值无效')
  return value
}
function size(data: Dict, path: string, min = 1) {
  return { w: int(data.w, path + '.w', min), h: int(data.h, path + '.h', min) }
}
function xy(data: Dict, path: string) {
  return { x: int(data.x, path + '.x'), y: int(data.y, path + '.y') }
}
function within(r: SpriteFrame, bounds: { w: number; h: number }, path: string) {
  if (r.x + r.w > bounds.w || r.y + r.h > bounds.h) throw RangeError(path + ' 超出图像范围')
}

function pose(
  data: unknown,
  i: number,
  bounds?: { w: number; h: number },
  cue?: string,
): KeyPose<SpriteFrame> {
  const path = 'frames[' + i + ']'
  const info = object(data, path)
  if (info.rotated) throw RangeError(path + ' 使用旋转打包，请导出未旋转的帧')
  const raw = object(info.frame, path + '.frame')
  const value: SpriteFrame = { ...xy(raw, path), ...size(raw, path, 0) }
  if (bounds) within(value, bounds, path)
  if (info.trimmed || info.spriteSourceSize !== undefined) {
    const source = size(object(info.sourceSize, path + '.sourceSize'), path + '.sourceSize')
    const box = object(info.spriteSourceSize, path + '.spriteSourceSize')
    const offset = xy(box, path + '.spriteSourceSize')
    if ((box.w !== undefined && box.w !== value.w) || (box.h !== undefined && box.h !== value.h))
      throw RangeError(path + ' 裁切尺寸不一致')
    within({ ...value, ...offset }, source, path + '.spriteSourceSize')
    value.trim = { ...source, ...offset }
  }
  return { value, duration: int(info.duration, path + '.duration', 1) / 1000, ...(cue ? { cue } : {}) }
}

/**
 * @brief 解析 JSON Array 或 JSON Hash，保留帧顺序、裁切信息、时长、标签方向与重复次数。
 * @param data Aseprite 导出的未旋转单图集元数据。没有标签时生成 default 循环。
 * @param cues 按导出帧编号附加动画标记，例如在第 3 帧播放脚步。
 * @param limits 处理用户文件时可先限定原始帧数、标签数和所有标签引用的总帧数。在展开重叠范围前执行。
 * @return 可直接传给 Animator 的片段字典。没有读取 meta.image 指向的文件。
 */
export function importAseprite(
  data: unknown,
  cues: Readonly<Record<number, string>> = {},
  limits?: { frames: number; tags: number },
): SpriteClips {
  const frameLimit = limits ? int(limits.frames, 'limits.frames', 1) : Number.MAX_SAFE_INTEGER
  const tagLimit = limits ? int(limits.tags, 'limits.tags', 1) : Number.MAX_SAFE_INTEGER
  const root = object(data, 'sheet')
  const meta = object(root.meta ?? {}, 'meta')
  const bounds = meta.size === undefined ? undefined : size(object(meta.size, 'meta.size'), 'meta.size')
  const frames = Array.isArray(root.frames) ? root.frames : Object.values(object(root.frames, 'frames'))
  if (!frames.length) throw RangeError('图集中没有动画帧')
  if (frames.length > frameLimit) throw new RangeError('sprite.frames')
  const poses = frames.map((raw, i) => pose(raw, i, bounds, cues[i]))
  const tags = meta.frameTags ?? []
  if (!Array.isArray(tags)) throw TypeError('meta.frameTags 应是数组')
  if (tags.length > tagLimit) throw new RangeError('sprite.tags')
  let references = 0
  if (!tags.length) return { default: { frames: poses, repeat: 'loop' } }
  const clips: Record<string, Clip<SpriteFrame>> = Object.create(null)
  for (const [i, raw] of tags.entries()) {
    const path = 'meta.frameTags[' + i + ']'
    const tag = object(raw, path),
      name = tag.name
    if (typeof name !== 'string' || !name || Object.hasOwn(clips, name))
      throw RangeError(path + ' 标签名缺失或重复')
    const from = int(tag.from, path + '.from'),
      to = int(tag.to, path + '.to')
    if (from > to || to >= poses.length) throw RangeError(path + ' 标签范围超出图集')
    const direction = tag.direction ?? 'forward'
    if (
      typeof direction !== 'string' ||
      !['forward', 'reverse', 'pingpong', 'pingpong_reverse'].includes(direction)
    )
      throw RangeError(path + ' 不支持的播放方向')
    const n = tag.repeat ?? 0
    const count = int(typeof n === 'string' && /^\d+$/.test(n) ? Number(n) : n, path + '.repeat')
    if ((references += to - from + 1) > frameLimit) throw new RangeError('sprite.frames')
    const selected = poses.slice(from, to + 1)
    if (direction.endsWith('reverse')) selected.reverse()
    clips[name] = {
      frames: selected,
      repeat: count || 'loop',
      pingPong: direction.startsWith('pingpong'),
    }
  }
  return clips
}
