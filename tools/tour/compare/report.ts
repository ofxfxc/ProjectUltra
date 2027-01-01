/** @file 报告使用固定的相对路径，不携带玩家网页、存档、设备名或本机目录。 */
import { csv } from '../../../src/maker/publish/csv.ts'
import type { Walk } from '../report.ts'
import { firstDifference, pairs, status, type Picture, type Divergence } from './flow.ts'

/** @brief 配对后的路线摘要。原始输入、可见状态和逐步截图保存在两份随附相册内。 */
export interface Comparison {
  id: string
  title: string
  locale: string
  status: ReturnType<typeof status>
  frames: [number, number]
  steps: [number, number]
  expected: number
  divergence?: Divergence
  shots: Picture[]
}
export interface Review {
  format: 'ultra.compare/1'
  before: string
  after: string
  browser: string
  comparisons: Comparison[]
}
export function changed(p: Picture) {
  return !p.before || !p.after || p.before.sha256 !== p.after.sha256 || p.before.frame !== p.after.frame
}
/** @brief 在独立浏览上下文里比较两组画面。配对方式只依赖输入步骤顺序。 */
export async function compareWalks(
  id: string,
  expected: number,
  a: Walk,
  b: Walk,
  paint: (images: Picture[]) => Promise<void>,
): Promise<Comparison> {
  const shots = pairs(a, b)
  const divergence = firstDifference(a, b)
  await paint(shots)
  return {
    id,
    title: a.title,
    locale: a.locale,
    status: status(divergence, shots),
    frames: [a.frame, b.frame],
    steps: [a.steps.length, b.steps.length],
    expected,
    divergence,
    shots,
  }
}

/** @brief 输出便于过滤的逐图记录。即使路线中没有截图，也保留结论。 */
export function sheet(review: Review) {
  const rows = [
    [
      'route',
      'title',
      'status',
      'first_step',
      'first_frame',
      'field',
      'old_value',
      'new_value',
      'step',
      'caption',
      'before_frame',
      'after_frame',
      'before_png',
      'after_png',
      'different_pixels',
      'x',
      'y',
      'width',
      'height',
    ],
  ]
  for (const r of review.comparisons) {
    const f = r.divergence
    const prefix = [r.id, r.title, r.status, f?.step, f?.frame, f?.key, f?.before, f?.after]
    const photos: (Picture | undefined)[] = r.shots.length ? r.shots : [undefined]
    for (const item of photos) {
      const a = item?.before,
        b = item?.after,
        box = item?.change?.rect
      rows.push(
        [
          ...prefix,
          item?.step,
          a?.title ?? b?.title,
          a?.frame,
          b?.frame,
          a?.sha256,
          b?.sha256,
          a && b ? (item?.change?.pixels ?? 0) : undefined,
          box?.x,
          box?.y,
          box?.width,
          box?.height,
        ].map((v) => (v === undefined ? '' : String(v))),
      )
    }
  }
  return csv(rows)
}
