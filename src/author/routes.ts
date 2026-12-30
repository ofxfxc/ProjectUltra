/** @file 美术与脚本的连接。输入和输出均为普通名字，数据本身不能调用脚本或构造引擎事件。 */
import type { SpriteAsset } from './art.ts'

/** @brief 每次进入同名标记时交给宿主处理的消息。 */
export interface ArtOutput {
  cue: string
  signal: string
}

/** @brief 从一个外部输入转到一段动作。默认只走一个周期，follow 可保留原标签的循环和后继。 */
export interface ArtRoute {
  input: string
  clip: string
  follow?: boolean
  /** @brief 动作获准开始时切换常态。省略则保留，null 恢复默认；作用域结束时自动清除。 */
  stance?: string | null
  /** @brief 在下一次收到此输入时中止，尚未进入的帧不会产生输出。 */
  until?: string
  outputs?: ArtOutput[]
}
/** @brief 单个使用位置可接收的输入数、每次输入的输出数与各名字的最大 UTF-16 长度。 */
export const routeLimits = Object.freeze({ routes: 16, outputs: 8, length: 80 } as const)

function requireField(ok: unknown, key: string): asserts ok {
  if (!ok) throw new RangeError('art.' + key)
}
function key(value: unknown, path: string) {
  requireField(
    typeof value === 'string' &&
      value.length &&
      value.length <= routeLimits.length &&
      value.trim() === value &&
      !/[\x00-\x1f\x7f]/.test(value),
    path,
  )
  return value
}
function fields(v: unknown, path: string) {
  requireField(!!v && typeof v === 'object' && !Array.isArray(v), path)
  return v as Record<string, unknown>
}

/** @internal 仅校验目标动画。允许作者先接线、再去录制同名标记。 */
export function readRoutes(value: unknown, asset: SpriteAsset, path: string): ArtRoute[] {
  requireField(Array.isArray(value) && value.length <= routeLimits.routes, path)
  const used = new Set<string>()
  return Array.from(value, (raw, i) => {
    const at = path + '.' + i
    const v = fields(raw, at)
    const input = key(v.input, at + '.input')
    requireField(!used.has(input), at + '.input')
    used.add(input)
    const clip = key(v.clip, at + '.clip')
    requireField(Object.hasOwn(asset.clips, clip), at + '.clip')
    const route: ArtRoute = { input, clip }
    if (v.until !== undefined) route.until = key(v.until, at + '.until')
    if (v.stance === null) route.stance = null
    else if (v.stance !== undefined) {
      const name = key(v.stance, at + '.stance')
      requireField(Object.hasOwn(asset.clips, name), at + '.stance')
      route.stance = name
    }
    if (v.follow !== undefined) {
      requireField(typeof v.follow === 'boolean', at + '.follow')
      route.follow = v.follow
    }
    if (v.outputs !== undefined) {
      requireField(Array.isArray(v.outputs) && v.outputs.length <= routeLimits.outputs, at + '.outputs')
      const outputs = Array.from(v.outputs, (raw, j) => {
        const id = at + '.outputs.' + j
        const row = fields(raw, id)
        return { cue: key(row.cue, id + '.cue'), signal: key(row.signal, id + '.signal') }
      })
      if (outputs.length) route.outputs = outputs
    }
    return route
  })
}
