/** @file 连续量的离散过线判定。相同数值的多个事件保持作者顺序。 */
/**
 * @brief 返回从 from 变为 to 时穿过的全部门槛。恰好到达算开启，恰好降到阈值仍保持开启。
 * @param levels 任何带数值 at 的对象，例如生命分段、计时点或 TP 费用。不会重排原表。
 * @return 上升时从低到高，下降时从高到低。无变化时为空。
 */
export function crossedLevels<T extends { readonly at: number }>(
  from: number,
  to: number,
  levels: readonly T[],
): T[] {
  if (!Number.isFinite(from) || !Number.isFinite(to)) throw new RangeError('读数必须是有限数')
  if (from === to) return []
  const low = Math.min(from, to)
  const high = Math.max(from, to)
  const order = to > from ? 1 : -1
  return levels
    .filter((level) => level.at > low && level.at <= high)
    .sort((a, b) => order * (a.at - b.at))
}
