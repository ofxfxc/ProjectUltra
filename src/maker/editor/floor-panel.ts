/** @file 地面面板。编辑条件只影响取景和按条件试玩，落盘时只写入普通地面数据。 */
import { scenery, districts } from '../project/atlas.ts'
import { castRules } from '../project/members.ts'
import { gardenKind, gardenSolids } from '../../kit/index.ts'
import {
  blankGround,
  cellAt,
  cols,
  composite,
  edges,
  patchKeys,
  sheet,
  type Plate,
  type Sheet,
} from '../project/ground.ts'
import { channels, writes } from '../project/signals.ts'
import { button, el, input, options, select, setText } from './dom.ts'
import { palette, previewCards } from './floor-palette.ts'
import { floorInput } from './floor-input.ts'
import { FloorBrush, type Tool } from './floor-brush.ts'
import { moonCourt, spareWire, fitsPier } from './court.ts'
import { tiledPanel } from './tiled-panel.ts'
import { sends } from './board.ts'
import type { Session } from './state.ts'

const layers = ['base', ...patchKeys] as const
const flags = ['grid', 'zones', 'actors', 'solid', 'routes'] as const

function title(s: Session, k: Sheet) {
  if (k === 'base') return s.tr('floor.base')
  if (k === 'done' || k === 'quiet' || k === 'safe') return s.tr(`spawn.${k}`)
  return s.tr('floor.when') + ' ' + k
}

export class FloorPanel {
  private readonly book: Session
  private readonly sync: () => void
  private readonly repaint: () => void
  private readonly stack: () => void
  private readonly tiled: () => void
  private cards = false

  constructor(s: Session) {
    this.book = s
    this.tiled = tiledPanel(s)
    this.stack = stackPanel(s)
    const tool = (name: Tool) => {
      s.board.floor.tool = name
      this.brush()
    }
    this.sync = palette(s, tool, (tile) => {
      s.board.floor.choose(tile)
      this.brush()
    })
    this.repaint = floorInput(s, {
      tool,
      select: () => this.brush(),
      notice: (value) => {
        el('floor-message').hidden = !value
      },
      probe: () => this.probe(),
    })
    button('floor-tab').onclick = () => {
      s.history.split()
      s.board.floor.editing = true
      s.refresh(false)
    }
    for (const id of ['moon', 'blank', 'pier'] as const) {
      const apply = () => this.start(id)
      button('floor-' + id).onclick = apply
      if (id !== 'pier') button('floor-new-' + id).onclick = apply
    }
    select('floor-layer').onchange = () => {
      s.board.floor.layer = select('floor-layer').value as Sheet
      s.refresh(false)
    }
    for (const flag of flags)
      input('floor-' + flag).onchange = () => {
        const floor = s.board.floor
        floor[flag] = input('floor-' + flag).checked
        if (flag === 'routes') return s.refresh(false)
        if (flag === 'solid' && floor.tool !== 'block' && floor.tool !== 'box' && floor.tool !== 'flood')
          floor.tool = 'paint'
        this.brush()
      }
    for (const key of ['channel', 'edge', 'write'] as const) {
      const node = select('floor-' + key)
      node.onchange = () => {
        s.board.floor.plate = { ...s.board.floor.plate, [key]: node.value }
      }
    }
  }
  private start(id: 'moon' | 'blank' | 'pier') {
    const s = this.book
    if (id === 'pier' && !fitsPier(s.page)) return
    const b = (s.board.floor = new FloorBrush())
    b.editing = true
    const channel = spareWire(s.draft)
    b.cursor = cellAt(s.page.map.spawn)
    if (channel && id === 'moon') b.plate = { channel, write: 'on', edge: 'enter' }
    el<HTMLDetailsElement>('floor-replace').open = false
    const before = s.draft
    s.editPage((d) => {
      if (id === 'pier') delete d.map.ground
      else d.map.ground = id === 'moon' ? moonCourt(d.map, channel) : blankGround()
    })
    if (before === s.draft) s.refresh(false)
  }

  private probe() {
    const { tr, board, page } = this.book,
      b = board.floor,
      cell = b.cursor,
      g = b.stroke?.preview ?? page.map.ground
    if (!g) return
    const id = composite(g, cell, b.active)
    const p = g.plates.find((p) => p.cell === cell)
    const bits = [
      (cell % cols) + ', ' + Math.floor(cell / cols),
      tr(`tile.${gardenKind(id)!}`),
      tr(gardenSolids.includes(id) ? 'piece.solid' : 'floor.free'),
    ]
    if (p) bits.push(describePlate(this.book, p))
    setText(el('floor-probe'), bits.join(' · '))
  }

  private brush() {
    const { board, tr } = this.book,
      b = board.floor
    this.sync()
    for (const k of flags) input('floor-' + k).checked = b[k]
    for (const k of ['channel', 'edge', 'write'] as const) select('floor-' + k).value = b.plate[k]
    el('floor-colors').hidden = b.tool === 'plate' || b.tool === 'lift'
    el('floor-readout').hidden = !b.routes
    el('floor-route-note').hidden = !b.routes
    el('floor-contacts').hidden = b.tool !== 'plate'
    setText(el('floor-name'), tr(`tile.${b.tile}`))
    const help =
      b.tool === 'plate'
        ? 'floor.plateHelp'
        : b.tool === 'lift'
          ? 'floor.liftHelp'
          : b.tool === 'block'
            ? 'floor.blockHelp'
            : b.layer !== 'base'
              ? 'floor.patch'
              : b.tool === 'erase'
                ? 'floor.baseErase'
                : 'floor.shift'
    setText(el('floor-note'), tr(help))
    el('floor-message').hidden = true
    this.probe()
    this.repaint()
  }

  draw() {
    const s = this.book,
      { tr, draft } = s,
      b = s.board.floor
    const g = s.page.map.ground
    el('floor-sheet').hidden = !b.editing
    button('floor-tab').setAttribute('aria-pressed', String(b.editing))
    if (!b.editing) return
    this.tiled()
    if (b.stroke && b.stroke.source !== s.page.map) b.stroke = undefined
    el('floor-intro').hidden = !!g
    el('floor-studio').hidden = !g
    const wire = spareWire(draft)
    setText(
      el(g ? 'floor-example-again' : 'floor-example'),
      wire ? tr('floor.when') + ' ' + wire + ' · ' + tr('floor.bridge') : tr('floor.full'),
    )
    if (!g) {
      b.layer = 'base'
      if (!this.cards) {
        previewCards()
        this.cards = true
      }
      return
    }
    button('floor-pier').disabled = !fitsPier(s.page)
    el('floor-outside').hidden = fitsPier(s.page)
    if (!fitsPier(s.page)) setText(el('floor-outside'), tr('floor.outside') + ' X 48–720 · Y 278–380')
    setText(el('floor-message'), tr('floor.skipped'))
    const layer = select('floor-layer')
    options(layer, layers, (_, i) => {
      const name = layers[i]
      const count = name !== 'base' ? g.layers[name]?.filter(Boolean).length : 0
      return title(s, name) + (count ? ' · ' + count : '')
    })
    layer.value = b.layer
    this.stack()
    options(select('floor-edge'), edges, (_, i) => tr(`floor.${edges[i]}`))
    options(select('floor-channel'), channels, (v) => v)
    options(select('floor-write'), writes, (_, i) => tr(`send.${writes[i]}`))
    setText(
      el('floor-edits'),
      b.layer === 'base'
        ? cols + ' × ' + g.base.length / cols
        : tr('floor.changed') + ' · ' + (sheet(g, b.layer)?.filter(Boolean).length ?? 0),
    )
    setText(el('floor-plates'), tr('floor.plates') + ' · ' + g.plates.length)
    const k = b.layer
    const missing =
      k !== 'base' &&
      k !== 'safe' &&
      k !== 'quiet' &&
      k !== 'done' &&
      !districts(draft).some(([, page]) => page.map.ground?.plates.some((p) => p.channel === k)) &&
      !scenery(draft).some((p) => sends(p) && p.channel === k) &&
      !castRules(draft).some((r) => r.send?.channel === k)
    el('floor-link').hidden = !missing
    if (missing) setText(el('floor-link'), k + ' · ' + tr('piece.noWire'))
    this.brush()
  }
}

export function describePlate(s: Session, p: Plate) {
  return s.tr(`floor.${p.edge}`) + ' → ' + p.channel + ' ' + s.tr(`send.${p.write}`)
}

/** @brief 叠看状态只属于取景器，不进剧本、历史和导出物。 */
function stackPanel(s: Session) {
  const choices = channels.map((key) => {
    const node = document.createElement('button')
    node.textContent = key
    node.dataset.lower = key
    node.onclick = () => {
      const pins = s.board.floor.lower
      if (pins.has(key)) pins.delete(key)
      else pins.add(key)
      s.refresh(false)
    }
    el('floor-lower').append(node)
    return { key, node }
  })
  button('floor-solo').onclick = () => {
    s.board.floor.lower.clear()
    s.refresh(false)
  }
  return () => {
    const b = s.board.floor,
      active = b.active
    el('floor-stack').hidden = b.layer === 'base' || b.layer === 'A'
    const on = []
    for (const { key, node } of choices) {
      node.disabled = layers.indexOf(key) >= layers.indexOf(b.layer)
      const show = !node.disabled && active.has(key)
      if (show) on.push(key)
      node.setAttribute('aria-pressed', String(show))
    }
    setText(el('floor-pinned'), on.length ? ' · ' + on.join(' + ') : '')
    button('floor-solo').disabled = b.lower.size === 0
  }
}
