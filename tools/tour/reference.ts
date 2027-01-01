/** @file 对照一条已验收的路线。允许重写画面说明或仅录到某一步，输入、触发条件与游戏版本不变。 */
import { fields, duration, type Step, type Tour, type Visible } from './plan.ts'
import type { Walk } from './report.ts'

/** @brief 清单只用于匹配相册，不为签发人或权属背书。 */
export interface Reference {
  manifest: string
  plan: Tour
  run: Walk
}

function sameInput(a: Step, b: Step) {
  if (a.button !== b.button || duration(a) !== duration(b)) return false
  for (const k of ['keys', 'carry'] as const)
    if ((a[k] ?? []).join(' ') !== (b[k] ?? []).join(' ')) return false
  for (const k of ['expect', 'until'] as const)
    if (fields.some((f) => a[k]?.[f] !== b[k]?.[f])) return false
  return true
}

function fieldError(a: Visible, b: Visible) {
  return fields.find((k) => a[k] !== b[k])
}

/** @brief 一次录制专用的核验状态。逐个消耗可见标记变更，避免每一步都重新扫描整份报告。 */
export function referenceCheck(source: Reference, plan: Tour, html: string) {
  const { manifest, plan: original, run } = source
  if (
    run.error ||
    original.sha256 !== html ||
    run.html !== html ||
    (plan.sha256 && plan.sha256 !== html) ||
    original.locale !== plan.locale ||
    run.locale !== plan.locale
  )
    throw Error('请使用同一玩家网页、语言和完整的参考相册')
  if (plan.steps.length > original.steps.length) throw Error('新路线超出参考相册的步骤数')
  for (const [i, step] of plan.steps.entries())
    if (!sameInput(original.steps[i], step))
      throw Error('与参考相册的输入或条件不同 · 第 ' + (i + 1) + ' 步')
  const shots = new Map(run.shots.filter((s) => s.index <= plan.steps.length).map((s) => [s.index, s]))
  const matched = new Set<number>()
  let cursor = 0,
    steps = 0
  return {
    /** @brief 包括未选入本次宣传图的原始标记，缺失时该步也必须实际截取再比。 */
    captures(index: number) {
      return shots.has(index)
    },
    check(e: Walk['steps'][number], changes: Walk['changes']) {
      const wanted = run.steps[e.index - 1]
      if (e.index !== steps + 1 || e.from !== wanted.from || e.to !== wanted.to)
        return '参考相册的步骤时间不同 · 预期结束帧 ' + wanted.to + '，实际 ' + e.to
      while (cursor < changes.length || run.changes[cursor]?.frame <= e.to) {
        const a = run.changes[cursor],
          b = changes[cursor]
        if (!a || !b || a.frame !== b.frame)
          return (
            '参考相册的状态切换时间不同 · 帧 ' + Math.min(a?.frame ?? Infinity, b?.frame ?? Infinity)
          )
        const field = fieldError(a.state, b.state)
        if (field) return '与参考相册不同 · 帧 ' + a.frame + ' · ' + field
        cursor++
      }
      const key = fieldError(wanted.state, e.state)
      if (key) return '与参考相册的步骤末帧不同 · ' + key
      steps++
    },
    image(index: number, sha256: string) {
      const s = shots.get(index)
      if (!s) return
      if (s.sha256 !== sha256) return '与参考相册原图不符 · ' + s.file + ' · 帧 ' + s.frame
      matched.add(index)
    },
    /** @brief 只在全部比较均通过时写入对应关系，列出可查原图与本次新选取的步骤。 */
    report(result: Walk) {
      if (
        result.error ||
        steps !== plan.steps.length ||
        matched.size !== shots.size ||
        result.steps.length !== steps
      )
        throw Error('参考相册尚未核对完毕')
      return {
        format: 'ultra.tour.reference/1',
        html,
        locale: plan.locale,
        manifest,
        steps,
        planned: original.steps.length,
        frames: result.frame,
        changes: cursor,
        checked: matched.size,
        images: result.shots.map((s) => ({
          step: s.index,
          frame: s.frame,
          file: s.file,
          sha256: s.sha256,
          original: shots.get(s.index)?.file ?? null,
        })),
      }
    },
  }
}
