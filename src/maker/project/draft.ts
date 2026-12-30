/** @file 小型冒险的可交换数据格式。所有数值为整数，播放时才转换为秒和弧度。 */
import { originalMap, readPlacement, type Placement } from './placement.ts'
import { voices, readBattleLook, type BattleLook } from '../../player/index.ts'
import type { SoulMode } from '../../engine/index.ts'

/** @brief 字典、编辑界面与发布页使用相同的语言标记。 */
export const languages = ['zh-CN', 'en', 'ja'] as const
export type Locale = (typeof languages)[number]

/** @brief 这里的上限按浏览器输入框的 UTF-16 码元计。对白由播放器分页。 */
export const textLimits = {
  title: 32,
  guide: 16,
  hero: 14,
  friend: 14,
  hello: 420,
  yes: 26,
  no: 26,
  safe: 420,
  quiet: 420,
  moth: 20,
  dance: 22,
  sing: 22,
  rain: 26,
  flavor: 84,
  taunt: 112,
} as const
export type Field = keyof typeof textLimits
export type Lines = Record<Field, string>
export const fields = Object.keys(textLimits) as Field[]
export const modes = [
  'free',
  'gravity',
  'shot',
  'dash',
  'rail',
  'light',
  'guard',
] as const satisfies readonly SoulMode[]
export const delivery = ['plain', 'wave', 'shake', 'gold'] as const
export const menus = ['steady', 'drift', 'attack'] as const
export const brushes = ['o', 'b', 'a', '+', '*', '.'] as const
export type Brush = (typeof brushes)[number]

/** @brief 八列依时间播放。每个字符串从上到下记录八条入射道，举盾时为从上顺时针的八个方位。 */
export interface Score {
  mode: SoulMode
  speed: number
  beat: number
  damage: number
  tilt: number
  columns: string[]
}

/** @brief 同一份数据用于编辑、实战和下载的 TypeScript 工程。 */
export interface Draft {
  format: 'ultra.pier/1'
  id: string
  locale: Locale
  multilingual: boolean
  lines: Record<Locale, Lines>
  voice: number
  enemyVoice: number
  rate: number
  effect: (typeof delivery)[number]
  hp: number
  mercy: number
  menu: (typeof menus)[number]
  /** @brief 只携带作者改动过的外观。旧稿没有这个字段。 */
  look?: BattleLook
  map: Placement
  waves: Score[]
}

/** @brief 导入与编辑控件共用的数值范围，依次为最小值、最大值。 */
export const ranges = {
  voice: [0, voices.length - 1],
  enemyVoice: [0, voices.length - 1],
  rate: [8, 60],
  hp: [30, 300],
  mercy: [15, 85],
  speed: [80, 300],
  beat: [300, 1250],
  damage: [1, 25],
  tilt: [0, 15],
} as const

function valid(ok: unknown, key: string): asserts ok {
  if (!ok) throw new RangeError(key)
}
function object(value: unknown, key: string): Record<string, unknown> {
  valid(value !== null && typeof value === 'object' && !Array.isArray(value), key)
  return value as Record<string, unknown>
}
function pick<T extends string>(list: readonly T[], value: unknown, key: string) {
  valid(typeof value === 'string' && list.includes(value as T), key)
  return value as T
}
function number(source: Record<string, unknown>, key: keyof typeof ranges) {
  const n = source[key],
    [min, max] = ranges[key]
  valid(typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max, key)
  return n
}
function readScore(value: unknown): Score {
  const w = object(value, 'wave')
  const columns = w.columns
  valid(Array.isArray(columns) && columns.length === 8, 'columns')
  return {
    mode: pick(modes, w.mode, 'mode'),
    speed: number(w, 'speed'),
    beat: number(w, 'beat'),
    damage: number(w, 'damage'),
    tilt: number(w, 'tilt'),
    columns: columns.map((col) => {
      valid(
        typeof col === 'string' &&
          col.length === 8 &&
          Array.from(col).every((ch) => brushes.includes(ch as Brush)),
        'column',
      )
      return col
    }),
  }
}

/**
 * @brief 只读取声明过的字段，拒绝越界参数和未来格式。允许编辑未完成的空白句子。
 * @param value 仅接受 JSON 数据，绝不执行导入内容。
 * @return 与原始对象完全分离的剧本。
 */
export function readDraft(value: unknown): Draft {
  const src = object(value, 'draft')
  valid(src.format === 'ultra.pier/1', 'format')
  valid(typeof src.id === 'string' && /^pier-[a-f0-9]{16}$/.test(src.id), 'id')
  valid(typeof src.multilingual === 'boolean', 'multilingual')
  const lines = {} as Draft['lines'],
    text = object(src.lines, 'lines')
  for (const lang of languages) {
    const l = object(text[lang], lang),
      target = {} as Lines
    for (const key of fields) {
      const val = l[key]
      valid(
        typeof val === 'string' && val.length <= textLimits[key] && !/[\u0000\r]/.test(val),
        lang + '.' + key,
      )
      target[key] = val
    }
    lines[lang] = target
  }
  valid(Array.isArray(src.waves) && src.waves.length >= 1 && src.waves.length <= 4, 'waves')
  const voice = number(src, 'voice')
  const look = src.look === undefined ? undefined : readBattleLook(src.look)
  return {
    format: src.format,
    id: src.id,
    locale: pick(languages, src.locale, 'locale'),
    multilingual: src.multilingual,
    lines,
    voice,
    // 早期草稿没有单独的敌人选项。按旧算法迁移一次，此后两者各自独立。
    enemyVoice: src.enemyVoice === undefined ? (voice + 2) % 8 : number(src, 'enemyVoice'),
    rate: number(src, 'rate'),
    effect: pick(delivery, src.effect, 'effect'),
    hp: number(src, 'hp'),
    mercy: number(src, 'mercy'),
    menu: pick(menus, src.menu, 'menu'),
    ...(look && Object.keys(look).length ? { look } : {}),
    map: src.map === undefined ? originalMap() : readPlacement(src.map),
    waves: src.waves.map(readScore),
  }
}
