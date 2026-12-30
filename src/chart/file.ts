/** @file 可交换的弹幕与图集。进入游戏前只读数据，文件中没有代码、页面和事件监听器。 */
import {
  assertInput,
  inputObject,
  inputInteger,
  readArtBook,
  type ArtBook,
  type ArtSource,
} from '../author/index.ts'
import { hasPicture, projectiles } from './image.ts'
import { cuesLimit, spanRange, type Chart } from './model.ts'
import { readChart } from './read.ts'
import { readBacking, type WaveBacking } from './backing.ts'

/** @brief 不包含剧本其他部分的独立时间轴。保留所用图集的全部标签、帧注记和署名。 */
export interface ChartFile {
  format: 'ultra.chart/1'
  chart: Chart
  sources: ArtSource[]
  /** @brief 可选择随轨道附上初始模式和格子。只拼接轨道时不改变目标波次的设置。 */
  backing?: WaveBacking
}
function collect(chart: Chart, sources: unknown, strict: boolean, backing?: unknown): ChartFile {
  const book = readArtBook({ format: 'ultra.art/1', bindings: {}, sources })
  const used = new Set<string>()
  for (const p of projectiles([{ chart }])) {
    assertInput(hasPicture(book, p), 'chart.' + p.id + '.image')
    used.add(p.source)
  }
  if (strict) assertInput(used.size === book.sources.length, 'chart.sources')
  return {
    format: 'ultra.chart/1',
    chart,
    sources: book.sources.filter((s) => used.has(s.id)),
    ...(backing === undefined ? {} : { backing: readBacking(backing) }),
  }
}
/** @brief 校验时间轴并收集引用到的资源。没有使用图集时可以不提供原画库。第三个参数用于另存整波。 */
export function shareChart(chart: Chart, art?: ArtBook, backing?: WaveBacking) {
  return collect(readChart(chart), art?.sources ?? [], false, backing)
}
/** @brief 读取 JSON.parse 的结果，检查版本、触发链、预算、资源与动作。拒绝多余的图集。 */
export function readChartFile(raw: unknown) {
  const v = inputObject(raw, 'chartFile')
  assertInput(v.format === 'ultra.chart/1', 'chartFile.format')
  return collect(readChart(v.chart), v.sources, true, v.backing)
}
/** @brief 合并时间轴。子轨仍相对各自的触发时刻，重名的轨道与引用一起改名。保留目标的节拍开关。
 * @param base 目标时间轴，轨道次序保持不变。
 * @param incoming 待加入的时间轴。需要先将图集标识映射到同一份原画库。
 * @param at 首轨的基准偏移，单位为毫秒。
 * @return 独立副本。超出总时长、署名或发射预算时抛出 RangeError。
 */
export function mergeCharts(base: Chart, incoming: Chart, at = 0): Chart {
  const left = readChart(base),
    right = readChart(incoming)
  inputInteger(at, [0, spanRange[1]], 'chart.at')
  assertInput(left.cues.length + right.cues.length <= cuesLimit, 'chart.cues')
  const occupied = new Set(left.cues.map((c) => c.id))
  const reserved = new Set(right.cues.map((c) => c.id))
  const names = new Map<string, string>()
  let serial = 1
  for (const row of right.cues) {
    let key = row.id
    while (occupied.has(key)) {
      do {
        key = 'cue-' + serial++
      } while (reserved.has(key))
    }
    names.set(row.id, key)
    occupied.add(key)
  }
  for (const c of right.cues) {
    c.id = names.get(c.id)!
    if (c.when) c.when.from = names.get(c.when.from)!
    else c.at += at
  }
  const credit = [...new Set([left.credit, right.credit].filter(Boolean))].join('\n')
  return readChart({
    grid: left.grid,
    duration: Math.max(left.duration, right.duration + at),
    cues: [...left.cues, ...right.cues],
    credit,
  })
}
