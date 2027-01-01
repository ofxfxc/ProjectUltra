/** @file 试玩的耗时统计。保留原始测量顺序，所有索引和比较使用整数微秒。 */
export const budget = 1_000_000 / 60

/** @brief 命令行用毫秒。最多三位小数，避免解析时默默改变门限。 */
export function limitUs(raw?: string) {
  if (raw === undefined) return
  const [whole, fraction = ''] = raw.split('.')
  const n = Number(whole + fraction.padEnd(3, '0'))
  if (!/^\d+(?:\.\d{1,3})?$/.test(raw) || !Number.isSafeInteger(n) || n <= 0)
    throw Error('--limit-p95 需要正数毫秒，最多三位小数')
  return n
}
/** @brief 在指定参考帧率下，逐帧比较以免四舍五入改变超预算的判定。 */
export function summarize(costs: readonly number[]) {
  if (!costs.length) return null
  const ranked = [...costs].sort((a, b) => a - b)
  const value = (p: number) => ranked[Math.ceil((ranked.length * p) / 100) - 1]
  return {
    count: ranked.length,
    p50Us: value(50),
    p95Us: value(95),
    p99Us: value(99),
    maxUs: ranked.at(-1)!,
    over: costs.filter((n) => n > budget).length,
  }
}
export type Summary = NonNullable<ReturnType<typeof summarize>>
/** @brief 限制整条路线的 p95。零帧不算通过。 */
export function exceeded(summary: Summary | null, limit?: number) {
  return limit !== undefined && (!summary || summary.p95Us > limit)
}
export const ms = (us: number) => Number((us / 1000).toFixed(3)) + ' ms'
/** @brief 验证时钟传出的每批样本，拒绝缺帧、空槽、负数和无法精确表示的耗时。 */
export function valid(costs: unknown, count: number): costs is number[] {
  if (!Array.isArray(costs) || costs.length !== count) return false
  for (const t of costs) if (!Number.isSafeInteger(t) || t < 0) return false
  return true
}
