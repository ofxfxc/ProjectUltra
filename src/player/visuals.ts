/** @file 只控制表现的动效偏好。既不改写弹幕状态，也不改变对白、攻击和判定的时钟。 */
import type { GameBus, GameScope } from '../engine/index.ts'
import { styles } from './styles.ts'

/** @brief system 跟随系统的减少动态效果选项。两项偏好可独立改为 reduced 或 full。 */
export const visualModes = Object.freeze(['system', 'reduced', 'full'] as const)
/** @brief 单项偏好的持久化取值，旧存档和缺省值都采用 system。 */
export type VisualMode = (typeof visualModes)[number]
/** @brief 玩家分开选择镜头与角色的表现幅度，以及闪光强度。 */
export interface VisualPreferences {
  motion: VisualMode
  flashes: VisualMode
}

/** @brief 可由项目或插件进一步减少局部效果。最终强度以玩家选择为上限。 */
export interface VisualEffects {
  readonly reduceMotion: boolean
  readonly reduceFlashes: boolean
}
/** @brief 正在查询偏好的绘制区域，供视觉样式扩展按上下文降级。 */
export type VisualArea = 'title' | 'text' | 'battle' | 'arena' | 'world' | 'interface'
/** @internal 静止字形共享位移，避免在每个字符分配临时对象。 */
export const stationary = Object.freeze({ x: 0, y: 0 })
const pairs = Array.from({ length: 4 }, (_, i) =>
  Object.freeze({
    reduceMotion: !!(i & 1),
    reduceFlashes: !!(i & 2),
  }),
)
type Selection = { value: Readonly<VisualPreferences> }
const choices = new WeakMap<GameBus, Selection[]>()
let query: MediaQueryList | undefined
let reader: typeof matchMedia | undefined

function systemReduced() {
  const read = globalThis.matchMedia
  if (!read) return false
  try {
    if (reader !== read) {
      query = read.call(globalThis, '(prefers-reduced-motion: reduce)')
      reader = read
    }
    return query?.matches === true
  } catch {
    return false
  }
}

/**
 * @brief 让本作用域使用宿主维护的偏好对象，绘制时读取最新值。多个绑定后者优先。
 * @return 归还此次设置的函数，作用域结束时自动执行。
 */
export function useVisuals(scope: GameScope, value: Readonly<VisualPreferences>): () => void {
  if (!visualModes.includes(value.motion) || !visualModes.includes(value.flashes))
    throw new RangeError('视觉偏好无效')
  const entries = choices.get(scope.events) ?? []
  if (!entries.length) choices.set(scope.events, entries)
  const record = { value }
  entries.push(record)
  return scope.own(() => {
    entries.splice(entries.indexOf(record), 1)
    if (!entries.length) choices.delete(scope.events)
  })
}

/**
 * @brief 在一组绘制前读取一次动效选项。无实例时采用系统设置。
 * @param area 组件名称。作者可按区域补充约束，无需改动模拟逻辑。
 */
export function visualEffects(bus: GameBus | undefined, area: VisualArea): VisualEffects {
  const selected = bus ? choices.get(bus)?.at(-1)?.value : undefined
  const motion = selected?.motion ?? 'system',
    flashes = selected?.flashes ?? 'system'
  const low = (motion === 'system' || flashes === 'system') && systemReduced()
  const motionOff = motion === 'reduced' || (motion === 'system' && low)
  const flashOff = flashes === 'reduced' || (flashes === 'system' && low)
  const mask = Number(motionOff) + 2 * Number(flashOff)
  if (!bus || !styles.visuals.active(bus)) return pairs[mask]
  const v = styles.visuals.resolve(bus, pairs[mask], { area })
  return pairs[mask | Number(v.reduceMotion) | (Number(v.reduceFlashes) << 1)]
}
