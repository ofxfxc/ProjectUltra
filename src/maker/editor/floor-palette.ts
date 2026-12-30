/** @file 从同一套游戏画笔生成地面缩略图和工具图标。 */
import { drawGarden, drawGardenTile, gardenKind, gardenTiles, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows } from '../project/ground.ts'
import { originalMap } from '../project/placement.ts'
import { moonCourt } from './court.ts'
import { tools, type Tool } from './floor-brush.ts'
import { el, hint, setText } from './dom.ts'
import type { Session } from './state.ts'

const shapes: Record<Tool, string> = {
  paint: 'M4 15 15 4 20 9 9 20H4ZM13 6L18 11M4 15L9 20',
  box: 'M4 4H20V20H4ZM7 7V17M11 7V17M15 7V17',
  flood: 'M3 13 12 4 20 12 11 21ZM3 13H19M4 3L12 11M21 16Q17 21 21 21Q24 21 21 16Z',
  sample: 'M4 20 6 15 15 6 18 9 9 18ZM12 4L20 12M16 7L20 3 21 4 17 8',
  erase: 'M3 14 14 3 21 10 11 20 9 20ZM8 9 15 16M10 20H21',
  block: 'M3 5H21V19H3ZM3 12H21M9 5V12M15 12V19',
  plate: 'M2 15 12 10 22 15 12 20ZM2 15V18L12 23 22 18V15M12 1V10M8 6L12 10 16 6',
  lift: 'M2 15 12 10 22 15 12 20ZM2 15V18L12 23 22 18V15M9 1L15 7M15 1L9 7',
}

/** @brief 用户进入地面页后才生成底图缩略图。 */
export function previewCards() {
  for (const key of ['moon', 'blank']) {
    const canvas = el('floor-' + key).querySelector('canvas')!
    const g = key === 'moon' ? moonCourt(originalMap(), 'H') : blankGround()
    const source = document.createElement('canvas')
    source.width = 768
    source.height = 432
    drawGarden(
      source.getContext('2d')!,
      (x, y) =>
        x >= 0 && x < cols && y >= 0 && y < rows ? gardenKind(g.base[y * cols + x]) : undefined,
      0,
    )
    const c = canvas.getContext('2d')!
    c.imageSmoothingEnabled = false
    c.drawImage(source, 0, 0, canvas.width, canvas.height)
  }
}

export function palette(s: Session, tool: (id: Tool) => void, choose: (id: GardenTile) => void) {
  const buttons = tools.map((id) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const path = document.createElementNS(svg.namespaceURI, 'path')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    path.setAttribute('d', shapes[id])
    svg.append(path)
    const b = document.createElement('button')
    b.dataset.tool = id
    const label = document.createElement('span')
    b.append(svg, label)
    b.onclick = () => tool(id)
    el('floor-tools').append(b)
    return { id, b, label }
  })
  const inks = gardenTiles.map((tile) => {
    const b = document.createElement('button')
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 24
    canvas.setAttribute('aria-hidden', 'true')
    drawGardenTile(canvas.getContext('2d')!, tile, 0, 0, { variant: 2, edges: 15 })
    b.append(canvas)
    b.dataset.tile = tile
    b.onclick = () => choose(tile)
    el('floor-palette').append(b)
    return { b, tile }
  })
  return () => {
    const { tr, board } = s
    const floor = board.floor
    for (const [i, { id, b, label }] of buttons.entries()) {
      const name = tr(`floor.${id}`)
      setText(label, name)
      b.title = name + ' · ' + (i + 1)
      b.setAttribute('aria-pressed', String(id === floor.tool))
    }
    for (const { b, tile } of inks) {
      hint(b, tr(`tile.${tile}`))
      b.setAttribute('aria-pressed', String(tile === floor.tile))
    }
  }
}
