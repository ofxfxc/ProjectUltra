/** @file 按用户提供的版本分别核对程序、剧本和素材。列表顺序与文件时间都不能证明作品发表日期。 */
import { createHash } from 'node:crypto'
import { decodeQoi } from '../../../src/author/qoi.ts'
import { cell } from '../review/export.ts'
import { gameSnapshot } from './scan.mjs'
import { draftPart, draftFile, gameArea } from './parts.ts'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const kind = (file) => file.kind ?? gameArea(file.path)
const categories = {
  scripts: 'TS 实现',
  illustrations: '图集项目',
  patterns: '弹谱项目',
  translations: '主文本',
  extensions: '插件',
  vendor: '依赖',
  storyFile: '完整剧本',
  resources: '工程',
  notices: '署名与许可',
  buildPage: '游戏单页',
  components: '其他分项',
  rgba: '图集 RGBA',
  chart: '时间轴',
}
const verdict = {
  equal: '同路径相同',
  different: '同路径不同',
  absent: '旧版无此路径',
  removed: '本版无此路径',
}

/** @brief 对照与名称无关的图像和时间轴。仅按需解码，图集摘要包括宽高及透明区域原始通道。 */
export function layers(draft) {
  const rows = []
  let pixels = 0
  const sources = draft.art?.sources ?? []
  const waves = draft.waves ?? []
  if (!Array.isArray(sources) || !Array.isArray(waves) || sources.length > 512 || waves.length > 1024)
    throw Error('素材清单超限或缺失')
  for (const [index, { asset }] of sources.entries()) {
    if (
      asset?.format !== 'ultra.sprite/1' ||
      typeof asset.pixels !== 'string' ||
      asset.pixels.length > 1536 * 1024
    )
      throw Error('图集数据无效 ' + index)
    const raw = Buffer.from(asset.pixels, 'base64')
    if (raw.toString('base64') !== asset.pixels) throw Error('图集编码无效 ' + index)
    const { width, height, data } = decodeQoi(raw, 1024 * 1024)
    if (
      width !== asset.width ||
      height !== asset.height ||
      (pixels += width * height) > 64 * 1024 * 1024
    )
      throw Error('图集尺寸不符或累计像素超限 ' + index)
    const header = Buffer.alloc(8)
    header.writeUInt32BE(width)
    header.writeUInt32BE(height, 4)
    const sha256 = createHash('sha256').update(header).update(data).digest('hex')
    rows.push({ kind: 'rgba', path: draftPart + 'art/sources/' + index + '/asset/pixels', sha256 })
  }
  for (const [index, wave] of waves.entries())
    if (wave?.chart)
      rows.push({
        kind: 'chart',
        path: draftPart + 'waves/' + index + '/chart',
        sha256: sha(JSON.stringify(wave.chart)),
      })
  return rows
}
function files(game) {
  const data = new Map(game.entries)
  for (const row of game.layers) data.set(row.path, row)
  return data
}
function describe(game) {
  return {
    version: game.version,
    engine: game.library.slice(12, -4),
    skipped: game.skipped,
    draft: game.entries.get(draftFile).sha256,
    library: game.entries.get(game.library.slice(5)).sha256,
    html: game.entries.get('index.html')?.sha256,
  }
}
function comparison(current, prior) {
  const byPath = files(prior)
  const fingerprints = new Map()
  for (const row of byPath.values()) {
    const key = kind(row) + row.sha256
    if (!fingerprints.has(key)) fingerprints.set(key, [])
    fingerprints.get(key).push(row.path)
  }
  const rows = []
  for (const file of current.values()) {
    const { path, sha256 } = file
    const previous = byPath.get(path)?.sha256
    byPath.delete(path)
    const state = !previous ? 'absent' : sha256 === previous ? 'equal' : 'different'
    const elsewhere = state === 'equal' ? [] : (fingerprints.get(kind(file) + sha256) ?? [])
    rows.push({
      category: kind(file),
      path,
      sha256,
      previous,
      state,
      alsoAt: elsewhere[0],
      matches: elsewhere.length,
    })
  }
  for (const row of byPath.values())
    rows.push({
      category: kind(row),
      path: row.path,
      previous: row.sha256,
      state: 'removed',
      matches: 0,
    })
  return { ...describe(prior), rows }
}

/** @brief 不以引擎版本代替游戏版本。每一份旧工程都直接与当前游戏比较。 */
export async function history(current, prior) {
  const items = files(current)
  const editions = []
  for (const folder of prior) {
    const game = await gameSnapshot(folder, layers)
    if (game.gameKey !== current.gameKey) throw Error('历史版本的存档编号或代号与当前作品不符')
    editions.push(comparison(items, game))
  }
  return {
    format: 'project-ultra.history/1',
    gameKey: current.gameKey,
    current: describe(current),
    editions,
  }
}

export function historyFiles(data) {
  const header = [
    '序号',
    '本版游戏',
    '本版引擎包',
    '旧版游戏',
    '旧版引擎包',
    '类别',
    '文件或分项',
    '同路径核对',
    '旧版同类同摘要的其他位置数（仅差异）',
    '其中一例',
    '本版 SHA-256',
    '旧版同路径 SHA-256',
  ]
  const rows = [header]
  data.editions.forEach((edition, n) => {
    for (const row of edition.rows)
      rows.push([
        n + 1,
        data.current.version,
        data.current.engine,
        edition.version,
        edition.engine,
        categories[row.category],
        row.path,
        verdict[row.state],
        row.matches,
        row.alsoAt ?? '',
        row.sha256 ?? '',
        row.previous ?? '',
      ])
  })
  return {
    'History.json': JSON.stringify(data, null, 2) + '\n',
    'History.csv': '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n',
  }
}
