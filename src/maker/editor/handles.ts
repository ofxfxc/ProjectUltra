/** @file 仅在地图编辑层显示物件的编号、激活范围、脚下碰撞和信号连接。 */
import { fixture, visibility } from '../project/fixtures.ts'
import { layers } from '../../player/index.ts'
import { covered } from './sensor.ts'
import { interactionPoint } from '../../engine/index.ts'
import type { Game } from '../../engine/index.ts'
import { drawFixture, frame, text, type Ink } from '../../kit/index.ts'
import { district } from '../project/atlas.ts'
import type { Draft } from '../project/draft.ts'
import { travelArea } from '../project/placement.ts'
import { footprint, type Piece } from '../project/pieces.ts'
import { showLanding } from './landing-panel.ts'
import { link, type Board } from './board.ts'

function guide(c: Ink, p: Piece, q: Piece, channel: string) {
  const x = (p.x + q.x) / 2,
    y = (p.y + q.y) / 2 - 18
  c.beginPath()
  c.moveTo(p.x, p.y - 16)
  c.lineTo(q.x, q.y - 16)
  c.lineWidth = 4
  c.strokeStyle = '#111124b3'
  c.stroke()
  c.lineWidth = 2
  c.setLineDash([5, 5])
  c.strokeStyle = '#ffcc70'
  c.stroke()
  c.setLineDash([])
  if (Math.abs(q.x - p.x) > 78) {
    frame(c, x - 9, y - 10, 18, 20, '#ffd576', '#1c1731', 1)
    text(c, channel, x, y, 15, '#ffdf6a')
  }
}

function badge(c: Ink, p: Piece, index: number, selected: boolean, visible: boolean) {
  const color = selected ? '#79fff0' : visible ? '#fff7dc' : '#a49ccd'
  const near =
    selected &&
    p.act !== 'idle' &&
    p.sensor !== 'event' &&
    p.useOffset &&
    Math.abs(p.useOffset.x) < 22 &&
    Math.abs(p.useOffset.y - 23) < 19
  const x = p.x + (near ? (p.x > 716 ? -25 : 25) : 0),
    y = p.y
  c.fillStyle = color
  c.fillRect(x - 1, y + 5, 2, 9)
  frame(c, x - 13, y + 12, 26, 23, selected ? 'white' : color, selected ? color : '#141329', 2)
  text(c, String(index + 1), x, y + 24, 16, selected ? '#08091b' : color)
}

function bounds(c: Ink, p: Piece, blocked: boolean) {
  const { x, y, w, h } = footprint(p)
  if (p.act !== 'idle' && p.sensor !== 'event') {
    const at = interactionPoint(p)
    const accent = blocked ? '#ff7799' : '#83ffee'
    if (p.useOffset) {
      c.beginPath()
      c.moveTo(p.x, p.y)
      c.lineTo(at.x, at.y)
      c.lineWidth = 2
      c.strokeStyle = accent
      c.setLineDash([2, 3])
      c.stroke()
    }
    c.beginPath()
    c.arc(at.x, at.y, p.reach, 0, Math.PI * 2)
    c.setLineDash(p.sensor === 'touch' ? [3, 4] : [9, 5])
    c.strokeStyle = accent
    c.lineWidth = 2
    c.stroke()
    c.setLineDash([])
  }
  c.lineWidth = 4
  c.strokeStyle = '#0c0c1e'
  c.strokeRect(p.x + x, p.y + y, w, h)
  if (!p.solid) c.setLineDash([5, 3])
  c.lineWidth = 2
  c.strokeStyle = p.solid ? '#ffbb6a' : '#75fff0'
  c.strokeRect(p.x + x, p.y + y, w, h)
  c.setLineDash([])
  if (p.act !== 'idle' && p.sensor !== 'event' && (p.useOffset || blocked)) {
    const { x, y } = interactionPoint(p)
    c.save()
    c.translate(x, y)
    if (blocked) c.rotate(Math.PI / 4)
    c.fillStyle = '#0c0c1e'
    c.fillRect(-8, -3, 16, 6)
    c.fillRect(-3, -8, 6, 16)
    c.fillStyle = blocked ? '#ff7799' : '#83ffee'
    c.fillRect(-7, -1, 14, 2)
    c.fillRect(-1, -7, 2, 14)
    c.restore()
  }
}

/** @brief 隐藏物以半透明轮廓留在编辑层，试玩时不起作用。信号线只展开当前选择。 */
export function drawBoard(c: Ink, game: Game, d: Draft, board: Board, t: number) {
  const w = game.world
  const page = district(d, board.room) ?? d
  const pieces = (page.pieces ?? []).map(board.display)
  const visible = new Set(w.npcs.map((n) => n.id))
  const focus = board.selected(page)
  const chosen = pieces.find((p) => p.id === focus?.id)
  for (const p of pieces)
    if (p.pin && board.roots.has(p.pin.to) && w.allows(visibility(p))) visible.add(p.id)
  c.save()
  c.strokeStyle = '#edf0ff88'
  c.lineWidth = 2
  c.setLineDash([4, 6])
  const area = travelArea(page.map)
  c.strokeRect(area.x, area.y, area.w, area.h)
  c.setLineDash([])
  for (const p of pieces)
    if (!visible.has(p.id)) {
      c.save()
      c.globalAlpha = chosen === p ? 0.6 : 0.36
      layers.npc.draw(game.events, { game, c, time: t, npc: fixture(p) }, () =>
        drawFixture(c, p.icon, p.x, p.y, t),
      )
      c.restore()
    }
  if (chosen) {
    for (const other of pieces) {
      const channel = link(chosen, other) ?? link(other, chosen)
      if (channel) guide(c, chosen, other, channel)
    }
    if (chosen.pin) {
      const host = board.roots.get(chosen.pin.to)
      if (host) {
        c.strokeStyle = '#95efca'
        c.lineWidth = 2
        c.setLineDash([4, 4])
        c.beginPath()
        c.moveTo(host.x, host.y)
        c.lineTo(chosen.x, chosen.y)
        c.stroke()
        c.setLineDash([])
      }
    } else bounds(c, chosen, covered(page.map, chosen, board))
  }
  for (const [i, p] of pieces.entries()) if (chosen !== p) badge(c, p, i, false, visible.has(p.id))
  if (chosen) {
    badge(c, chosen, pieces.indexOf(chosen), true, visible.has(chosen.id))
    showLanding(c, w, chosen, visible.has(chosen.id), d.locale)
  }
  c.restore()
}
