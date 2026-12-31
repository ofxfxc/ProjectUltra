/** @file 战斗外观的可交换子集。每一项都可省略，缺省时沿用主题或上一位作者的规则。 */

const color = (initial: string) => Object.freeze({ kind: 'color', initial } as const)
const range = (initial: number, min: number, max: number) =>
  Object.freeze({ kind: 'range', initial, min, max } as const)
function choice<const T extends string[]>(...values: T) {
  return Object.freeze({ kind: 'choice', initial: values[0], values: Object.freeze(values) } as const)
}

/**
 * @brief 外观字段、输入类型和参考值。initial 供编辑器显示，读取时不会把参考值写入未修改的属性。
 * @details 颜色为六位十六进制。长度为逻辑像素，goalPercent 从出口向入口计量。
 */
export const lookFields = Object.freeze({
  gauge: Object.freeze({
    flow: choice('up', 'down', 'right', 'left'),
    labelSide: choice('auto', 'left', 'right', 'hidden'),
    digits: choice('native', 'printed', 'numeric'),
    ticks: range(0, 0, 10),
    skills: choice('hidden', 'team', 'actor'),
    reached: color('#fff8ba'),
    labelBack: color('#080611'),
    labelOpacity: range(0, 0, 100),
    unreached: color('#95859b'),
    x: range(38, 0, 754),
    y: range(30, 0, 143),
    fill: color('#ff8b18'),
    ink: color('#ffffff'),
    dark: color('#168aff'),
    darkFull: color('#78e7ff'),
    reserved: color('#bc76ff'),
    income: color('#55faca'),
    cost: color('#fff4ad'),
    full: color('#ffec39'),
    empty: color('#391524'),
    shortfall: color('#fc294b'),
    edge: color('#d4d1d8'),
    width: range(26, 14, 38),
    height: range(198, 128, 232),
    size: range(24, 14, 28),
  }),
  card: Object.freeze({
    numbers: choice('fraction', 'hp', 'percent', 'hidden'),
    portrait: choice('native', 'hidden', 'always'),
    status: choice('cycle', 'first', 'hidden'),
    seconds: range(2, 1, 12),
    lowAt: range(25, 0, 100),
    low: color('#fff200'),
    ink: color('#ffffff'),
    down: color('#ff526b'),
    shield: color('#bafcff'),
    empty: color('#772348'),
    background: color('#000000'),
    segments: range(1, 1, 24),
    barHeight: range(10, 4, 14),
    barWidth: range(108, 64, 210),
    hpSize: range(19, 12, 22),
    nameSize: range(24, 12, 26),
    statusSize: range(15, 11, 18),
  }),
  target: Object.freeze({
    forecast: choice('hidden', 'focused', 'candidates'),
    gainColor: color('#abffea'),
    lossColor: color('#ff795d'),
    readout: choice('native', 'hp', 'percent', 'bars', 'focusNumbers', 'conceal'),
    caption: choice('auto', 'always', 'hidden'),
    columns: choice('native', 'vitals', 'mercyOnly', 'names'),
    statusInfo: choice('hidden', 'turns', 'effects'),
    phaseInfo: choice('hidden', 'stage', 'clock'),
    captionX: range(334, 76, 762),
    captionY: range(240, 8, 254),
    captionSeconds: range(3, 1, 12),
    badgeSize: range(16, 10, 22),
    badgesMode: choice('native', 'focused', 'symbols', 'hidden'),
    headings: choice('native', 'hidden'),
    lockColor: color('#ff8975'),
    headingSize: range(16, 10, 16),
    hp: color('#18cf42'),
    mercy: color('#ffdb22'),
    selected: color('#ffffff'),
    meterWidth: range(98, 72, 168),
    meterHeight: range(16, 10, 22),
    size: range(24, 14, 26),
    valueSize: range(18, 10, 22),
  }),
  aim: Object.freeze({
    shape: choice('arrow', 'chevron', 'diamond', 'brackets', 'hidden'),
    side: choice('auto', 'left', 'right', 'top', 'bottom'),
    color: color('#ffdf29'),
    shadow: color('#160813'),
    others: range(66, 0, 100),
    size: range(18, 8, 72),
    gap: range(12, 0, 96),
    pulse: range(3, 0, 24),
    dx: range(0, -384, 384),
    dy: range(0, -240, 240),
  }),
  list: Object.freeze({
    helpers: choice('faces', 'marks', 'hidden'),
    prices: choice('line', 'hint', 'both', 'hidden'),
    size: range(24, 14, 26),
    hintSize: range(18, 12, 20),
    priceSize: range(16, 12, 22),
    hintSeconds: range(3, 1, 12),
    color: color('#fff9f0'),
    selected: color('#fff9f0'),
    muted: color('#b897b9'),
    price: color('#ffb55f'),
    divider: color('#574068'),
    warning: color('#ff786a'),
  }),
  strike: Object.freeze({
    direction: choice('native', 'forward', 'reverse', 'odd', 'even'),
    goalPercent: range(13, 6, 75),
    height: range(26, 16, 30),
    perfect: color('#ffe536'),
    edge: color('#ffffff'),
    empty: color('#040308'),
    muted: color('#665376'),
  }),
  bubble: Object.freeze({
    align: choice('left', 'center', 'right'),
    size: range(18, 12, 32),
    width: range(222, 112, 300),
    rows: range(4, 1, 6),
    padding: range(10, 4, 18),
    tail: range(16, 0, 32),
    color: color('#080610'),
    background: color('#fffefa'),
    border: color('#020107'),
  }),
})

/** @brief 可以分别装卸或组合的外观部分。 */
export type LookPart = keyof typeof lookFields
type Fields = typeof lookFields
type Value<T> = T extends { values: readonly (infer U)[] }
  ? U
  : T extends { kind: 'range' }
    ? number
    : string
/** @brief 只保存发生变化的字段。绘制回调、脚本、任意 CSS 和外部资源不属于该格式。 */
export type BattleLook = {
  [P in LookPart]?: { [K in keyof Fields[P]]?: Value<Fields[P][K]> }
}

type Field = ReturnType<typeof color> | ReturnType<typeof range> | ReturnType<typeof choice>

function record(value: unknown, name: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError(name)
  return value as Record<string, unknown>
}

/**
 * @brief 校验来自 JSON 的局部外观。返回独立快照，未知项或越界值会报出具体字段。
 * @param value 只读入自有字段。空对象表示完全继承。
 * @throws RangeError 未知部分、未知字段、错误类型或不支持的值。
 */
export function readBattleLook(value: unknown): BattleLook {
  const raw = record(value, 'look')
  const result: BattleLook = {}
  for (const name of Object.keys(raw)) {
    if (!Object.hasOwn(lookFields, name)) throw new RangeError('look.' + name)
    const part = name as LookPart
    const source = record(raw[name], 'look.' + name)
    const rules = lookFields[part]
    const out: Record<string, string | number> = {}
    for (const [key, v] of Object.entries(source)) {
      const path = 'look.' + part + '.' + key
      if (!Object.hasOwn(rules, key)) throw new RangeError(path)
      const field = (rules as Record<string, Field>)[key]
      if (field.kind === 'range') {
        if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < field.min || v > field.max)
          throw new RangeError(path)
        out[key] = v
      } else {
        if (
          typeof v !== 'string' ||
          (field.kind === 'choice' ? !field.values.includes(v) : !/^#[0-9a-f]{6}$/i.test(v))
        )
          throw new RangeError(path)
        out[key] = field.kind === 'color' ? v.toLowerCase() : v
      }
    }
    if (Object.keys(out).length) result[part] = out
  }
  return result
}
