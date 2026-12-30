/** @file 弹幕窗口的临时图集。导入时不改原稿，应用时仅带回仍有发射轨引用的新资源。 */
import { readArtBook, type ArtSource, type SpriteAsset } from '../../../author/index.ts'
import { register } from '../../art/library.ts'
import { projectiles, type Picture } from '../../project/chart/image.ts'
import type { Chart } from '../../project/chart/model.ts'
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
    this.preview = { ...d }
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
  commit(d: Draft, chart: Chart) {
    const used = new Set(Array.from(projectiles([{ chart }]), (p) => p.source))
    const added = this.all.filter((s) => !this.existing.has(s.id) && used.has(s.id))
    if (!added.length || !this.preview.art) return
    d.art = readArtBook({ ...this.preview.art, sources: [...(d.art?.sources ?? []), ...added] })
  }
}
