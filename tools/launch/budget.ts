/** @file 费用参数、适用条件和计算方式。未选的项目不计费，也不代表其他必需服务免费。 */
import type { Source } from './sources.ts'

export const categories = {
  apply: '商标直接申请',
  later: '按进度另计',
  other: '版权与发行',
}
export const symbols = { CNY: '¥', USD: 'US$', EUR: '€', GBP: '£', JPY: 'JP¥' }
type Unit = keyof typeof symbols
type Scale = 'items' | 'classes' | 'copies'
interface Example {
  label: string
  basis: string
  source: Source
  unit: Unit
  group: keyof typeof categories
  scale: Scale
  /** @brief 一件申请的金额。按类别或本类项目数核算，多件由 price 统一乘算。 */
  fee: (n: number) => number
}
export const examples = {
  cn: {
    label: '中国大陆普通商标',
    basis:
      '网上申请并接受电子发文。每件每类前 10 项共 270 元，超出每项另加 27 元。不同类别或项目数分行计算。',
    source: 'cnTMCost',
    unit: 'CNY',
    group: 'apply',
    scale: 'items',
    fee: (n: number) => 270 + 27 * Math.max(0, n - 10),
  },
  cnPaper: {
    label: '中国大陆纸件商标',
    basis:
      '纸质普通申请每件每类前 10 项共 300 元，超出每项另加 30 元。与电子方式择一，不同类别分行计算。',
    source: 'cnTMCost',
    unit: 'CNY',
    group: 'apply',
    scale: 'items',
    fee: (n: number) => 300 + 30 * Math.max(0, n - 10),
  },
  us: {
    label: '美国商标基础申请',
    basis:
      '符合要求的第 1 或 44 条直接申请，每件每类基础费 350 美元。材料不全、自由撰写商品服务说明等附加费及律师费另计。',
    source: 'usTMPrice',
    unit: 'USD',
    group: 'apply',
    scale: 'classes',
    fee: (n: number) => n * 350,
  },
  eu: {
    label: '欧盟商标',
    basis:
      '普通单件欧盟商标电子申请首类 850 欧元，第二类加 50 欧元，之后每类加 150 欧元。参见条例附件 I，不含英国。',
    source: 'euFee',
    unit: 'EUR',
    group: 'apply',
    scale: 'classes',
    fee: (n: number) => 850 + (n >= 2 ? 50 : 0) + Math.max(n - 2, 0) * 150,
  },
  uk: {
    label: '英国商标',
    basis: '标准网上单件申请首类 205 英镑，每增加一类加 60 英镑。系列、纸质或分步申请另核。',
    source: 'ukFee',
    unit: 'GBP',
    group: 'apply',
    scale: 'classes',
    fee: (n: number) => 205 + (n - 1) * 60,
  },
  jp: {
    label: '日本商标申请',
    basis:
      '在日本直接申请，每件 3,400 日元加每类 8,600 日元。要估算获准后的费用，请另加日本注册费一行。',
    source: 'jpApply',
    unit: 'JPY',
    group: 'apply',
    scale: 'classes',
    fee: (n: number) => 3400 + n * 8600,
  },
  jpGrant: {
    label: '日本注册费',
    basis: '仅计获准后的设定注册费，按一次缴清十年每类 32,900 日元。填获准类别数，分期与续展另核。',
    source: 'jpReg',
    unit: 'JPY',
    group: 'later',
    scale: 'classes',
    fee: (n: number) => n * 32900,
  },
  usUse: {
    label: '美国使用声明',
    basis:
      '第 1(b) 条意向使用路径，按实际提交的使用主张修正或使用声明每类 150 美元。已使用的直接申请不要重复添加。',
    source: 'usTMPrice',
    unit: 'USD',
    group: 'later',
    scale: 'classes',
    fee: (n: number) => n * 150,
  },
  usExtend: {
    label: '美国声明延期',
    basis: '意向使用路径申请延期提交使用声明，每次每类 125 美元。每次延期单独添加一行。',
    source: 'usTMPrice',
    unit: 'USD',
    group: 'later',
    scale: 'classes',
    fee: (n: number) => n * 125,
  },
  eco: {
    label: '美国版权标准电子申请',
    basis:
      '按 Standard Application 每份 65 美元试算。单一作者等特殊申请另有条件。先确认人工创作范围和申请类型。',
    source: 'usCost',
    unit: 'USD',
    group: 'other',
    scale: 'copies',
    fee: () => 65,
  },
  steam: {
    label: 'Steam Direct',
    basis: '每款产品 100 美元或当地等值费用。未扣可能收回的金额，也不含税费或分成。先确认产品资格。',
    source: 'steam',
    unit: 'USD',
    group: 'other',
    scale: 'copies',
    fee: () => 100,
  },
} as const satisfies Record<string, Example>
export type Fee = keyof typeof examples
export interface Quote {
  type: Fee
  count: number
  /** @brief 每件的类别数。中国申请拆成一类一行。 */
  classes: number
  /** @brief 该类项目数。只用于中国普通商标申请。 */
  items: number
}
export const emptyQuote = (type: Fee): Quote => ({ type, count: 1, classes: 1, items: 1 })
export const maxLines = 24
export const limits = { count: 999, items: 999, classes: 45 }
function amount(x: unknown, hi: number, where: string) {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < 1 || x > hi)
    throw Error(where + ' 请输入 1 至 ' + hi + ' 的整数')
  return x
}
/** @brief 验证每行的类型和数量。金额始终用核对当日费率重新计算。 */
export function quotes(raw: unknown): Quote[] {
  if (!Array.isArray(raw) || raw.length > maxLines) throw Error('费用试算最多 ' + maxLines + ' 行')
  return Array.from(raw, (row) => {
    if (
      !row ||
      typeof row !== 'object' ||
      Array.isArray(row) ||
      Object.keys(row).sort().join(',') !== 'classes,count,items,type' ||
      typeof row.type !== 'string' ||
      !Object.hasOwn(examples, row.type)
    )
      throw Error('不能识别费用选项')
    const type = row.type as Fee
    const { scale } = examples[type]
    return {
      type,
      count: amount(row.count, limits.count, '件数'),
      classes: amount(row.classes, scale === 'classes' ? limits.classes : 1, '每件类别数'),
      items: amount(row.items, scale === 'items' ? limits.items : 1, '每类项目数'),
    }
  })
}
export function price(q: Quote) {
  const e = examples[q.type]
  return q.count * e.fee(e.scale === 'copies' ? 1 : q[e.scale])
}
/** @brief 单独合计每种原币，未选择的币种保留零值。 */
export function totals(raw: unknown) {
  const result: Record<Unit, number> = { CNY: 0, USD: 0, EUR: 0, GBP: 0, JPY: 0 }
  for (const q of quotes(raw)) result[examples[q.type].unit] += price(q)
  return result
}
/** @brief 输出和界面共用的币种顺序。没有货币换算。 */
export function subtotals(raw: unknown) {
  const values = totals(raw)
  return (Object.keys(symbols) as Unit[])
    .filter((unit) => values[unit] > 0)
    .map((unit) => ({ unit, value: values[unit] }))
}
export const totalText = (rows: Quote[]) =>
  subtotals(rows)
    .map(({ unit, value }) => unit + ' ' + value)
    .join('　/　')
