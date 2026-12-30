/** @file Tiled 交换只发送本地生成的图集和地图。导入单个 JSON 文件时不访问其图片或脚本。 */
import { strToU8, zipSync } from 'fflate'
import { drawGardenTile, gardenTiles, gardenSize as tile } from '../../kit/index.ts'
import { clearFloor } from '../project/placement.ts'
import { cellAt, type Ground } from '../project/ground.ts'
import { FloorBrush } from './floor-brush.ts'
import { button, el, input, setText } from './dom.ts'
import { send } from './download.ts'
import { tiledLabels } from './tiled-labels.ts'
import { atlasColumns, FloorFormatError, fromTiled, toTiled } from './tiled-floor.ts'
import type { Session } from './state.ts'
import type { Label } from './labels.ts'

async function sheet() {
  const page = document.createElement('canvas')
  page.width = atlasColumns * tile
  page.height = ((gardenTiles.length * 2) / atlasColumns) * tile
  const c = page.getContext('2d')!
  for (const [i, kind] of gardenTiles.entries()) {
    const x = (i % atlasColumns) * tile,
      y = Math.floor(i / atlasColumns) * tile
    drawGardenTile(c, kind, x, y, { variant: 2, edges: 15 })
    const blockY = y + page.height / 2
    drawGardenTile(c, kind, x, blockY, { variant: 2, edges: 15 })
    c.fillStyle = '#190d26'
    c.fillRect(x + 11, blockY + 16, 13, 8)
    c.fillStyle = '#ff697d'
    c.fillRect(x + 13, blockY + 18, 9, 4)
  }
  const image = await new Promise<Blob>((resolve, reject) =>
    page.toBlob((blob) => (blob ? resolve(blob) : reject(Error('PNG')))),
  )
  return new Uint8Array(await image.arrayBuffer())
}

/** @brief 压缩包可以复制给其他作者。只带地面数据、图集和三语用法，不带剧情和插件。 */
async function pack(ground: Ground) {
  const help = ['简体中文', 'English', '日本語'].map((lang, i) =>
    [
      lang,
      tiledLabels['tmj.howTiles'][i],
      tiledLabels['tmj.howLayers'][i],
      tiledLabels['tmj.howPlates'][i],
    ].join('\n\n'),
  )
  const bytes = zipSync(
    {
      'ground.tmj': strToU8(JSON.stringify(toTiled(ground), null, 2) + '\n'),
      'garden.png': await sheet(),
      'README.txt': strToU8('ProjectUltra · Tiled\n\n' + help.join('\n\n----\n\n') + '\n'),
    },
    { level: 4, mtime: new Date(2000, 0, 1) },
  )
  return new Uint8Array(bytes).buffer
}

/** @brief 文件异步解码完成时仍是同一份草稿才提交。任意错误都保留原地面。 */
export function tiledPanel(s: Session) {
  const picker = input('tmj-picker')
  const save = button('tmj-export'),
    load = button('tmj-import'),
    status = el('tmj-result')
  let busy = false
  let source = s.page
  function notice(key: Label, location = '', error = false) {
    source = s.page
    status.hidden = false
    status.toggleAttribute('data-error', error)
    setText(status, s.tr(key) + (location ? ' · ' + location : ''))
  }
  function sync() {
    save.disabled = busy || !s.page.map.ground
    load.disabled = busy
    if (source !== s.page && !busy) status.hidden = true
  }
  save.onclick = async () => {
    const d = s.page
    if (!d.map.ground || busy) return
    busy = true
    sync()
    notice('tmj.saving')
    try {
      send(
        s.draft.id + (s.board.room === 'pier' ? '' : '-' + s.board.room) + '-Tiled.zip',
        await pack(d.map.ground),
        'application/zip',
      )
      status.hidden = true
    } catch {
      notice('tmj.failed', '', true)
    } finally {
      busy = false
      sync()
    }
  }
  load.onclick = () => {
    picker.value = ''
    picker.click()
  }
  picker.onchange = async () => {
    const file = picker.files?.[0]
    if (!file || busy) return
    if (file.size >= 512 * 1024) return notice('tmj.size', '', true)
    const draft = s.page
    busy = true
    sync()
    notice('tmj.loading')
    try {
      const ground = await fromTiled(JSON.parse(await file.text()))
      if (
        s.page !== draft ||
        s.pane !== 'map' ||
        !s.board.floor.editing ||
        document.body.hasAttribute('data-live')
      )
        return notice('tmj.busy', '', true)
      if (!clearFloor({ ...draft.map, ground })) return notice('tmj.conflict', '', true)
      const brush = (s.board.floor = new FloorBrush())
      brush.editing = true
      brush.cursor = cellAt(draft.map.spawn)
      s.editPage((d) => {
        d.map.ground = ground
      })
      if (s.page === draft) s.refresh(false)
      notice('tmj.done')
    } catch (e) {
      if (e instanceof FloorFormatError) notice(`tmj.${e.key}`, e.location, true)
      else notice('tmj.format', '', true)
    } finally {
      busy = false
      sync()
    }
  }
  return sync
}
