/** @file Tiled 交换只发送本地生成的图集和地图。导入单个 JSON 文件时不访问其图片或脚本。 */
import { maxRooms } from '../project/atlas.ts'
import { tiledArchive } from './tiled-pack.ts'
import { atlasPages } from './tiled-world.ts'
import { applyMaps, checkMaps, WorldFormatError } from './tiled-import.ts'
import { drawGardenTile, gardenTiles, gardenSize as tile } from '../../kit/index.ts'
import { clearFloor } from '../project/placement.ts'
import { cellAt } from '../project/ground.ts'
import { FloorBrush } from './floor-brush.ts'
import { button, el, input, setText } from './dom.ts'
import { send } from './download.ts'
import { atlasColumns, FloorFormatError, fromTiled } from './tiled-floor.ts'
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

/** @brief 异步读取期间允许改稿，只有当前房间、画面和整份剧本未改变时才提交。 */
export function tiledPanel(s: Session) {
  const status = el('tmj-result'),
    locate = button('tmj-locate')
  function clear() {
    locate.hidden = true
    locate.onclick = null
    status.hidden = true
  }
  let busy = false,
    source = s.draft,
    id = s.board.room
  function notice(key: Label, location = '', error = false) {
    clear()
    source = s.draft
    id = s.board.room
    status.hidden = false
    status.toggleAttribute('data-error', error)
    setText(status, s.tr(key) + (location ? ' · ' + location : ''))
  }
  function sync() {
    const n = atlasPages(s.draft).length
    setText(
      el('tmj-total'),
      s.tr('tmj.worldTitle') + ' · ' + n + ' / ' + (1 + (s.draft.rooms?.length ?? 0)),
    )
    button('tmj-export').disabled = busy || !s.page.map.ground
    button('tmj-import').disabled = busy
    button('tmj-world').disabled = busy || !n
    button('tmj-load-maps').disabled = busy || !n
    if (!busy && (source !== s.draft || id !== s.board.room)) clear()
  }
  function bind(all: boolean) {
    const picker = input(all ? 'tmj-files' : 'tmj-picker')
    const load = button(all ? 'tmj-load-maps' : 'tmj-import')
    const save = button(all ? 'tmj-world' : 'tmj-export')
    save.onclick = async () => {
      const data = all ? s.draft : s.page.map.ground
      if (!data || busy) return
      const suffix = all ? '-World' : s.board.room === 'pier' ? '' : '-' + s.board.room
      const name = s.draft.id + suffix + '-Tiled.zip'
      busy = true
      sync()
      notice('tmj.saving')
      try {
        send(name, tiledArchive(data, await sheet()), 'application/zip')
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
      const files = Array.from(picker.files ?? [])
      if (busy || !files.length) return
      if (files.length > (all ? maxRooms : 1)) return notice('tmj.batch', '', true)
      if (files.some((f) => f.size >= (all ? 1024 : 512) * 1024))
        return notice(all ? 'tmj.worldSize' : 'tmj.size', '', true)
      const draft = s.draft,
        selected = s.board.room
      busy = true
      sync()
      notice('tmj.loading')
      try {
        const inputs = await Promise.all(files.map(async (file) => JSON.parse(await file.text())))
        const group = all ? await checkMaps(draft, inputs) : undefined
        const ground = all ? undefined : await fromTiled(inputs[0])
        if (
          s.draft !== draft ||
          s.board.room !== selected ||
          s.pane !== 'map' ||
          !s.board.floor.editing ||
          document.body.hasAttribute('data-live')
        )
          return notice('tmj.busy', '', true)
        if (ground && !clearFloor({ ...s.page.map, ground })) return notice('tmj.conflict', '', true)
        const brush = (s.board.floor = new FloorBrush())
        brush.editing = true
        brush.cursor = cellAt(group?.find((r) => r.id === selected)?.map.spawn ?? s.page.map.spawn)
        if (group) s.edit((d) => applyMaps(d, group))
        else if (ground)
          s.editPage((d) => {
            d.map.ground = ground
          })
        if (s.draft === draft) s.refresh(false)
        notice(all ? 'tmj.imported' : 'tmj.done', group ? String(group.length) : '')
      } catch (e) {
        if (s.draft !== draft || s.board.room !== selected) return notice('tmj.busy', '', true)
        if (e instanceof WorldFormatError && e.focus) {
          const { id, actor, object } = e.focus
          notice('tmj.collision', e.location, true)
          locate.hidden = false
          locate.onclick = () => {
            clear()
            if (s.draft !== draft || !s.focusRoom(id, object)) return
            if (object) el('piece-list').focus()
            else if (actor) {
              s.target = actor
              s.board.floor.cursor = cellAt(s.page.map[actor])
              s.refresh(true)
              el('game').focus()
            }
          }
        } else if (e instanceof FloorFormatError || e instanceof WorldFormatError)
          notice(`tmj.${e.key}`, e.location, true)
        else notice('tmj.format', '', true)
      } finally {
        busy = false
        sync()
      }
    }
  }
  bind(false)
  bind(true)
  return sync
}
