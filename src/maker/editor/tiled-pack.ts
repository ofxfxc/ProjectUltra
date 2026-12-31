/** @file 单间与整本地图使用同一画笔图集。只输出地面和布局，永远不写玩家进度或外部脚本。 */
import { strToU8, zipSync } from 'fflate'
import type { Ground } from '../project/ground.ts'
import type { Draft } from '../project/draft.ts'
import { tiledLabels } from './tiled-labels.ts'
import { toTiled } from './tiled-floor.ts'
import { atlasPages, tiledWorld, toWorldMap } from './tiled-world.ts'

const bytes = (v: unknown) => strToU8(JSON.stringify(v, null, 2) + '\n')
/** @brief 按稳定房间编号命名，避免标题中的标点被文件系统解释。 */
export function tiledArchive(project: Draft | Ground, png: Uint8Array) {
  const files: Record<string, Uint8Array> = Object.create(null)
  const all = 'map' in project
  const help = ['简体中文', 'English', '日本語'].map((lang, i) =>
    [
      lang,
      ...(all
        ? [
            tiledLabels['tmj.worldTip'][i],
            tiledLabels['tmj.worldNote'][i],
            tiledLabels['tmj.pathNote'][i],
          ]
        : []),
      tiledLabels['tmj.howTiles'][i],
      tiledLabels['tmj.howLayers'][i],
      tiledLabels['tmj.howPlates'][i],
    ].join('\n\n'),
  )
  if (all) {
    const pages = atlasPages(project)
    if (!pages.length) throw RangeError('map.ground')
    files['atlas.world'] = bytes(tiledWorld(project))
    for (const [id, page] of pages) files[id + '.tmj'] = bytes(toWorldMap(project, id, page))
  } else files['ground.tmj'] = bytes(toTiled(project))
  files['garden.png'] = png
  files['README.txt'] = strToU8('ProjectUltra · Tiled\n\n' + help.join('\n\n----\n\n') + '\n')
  return new Uint8Array(zipSync(files, { level: 4, mtime: new Date(2000, 0, 1) })).buffer
}
