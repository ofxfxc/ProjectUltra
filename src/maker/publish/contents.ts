/** @file 盘点进入实际网页的内容。只依赖公开稿，不主动加载作者脚本，不调用构建服务器。 */
import type { PluginSource } from '../../player/plugin-pack.ts'
import { languages, type Draft } from '../project/draft.ts'
import { districts } from '../project/atlas.ts'
import { waveLabel } from '../control-names.ts'
import type { Kit } from '../files.ts'

/** @brief 只为本地清单暂存源数据。表格和 JSON 都只写摘要与署名。 */
export interface Entry {
  kind: 'library' | 'font' | 'game' | 'sound' | 'art' | 'chart' | 'module'
  id: string
  label: string
  credit?: string
  data: string | Uint8Array<ArrayBuffer>
}
const decode = (s: string) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0))

/** @brief 只在核对摘要时展开图集、字体和大段 JSON。图集按 QOI 文件，时间轴按发布时的 JSON，插件按原始 UTF-8 文本列出。 */
export function inventory(d: Draft, kit: Kit, plugins: readonly PluginSource[]): Entry[] {
  const rows: Entry[] = [
    {
      kind: 'library',
      id: 'player',
      label: 'ProjectUltra ' + kit.version,
      credit: 'ProjectUltra contributors · MIT · NOTICES.txt',
      data: kit.script,
    },
    {
      kind: 'font',
      id: 'font',
      label: 'Fusion Pixel',
      credit: 'SIL Open Font License · NOTICES.txt',
      get data() {
        return decode(kit.font)
      },
    },
    {
      kind: 'game',
      id: d.id,
      label: d.lines[d.locale].title,
      credit: d.imprint?.byline,
      get data() {
        return JSON.stringify(d)
      },
    },
    {
      kind: 'sound',
      id: 'synth',
      label: 'ProjectUltra · Web Audio',
      credit: 'ProjectUltra contributors · MIT · NOTICES.txt',
      data: JSON.stringify({
        maps: districts(d).map(([key, room]) => [key, room.climate?.map((v) => v.song) ?? []]),
        encounters: d.lineups?.map((g) => [g.id, g.song ?? 'auto']) ?? [],
      }),
    },
  ]
  for (const { id, name, asset } of d.art?.sources ?? [])
    rows.push({
      kind: 'art',
      id,
      label: name,
      credit: asset.credit,
      get data() {
        return decode(asset.pixels)
      },
    })
  d.waves.forEach((wave, i) => {
    const { chart } = wave
    if (chart)
      rows.push({
        kind: 'chart',
        id: String(i + 1),
        label: waveLabel(wave, d.locale),
        credit: chart.credit,
        get data() {
          return JSON.stringify(chart)
        },
      })
  })
  plugins.forEach((p, i) =>
    rows.push({ kind: 'module', id: String(i + 1), label: p.name, data: p.code }),
  )
  return rows
}
/** @brief 路径、大小与摘要都依据实际导出内容填写，音乐仅声明选曲范围，不暗示独立录音权。 */
export function details(d: Draft, kit: Kit) {
  return {
    project: d.id,
    ...(d.imprint ? { imprint: d.imprint } : {}),
    engine: kit.version,
    languages: d.multilingual ? [...languages] : [d.locale],
    title: d.lines[d.locale].title,
    maps: districts(d).length,
    waves: d.waves.length,
    music: [
      ...new Set([
        'auto',
        ...districts(d).flatMap(([, room]) => room.climate?.map((v) => v.song) ?? []),
        ...(d.lineups ?? []).map((g) => g.song ?? 'auto'),
      ]),
    ],
  }
}
