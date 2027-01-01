/** @file 仅按用户输入做静态官费示例。零件数不计费，也不代表其他必需服务免费。 */
import type { Source } from './sources.ts'
export const examples = {
  cn: {
    label: '中国大陆普通商标',
    basis:
      '网上申请并接受电子发文。每件每类限 10 项 270 元，超出每项另加 27 元。多件选项不同时分行计算。',
    source: 'cnTMCost',
    unit: 'CNY',
  },
  us: {
    label: '美国商标基础申请',
    basis:
      '直接申请每件每类基础费 350 美元。未含附加费用、后续使用证明或律师费。境外住所须核实美国执业律师代理要求。',
    source: 'usTMPrice',
    unit: 'USD',
  },
  eco: {
    label: '美国版权标准电子申请',
    basis:
      '按 Standard Application 每份 65 美元试算。单一作者等特殊申请另有条件。先确认人工创作范围和申请类型。',
    source: 'usCost',
    unit: 'USD',
  },
  steam: {
    label: 'Steam Direct',
    basis: '每款产品 100 美元或当地等值费用。未扣可能收回的金额，也不含税费或分成。先确认产品资格。',
    source: 'steam',
    unit: 'USD',
  },
} as const satisfies Record<
  string,
  { label: string; basis: string; source: Source; unit: 'CNY' | 'USD' }
>
export type Fee = keyof typeof examples
export interface Quote {
  type: Fee
  count: number
  /** @brief 每件的类别数。按类计算的中国申请拆成单独一类一行。 */
  classes: number
  items: number
}
export const emptyQuote = (type: Fee): Quote => ({ type, count: 1, classes: 1, items: 1 })
function amount(x: unknown, lo: number, hi: number, where: string) {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < lo || x > hi)
    throw Error(where + ' 请输入 ' + lo + ' 至 ' + hi + ' 的整数')
  return x
}
/** @brief 验证每行的类型和数量。金额始终用核对当日费率重新计算。 */
export function quotes(raw: unknown): Quote[] {
  if (!Array.isArray(raw) || raw.length > 24) throw Error('费用试算最多 24 行')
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
    return {
      type,
      count: amount(row.count, 1, 999, '件数'),
      classes: amount(row.classes, 1, type === 'us' ? 45 : 1, '每件类别数'),
      items: amount(row.items, 1, type === 'cn' ? 999 : 1, '每类项目数'),
    }
  })
}
export function price(q: Quote) {
  switch (q.type) {
    case 'cn':
      return q.count * (270 + 27 * Math.max(0, q.items - 10))
    case 'us':
      return q.count * q.classes * 350
    case 'eco':
      return q.count * 65
    case 'steam':
      return q.count * 100
  }
}
/** @brief 币种分列，不能把美元与人民币直接相加。 */
export function totals(raw: unknown) {
  const result = { CNY: 0, USD: 0 }
  for (const q of quotes(raw)) result[examples[q.type].unit] += price(q)
  return result
}
