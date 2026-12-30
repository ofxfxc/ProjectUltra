/** @file 非战斗场景的粒子环境。由逻辑时钟推进，重新绘制不会改变发射次序。 */
import type { SimulationPhase } from '../../engine/index.ts'

/** @brief 内置的场景天气标识。clear 关闭新粒子的发射，仍可单独为场景染色。 */
export const phenomena = ['clear', 'rain', 'snow', 'bubbles', 'petals', 'embers', 'fireflies'] as const
/** @brief 从天气标识表推导的单一天气类型。 */
export type Phenomenon = (typeof phenomena)[number]
/** @brief 密度是相对于各自基准的百分数，风速为逻辑像素每秒。 */
export interface Weather {
  kind: Phenomenon
  density: number
  wind: number
  /** @brief 六位十六进制颜色。只染场景，保持对白和界面原色。 */
  tint: string
  wash: number
}
/** @brief 场景粒子池与逻辑时钟设置。默认在 768 × 432 逻辑像素内复用 256 个粒子，种子为 7。 */
export interface WeatherOptions {
  /** @brief 作为天气事件的目标。省略时使用 weather。 */
  id?: string
  width?: number
  height?: number
  capacity?: number
  seed?: number
  /** @brief 每个模拟步判断是否推进渐变和粒子。省略时跟随全部阶段。 */
  active?: (phase: SimulationPhase) => boolean
}
/** @brief user:weather:before 的切换请求。监听者可修改目标与时长或取消，提交后才发 user:weather:change。 */
export interface WeatherChange {
  previous: Readonly<Weather>
  next: Weather
  /** @brief 渐变时间，单位秒。零表示直接就位。 */
  seconds: number
}

/** @brief 默认的无风、无染色、无粒子环境。切换单项设置时未指定的字段取这里的值。 */
export const clearWeather: Readonly<Weather> = Object.freeze({
  kind: 'clear',
  density: 50,
  wind: 0,
  tint: '#263964',
  wash: 0,
})
/** @brief 密度百分比、水平风速（逻辑像素每秒）和染色百分比的闭区间。 */
export const weatherRanges = { density: [0, 100], wind: [-300, 300], wash: [0, 70] } as const

/** @brief 先检查全部参数再提交，失败时保留旧环境。 */
export function weatherState(v: Partial<Weather>, seconds = 0): Readonly<Weather> {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 300) throw new RangeError('weather.seconds')
  const { kind, density, wind, tint, wash } = { ...clearWeather, ...v }
  if (!phenomena.includes(kind)) throw new RangeError('weather.kind')
  const out = { kind, density, wind, tint, wash }
  for (const field of ['density', 'wind', 'wash'] as const) {
    const [low, high] = weatherRanges[field]
    if (!Number.isFinite(out[field]) || out[field] < low || out[field] > high)
      throw new RangeError('weather.' + field)
  }
  if (typeof tint !== 'string' || !/^#[0-9a-f]{6}$/i.test(tint)) throw new RangeError('weather.tint')
  return Object.freeze(out)
}
