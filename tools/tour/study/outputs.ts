/** @file 导出各轮数据。CSV 单位为微秒，空白表示该轮没有相应样本。 */
import { csv } from '../../../src/maker/publish/csv.ts'
import { groups, type Study } from './analyze.ts'

export function results(data: Study, byStage = false) {
  const rows = [
    [
      'route',
      'trace',
      'side',
      'run',
      'html_sha256',
      'file_sha256',
      'title',
      'stage',
      'measurement',
      'samples',
      'p50_us',
      'p95_us',
      'p99_us',
      'max_us',
      'peak_frame',
      'over_60hz',
      'over_25_ms',
      'total_us',
      'mean_hz',
      'changed_shots',
    ],
  ]
  for (const [r, route] of data.routes.entries()) {
    for (const side of ['before', 'after'] as const)
      for (const [i, sample] of route[side].entries()) {
        const sets = byStage ? sample.stages : [{ stage: '', measures: sample.measures }]
        for (const { stage, measures } of sets)
          for (const k of groups) {
            const m = measures[k]
            if (!m) continue
            const hz = k !== 'callback' && m.total > 0 ? ((m.count * 1e6) / m.total).toFixed(2) : ''
            rows.push(
              [
                r + 1,
                route.trace,
                side,
                i + 1,
                data[side],
                sample.source,
                route.title,
                stage,
                k,
                m.count,
                m.p50,
                m.p95,
                m.p99,
                m.max,
                m.peak,
                k === 'callback' ? m.over : '',
                m.long,
                m.total,
                hz,
                byStage ? '' : sample.changed,
              ].map(String),
            )
          }
      }
  }
  return csv(rows)
}
