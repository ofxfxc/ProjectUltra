/** @file 实测结束后才在新页面重演，避免截图污染所测峰值。 */
import { isDeepStrictEqual } from 'node:util'
import { digest, walk } from '../runner.mjs'

/** @brief 按耗时从高到低挑选，峰值相距至少半秒。已有实拍图的位置不重复存图。 */
export function targets(costs, shots, limit) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 24) throw Error('--peaks 需要 1 至 24 的整数')
  const order = costs.map((_, i) => i).sort((a, b) => costs[b] - costs[a])
  const selected = []
  for (const i of order) {
    if (selected.every((f) => Math.abs(f - (i + 1)) >= 30)) selected.push(i + 1)
    if (selected.length === limit) break
  }
  const have = new Set(shots.map((s) => s.frame))
  return selected.filter((f) => !have.has(f)).sort((a, b) => a - b)
}
/** @brief 原路线的步骤、状态与全部原图摘要必须完全一致，才能保留重演画面。 */
export async function illustrate(browser, html, plan, run, values, limit, add) {
  if (!limit || run.error) return { shots: [] }
  const frames = targets(values, run.shots, limit)
  if (!frames.length) return { shots: [] }
  const pictures = new Map()
  const mismatch = { shots: [], diverged: true }
  try {
    const second = await walk(browser, html, plan, {
      capture: { frames, take: (frame, bytes) => pictures.set(frame, bytes) },
    })
    if (!isDeepStrictEqual(second, run) || pictures.size !== frames.length) return mismatch
  } catch {
    return mismatch
  }
  const shots = []
  for (const [frame, bytes] of pictures) {
    const file = 'at-' + frame + '.png'
    await add('screens/' + file, bytes)
    shots.push({ frame, file, title: '', replay: true, sha256: digest(bytes) })
  }
  return { shots }
}
