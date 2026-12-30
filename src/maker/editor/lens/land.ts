/** @file 每个房间的材质、地形开孔与厚度。面板只修改镜头草稿。 */
import { gardenTiles, drawGardenTile, type GardenTile } from '../../../kit/index.ts'
import { heightRange, thicknessRange } from '../../project/lens/model.ts'
import { el, input, select, options, hint } from '../dom.ts'
import type { Session } from '../state.ts'
import type { LensBook } from './book.ts'
import { numberField } from './numeric.ts'

export function scenery(s: Session, b: LensBook, refresh: () => void) {
  const tile = select('lens-tile'),
    pixel = select('lens-pixel')
  options(tile, gardenTiles, (_, i) => s.tr(`tile.${gardenTiles[i]}`))
  tile.value = 'wall'
  tile.onchange = () => {
    b.split()
    draw()
  }
  const height = numberField(input('lens-height'), b, (v, id) => {
    const k = tile.value as GardenTile
    b.edit(
      (_, plan) => {
        if (v) plan.relief[k] = v
        else delete plan.relief[k]
      },
      id + '-' + k,
    )
    refresh()
  })
  const cut = input('lens-cutout')
  cut.onchange = () => {
    const k = tile.value as GardenTile
    b.edit((_, plan) => {
      const holes = new Set(plan.cutout ?? [])
      if (cut.checked) holes.add(k)
      else holes.delete(k)
      plan.cutout = gardenTiles.filter((id) => holes.has(id))
    })
    refresh()
  }
  const thickness = numberField(input('lens-thickness'), b, (v, id) => {
    b.edit((_, plan) => {
      if (v === 18) delete plan.thickness
      else plan.thickness = v
    }, id)
    refresh()
  })
  pixel.onchange = () => {
    b.edit((_, plan) => {
      plan.pixel = Number(pixel.value) as 1 | 2 | 3
    })
    refresh()
  }
  const controls = ['controls', 'screenWalk'] as const
  const colors = ['sky', 'horizon'] as const
  for (const k of controls) {
    const n = input('lens-' + k)
    n.onchange = () => {
      b.edit((_, plan) => {
        plan[k] = n.checked
      })
      refresh()
    }
  }
  for (const k of colors) {
    const n = input('lens-' + k)
    n.oninput = () => {
      b.edit((_, plan) => {
        plan[k] = n.value
      }, n.id)
      refresh()
    }
    n.onchange = () => b.split()
  }
  const cells = gardenTiles.map((k) => {
    const cell = document.createElement('button')
    const c = document.createElement('canvas')
    const label = document.createElement('span')
    c.width = c.height = 24
    drawGardenTile(c.getContext('2d')!, k, 0, 0)
    cell.append(c, label)
    cell.onclick = () => {
      tile.value = k
      b.split()
      draw()
    }
    cell.dataset.tile = k
    return { cell, k, label }
  })
  el('lens-blocks').replaceChildren(...cells.map((v) => v.cell))
  function draw() {
    for (const k of controls) input('lens-' + k).checked = b.plan[k]
    for (const k of colors) input('lens-' + k).value = b.plan[k]
    pixel.value = String(b.plan.pixel)
    thickness.show(b.plan.thickness ?? 18, thicknessRange)
    cut.checked = !!b.plan.cutout?.includes(tile.value as GardenTile)
    height.node.disabled = cut.checked
    height.show(b.plan.relief[tile.value as GardenTile] ?? 0, heightRange)
    for (const { cell, k, label } of cells) {
      const value = b.plan.relief[k] ?? 0
      cell.setAttribute('aria-pressed', String(k === tile.value))
      const hole = b.plan.cutout?.includes(k)
      label.textContent = hole ? '◇' : String(value)
      hint(cell, s.tr(`tile.${k}`) + ' · ' + (hole ? s.tr('lens.cut') : value))
    }
  }
  return draw
}
