/** @file 通过稳定编号选择地图。缩略图不创建虚拟世界，不会触发剧情、拾取或存档。 */
import { wireCount } from './wiring/panel.ts'
import { gardenKind, gardenSolids } from '../../kit/index.ts'
import { districts, maxRooms, nameOfRoom, roomTitleLimit, type District } from '../project/atlas.ts'
import { facings, homeId } from '../project/route.ts'
import { maxPieces } from '../project/pieces.ts'
import { addRoom, eraseRoom, network, setGuide, type BuildRoom } from './rooms.ts'
import { roomOptions } from './room-options.ts'
import { motionPanel } from './motion/panel.ts'
import { logicPanel } from './logic/panel.ts'
import { lensPanel } from './lens/panel.ts'
import { climatePanel } from './climate-panel.ts'
import { button, el, input, select, setText } from './dom.ts'
import type { Session } from './state.ts'

const tones: Record<string, string> = {
  deep: '#0d142c',
  pool: '#255394',
  bloom: '#a46398',
  grass: '#42766e',
  slate: '#403d67',
  wood: '#995542',
  light: '#f5ca65',
  brass: '#b47b49',
  rail: '#622f4e',
  star: '#fcdaa5',
}
/** @brief 每幅图只取底层、队伍入口和物件，缩放到逻辑画布的八分之一。 */
function thumbnail({ map, pieces }: District) {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 54
  canvas.setAttribute('aria-hidden', 'true')
  const c = canvas.getContext('2d')!
  const { ground, spawn } = map
  if (ground) {
    for (const [i, v] of ground.base.entries()) {
      c.fillStyle = tones[gardenKind(v) ?? ''] ?? (gardenSolids.includes(v) ? '#242544' : '#766080')
      c.fillRect((i % 32) * 3, Math.floor(i / 32) * 3, 3, 3)
    }
  } else {
    c.fillStyle = '#172755'
    c.fillRect(0, 0, 96, 54)
    c.fillStyle = '#406695'
    c.fillRect(0, 20, 96, 34)
    c.fillStyle = '#955841'
    c.fillRect(3, 33, 90, 16)
    c.fillStyle = '#c49967'
    c.fillRect(3, 33, 90, 1)
  }
  for (const p of pieces ?? []) {
    c.fillStyle = p.act === 'door' ? '#ffe45c' : p.act === 'save' ? '#f6f7ff' : '#18132f'
    const edge = p.act === 'door' ? 2 : 1
    c.fillRect(Math.round(p.x / 8) - edge, Math.round(p.y / 8) - 2 * edge, edge * 2 + 1, edge * 2 + 1)
  }
  c.fillStyle = '#63ffe1'
  c.fillRect(Math.round(spawn.x / 8) - 1, Math.round(spawn.y / 8) - 2, 3, 3)
  return canvas
}

export function roomNames(s: Session): [string, string][] {
  return districts(s.draft).map(([id], i) => [id, i + 1 + ' · ' + nameOfRoom(s.draft, id)])
}
function drawDirectory(s: Session, container: HTMLElement) {
  const { draft, board, tr } = s
  const { forward, back, links } = network(draft)
  const scrolled = container.scrollTop
  const focused = container.contains(document.activeElement)
  container.replaceChildren(
    ...districts(draft).map(([id, page], i) => {
      const item = document.createElement('button')
      item.dataset.room = id
      item.setAttribute('aria-current', String(id === board.room))
      item.onclick = () => s.focusRoom(id)
      const name = document.createElement('strong'),
        note = document.createElement('small')
      name.textContent = i + 1 + ' · ' + nameOfRoom(draft, id)
      const list = links.filter((e) => e.from === id)
      const remarks = []
      if (id === homeId) remarks.push(tr('room.home'))
      if (!forward.has(id)) remarks.push(tr('room.unreached'))
      else if (!back.has(id)) remarks.push(tr('room.oneway'))
      const unlinked = page.pieces?.some((p) => p.act === 'door' && !p.route)
      if (unlinked) remarks.push(tr('room.disconnected'))
      if (unlinked || !forward.has(id) || !back.has(id)) note.className = 'concern'
      const numbers = districts(draft).map(([key]) => key)
      if (list.length)
        remarks.push(
          '→ ' + Array.from(new Set(list.map((e) => numbers.indexOf(e.route.to) + 1))).join(', '),
        )
      else remarks.push(tr('room.door') + ' 0')
      note.textContent = remarks.join(' · ')
      item.append(thumbnail(page), name, note)
      return item
    }),
  )
  container.scrollTop = scrolled
  if (focused)
    container.querySelector<HTMLButtonElement>('[aria-current=true]')?.focus({ preventScroll: true })
}

/** @brief 建立地图册。对历史的修改在同一笔事务内完成，出错时仍保留原房间和图集。 */
export function roomPanel(s: Session) {
  const list = select('room-list'),
    place = input('room-place'),
    guide = input('room-guide')
  const notice = el('room-notice'),
    tools = el('room-tools'),
    more = button('room-more')
  const grid = el('room-grid')
  const climate = climatePanel(s)
  const lens = lensPanel(s)
  const logic = logicPanel(s)
  const motion = motionPanel(s)
  let last = s.draft,
    lastId = ''
  function message(key: 'room.noSpot' | 'room.failed' | 'room.full') {
    notice.hidden = false
    setText(notice, s.tr(key))
  }
  function update() {
    const d = s.draft,
      page = s.page,
      id = s.board.room,
      tag = d.locale
    const count = 1 + (d.rooms?.length ?? 0)
    const full = (page.pieces?.length ?? 0) >= maxPieces
    const atLimit = count >= maxRooms
    button('room-add').disabled = atLimit || full
    roomOptions(list, roomNames(s), id)
    if (d !== last || id !== lastId) notice.hidden = true
    if (tools.hidden) return
    climate()
    lens()
    logic()
    motion()
    wireCount(s)
    setText(el('room-title'), s.tr('room.place') + ' · ' + tag)
    setText(el('room-hint'), count + ' / ' + maxRooms + ' · ' + s.tr(full ? 'room.full' : 'room.hint'))
    if (place.value !== (page.place?.[tag] ?? '')) place.value = page.place?.[tag] ?? ''
    place.lang = tag
    place.placeholder = id === homeId ? d.lines[tag].title : id
    roomOptions(
      select('room-facing'),
      [['', s.tr('room.auto')], ...facings.map((v): [string, string] => [v, s.tr(`door.${v}`)])],
      page.map.facing ?? '',
    )
    guide.checked = page.map.guide !== false
    button('room-blank').disabled = button('room-copy').disabled = atLimit
    button('room-remove').disabled = id === homeId
    if (d !== last || id !== lastId) drawDirectory(s, grid)
    last = d
    lastId = id
  }
  function build(kind: BuildRoom) {
    let id: string | undefined
    try {
      s.edit((d) => {
        id = addRoom(d, s.board.room, kind, s.board.followers)
      })
    } catch {
      return message('room.failed')
    }
    if (!id) return message('room.full')
    s.focusRoom(
      id,
      kind === 'pair' ? s.draft.rooms?.find((r) => r.id === id)?.pieces?.[0]?.id : undefined,
    )
  }
  list.onchange = () => s.focusRoom(list.value)
  more.onclick = () => {
    tools.hidden = !tools.hidden
    more.setAttribute('aria-expanded', String(!tools.hidden))
    update()
  }
  place.maxLength = roomTitleLimit
  place.oninput = () =>
    s.editPage((page) => {
      const label = { 'zh-CN': '', en: '', ja: '', ...page.place, [s.draft.locale]: place.value }
      if (Object.values(label).some(Boolean)) page.place = label
      else delete page.place
    }, 'room-place')
  place.onblur = () => s.history.split()
  const facing = select('room-facing')
  facing.onchange = () =>
    s.editPage(({ map }) => {
      if (facing.value) map.facing = facing.value as typeof map.facing
      else delete map.facing
    })
  guide.onchange = () => {
    let ok = false
    s.editPage((p) => {
      ok = setGuide(p, guide.checked)
    })
    if (!ok) {
      guide.checked = false
      message('room.noSpot')
    }
  }
  button('room-add').onclick = () => build('pair')
  button('room-copy').onclick = () => build('copy')
  button('room-blank').onclick = () => build('blank')
  button('room-remove').onclick = () => {
    const id = s.board.room
    if (id !== homeId) s.edit((d) => eraseRoom(d, id))
  }
  return update
}
