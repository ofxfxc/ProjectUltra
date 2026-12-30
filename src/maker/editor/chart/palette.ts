/** @file 弹幕窗口的临时图集。导入时不改原稿，应用时仅带回仍有发射轨引用的新资源。 */
import { readArtBook, type ArtSource, type SpriteAsset } from '../../../author/index.ts'
import { register } from '../../art/library.ts'
import { projectiles, type Picture } from '../../../chart/image.ts'
import { readChartFile, mergeCharts, type Chart, type ChartFile } from '../../../chart/index.ts'
import type { Draft } from '../../project/draft.ts'

export function binding(s: ArtSource): Picture {
  return {
    source: s.id,
    clip: Object.keys(s.asset.clips)[0],
    turn: 'upright',
    scale: 100,
    rate: 100,
    draw: 'instead',
  }
}

export class Palette {
  readonly preview: Draft
  private readonly existing: Set<string>

  constructor(d: Draft) {
    this.existing = new Set(d.art?.sources.map((s) => s.id))
    this.preview = { ...d, waves: d.waves.slice() }
  }
  get all() {
    return this.preview.art?.sources ?? []
  }
  add(name: string, asset: SpriteAsset) {
    const art = this.preview.art
    const draft = { ...this.preview, art: art && { ...art, sources: art.sources.slice() } }
    const id = register(draft, name, asset)
    // 无论图片文件或像素总数是否超限，都不能污染下一次导入。
    const book = readArtBook(draft.art)
    this.preview.art = book
    return book.sources.find((s) => s.id === id)!
  }
  /** @brief 对临时副本做资源编号转换，整份合谱通过校验后才写回。默认保持新剧本的开关断开。 */
  receive(file: ChartFile, connect = false, insert?: { base: Chart; at: number }) {
    const { chart, sources } = readChartFile(file)
    const art = this.preview.art
    const staged = { ...this.preview, art: art && { ...art, sources: art.sources.slice() } }
    const ids = new Map(sources.map((s) => [s.id, register(staged, s.name, s.asset)]))
    for (const c of chart.cues) {
      if (c.kind === 'fire' && c.image) c.image.source = ids.get(c.image.source)!
      if (c.kind === 'mark' && !connect) delete c.send
    }
    const next = insert ? mergeCharts(insert.base, chart, insert.at) : chart
    if (sources.length) this.preview.art = readArtBook(staged.art)
    return next
  }
  commit(d: Draft, chart: Chart) {
    const used = new Set(Array.from(projectiles([{ chart }]), (p) => p.source))
    const added = this.all.filter((s) => !this.existing.has(s.id) && used.has(s.id))
    if (!added.length || !this.preview.art) return
    d.art = readArtBook({ ...this.preview.art, sources: [...(d.art?.sources ?? []), ...added] })
  }
}
