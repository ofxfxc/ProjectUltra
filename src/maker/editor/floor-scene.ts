/** @file 地面取景。把角色栅格化一次，拖动时只重新合成画笔、角色层与编辑标记。 */
import type { Game } from '../../engine/index.ts'
import {
  drawGarden,
  gardenKind,
  gardenSolids,
  gardenSize as unit,
  text,
  frame,
  type Ink,
} from '../../kit/index.ts'
import { FloorRoutes, drawRoute } from './floor-route.ts'
import { el, setText } from './dom.ts'
import { translator } from './labels.ts'
import { drawPeople } from '../project/map.ts'
import { cols, rows, size, composite, type Ground } from '../project/ground.ts'
import { travelArea } from '../project/placement.ts'
import type { District } from '../project/atlas.ts'
import type { Draft } from '../project/draft.ts'
import type { FloorBrush } from './floor-brush.ts'

type Surface = {
  routes?: FloorRoutes
  draft: Draft
  page: District
  cast: HTMLCanvasElement
  floor: FloorBrush
}
const scenes = new WeakMap<HTMLCanvasElement, Surface>()
const xAt = (i: number) => (i % cols) * unit
const yAt = (i: number) => Math.floor(i / cols) * unit

function markers(c: Ink, g: Ground, d: District, b: FloorBrush, values: readonly number[]) {
  if (b.zones || b.tool === 'block') {
    for (let i = 0; i < size; i++)
      if (gardenSolids.includes(values[i])) {
        const x = xAt(i),
          y = yAt(i)
        c.fillStyle = '#dc375c55'
        c.fillRect(x + 1, y + 1, unit - 1, unit - 1)
        c.fillStyle = '#ffb399'
        c.fillRect(x + 8, y + 11, 9, 3)
      }
    const a = travelArea(d.map)
    c.strokeStyle = '#ffde9f'
    c.lineWidth = 2
    c.setLineDash([4, 6])
    c.strokeRect(a.x, a.y, a.w, a.h)
    c.setLineDash([])
  }
  if (b.grid) {
    for (let x = 1; x < cols; x++) {
      c.fillStyle = x % 4 ? '#b7ddff29' : '#b7ddff54'
      c.fillRect(x * unit, 0, 1, rows * unit)
    }
    for (let y = 1; y < rows; y++) {
      c.fillStyle = y % 4 ? '#b7ddff29' : '#b7ddff54'
      c.fillRect(0, y * unit, cols * unit, 1)
    }
    if (b.layer !== 'base') {
      const patch = g.layers[b.layer]
      if (patch)
        for (let i = 0; i < size; i++)
          if (patch[i]) {
            c.fillStyle = '#0b223a'
            c.fillRect(xAt(i) + 1, yAt(i) + 1, 7, 7)
            c.fillStyle = '#76ffdd'
            c.fillRect(xAt(i) + 2, yAt(i) + 2, 5, 5)
          }
    }
  }
  for (const p of g.plates) {
    const x = xAt(p.cell) + unit / 2,
      y = yAt(p.cell) + unit / 2
    const color = p.edge === 'enter' ? '#ffe182' : '#f5aaea'
    frame(c, x - 9, y - 10, 18, 20, color, '#100e22', 2)
    text(c, p.channel, x, y, 16, color)
  }
  if (b.stroke?.skipped.size)
    for (const cell of b.stroke.skipped) {
      c.fillStyle = '#ff424499'
      c.fillRect(xAt(cell), yAt(cell), unit, unit)
    }
  const x = xAt(b.cursor),
    y = yAt(b.cursor)
  c.lineWidth = 4
  c.strokeStyle = '#040824'
  c.strokeRect(x + 2, y + 2, unit - 4, unit - 4)
  c.lineWidth = 2
  c.strokeStyle = b.solid && b.tool !== 'sample' ? '#ffbd80' : '#92ffef'
  c.strokeRect(x + 2, y + 2, unit - 4, unit - 4)
}

/** @brief 取景在浏览器中即时预览，不跑游戏逻辑，不产生剧情事件或存档。 */
export function repaintFloor(canvas: HTMLCanvasElement, draft: Draft, b: FloorBrush) {
  const view = scenes.get(canvas)
  if (!view || view.draft !== draft || view.floor !== b) return
  const g = b.stroke?.preview ?? view.page.map.ground
  if (!g) return
  const c = canvas.getContext('2d')!
  c.save()
  try {
    const { x, y, scale } = b.camera
    c.setTransform(scale, 0, 0, scale, -x * scale, -y * scale)
    c.imageSmoothingEnabled = false
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    const active = b.active
    const values = b.layer === 'base' ? g.base : g.base.map((_, cell) => composite(g, cell, active))
    drawGarden(
      c,
      (x, y) =>
        x >= 0 && x < cols && y >= 0 && y < rows ? gardenKind(values[y * cols + x]) : undefined,
      0,
    )
    if (b.actors) c.drawImage(view.cast, 0, 0)
    if (b.routes && view.routes) {
      const tr = translator(draft.locale),
        preview = view.routes
      const state = b.stroke ? 'updating' : preview.cells[b.cursor]
      if (!b.stroke) drawRoute(c, preview, b.cursor)
      const output = el('floor-readout')
      output.dataset.route = state
      setText(
        output,
        tr(`floor.${state}`) + (state === 'path' ? ' · ' + Math.round(preview.length) + ' px' : ''),
      )
    }
    markers(c, g, view.page, b, values)
  } finally {
    c.restore()
  }
}

/** @brief 只缓存像素和当前草稿，不持有播放器、场景订阅或存档对象。 */
export function floorScene(
  canvas: HTMLCanvasElement,
  game: Game,
  draft: Draft,
  floor: FloorBrush,
  page: District = draft,
) {
  let cast = scenes.get(canvas)?.cast
  if (!cast) {
    cast = document.createElement('canvas')
    cast.width = cols * unit
    cast.height = rows * unit
  }
  const c = cast.getContext('2d')!
  c.clearRect(0, 0, cast.width, cast.height)
  c.save()
  try {
    c.imageSmoothingEnabled = false
    drawPeople(c, game, 0)
  } finally {
    c.restore()
  }
  scenes.set(canvas, {
    draft,
    page,
    cast,
    floor,
    routes: floor.routes ? new FloorRoutes(game.world) : undefined,
  })
  repaintFloor(canvas, draft, floor)
}
