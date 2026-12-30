/** @file 数值滑条、条件、触发区域和房间共用的镜头设置。只写临时镜头簿。 */
import { gardenTiles, drawGardenTile, type GardenTile } from '../../../kit/index.ts'
import { heightRange, eyeEase, lensLimits, type Shot } from '../../project/lens/model.ts'
import { patchKeys, type PatchKey } from '../../project/ground.ts'
import { button, el, input, select, options, hint } from '../dom.ts'
import type { Session } from '../state.ts'
import type { LensBook } from './book.ts'
import { zoneLimits } from './geometry.ts'

type Bounds = readonly [number, number]
interface Readout {
  node: HTMLInputElement
  show: (value: number, limits: Bounds) => void
}

/** @brief 允许编辑过程中的空白和小于最小值的数字。失焦时回填最近的合法值。 */
function numberField(
  node: HTMLInputElement,
  book: LensBook,
  apply: (v: number, group: string) => void,
): Readout {
  let good = 0
  node.inputMode = 'numeric'
  node.oninput = () => {
    const n = node.valueAsNumber
    const valid =
      node.validity.valid &&
      Number.isSafeInteger(n) &&
      (node.id !== 'shot-distance' || n === 0 || n >= 360)
    if (valid) {
      node.removeAttribute('aria-invalid')
      apply(n, node.id)
    } else node.setAttribute('aria-invalid', 'true')
  }
  node.onblur = () => {
    book.split()
    node.value = String(good)
    node.removeAttribute('aria-invalid')
  }
  return {
    node,
    show(value, [lo, hi]) {
      good = value
      node.min = String(lo)
      node.max = String(hi)
      if (document.activeElement !== node || node.valueAsNumber !== value) {
        node.value = String(value)
        node.removeAttribute('aria-invalid')
      }
    },
  }
}

const sliders = ['tilt', 'yaw', 'roll', 'zoom', 'follow', 'distance', 'cx', 'cy'] as const
function framing(s: Session, b: LensBook, refresh: () => void) {
  const t = s.tr
  const make = (key: keyof typeof lensLimits, node = input('shot-' + key)) =>
    numberField(node, b, (v, id) => {
      b.patch({ [key]: v }, id)
      refresh()
    })
  const fields = (['x', 'y', 'duration'] as const).map((key) => {
    const control = make(key)
    return () => control.show(b.shot[key], lensLimits[key])
  })
  const parent = el('lens-sliders')
  parent.replaceChildren()
  for (const key of sliders) {
    const box = document.createElement('div')
    const name = document.createElement('label')
    const knob = document.createElement('input')
    const value = document.createElement('input')
    value.type = 'number'
    value.id = 'shot-' + key
    name.textContent = t(`lens.${key}`)
    name.htmlFor = value.id
    knob.type = 'range'
    knob.id = 'dial-' + key
    hint(knob, name.textContent)
    const shift = key === 'distance' ? 359 : 0
    const [lo, hi] = lensLimits[key]
    knob.min = String(lo)
    knob.max = String(hi - shift)
    knob.oninput = () => {
      const v = knob.valueAsNumber
      b.patch({ [key]: v ? v + shift : v }, knob.id)
      refresh()
    }
    knob.onchange = () => b.split()
    const control = make(key, value)
    box.append(name, knob, value)
    parent.append(box)
    fields.push(() => {
      const v = b.shot[key]
      control.show(v, [lo, hi])
      knob.value = String(v ? v - shift : v)
      knob.setAttribute('aria-valuetext', String(v))
    })
  }
  const ease = select('shot-ease')
  options(ease, eyeEase, (_, i) => t(`lens.${eyeEase[i]}`))
  ease.onchange = () => {
    b.patch({ ease: ease.value as Shot['ease'] })
    refresh()
  }
  return () => {
    for (const draw of fields) draw()
    ease.value = b.shot.ease
  }
}

function triggers(s: Session, b: LensBook, refresh: () => void) {
  const when = select('shot-when'),
    unless = select('shot-unless')
  const zone = input('shot-area'),
    lock = input('shot-lock')
  const t = s.tr
  options(when, ['', ...patchKeys], (v) =>
    !v ? t('sky.always') : v === 'done' || v === 'quiet' || v === 'safe' ? t(`spawn.${v}`) : v,
  )
  options(unless, ['on', 'off'], (v) => t(v === 'on' ? 'sky.good' : 'sky.bad'))
  when.onchange = () => {
    b.patch({ when: (when.value || undefined) as PatchKey | undefined })
    refresh()
  }
  unless.onchange = () => {
    b.patch({ unless: unless.value === 'off' || undefined })
    refresh()
  }
  zone.onchange = () => {
    b.patch({ zone: zone.checked ? { x: 264, y: 144, w: 240, h: 144 } : undefined })
    refresh()
  }
  lock.onchange = () => {
    b.patch({ lock: lock.checked || undefined })
    refresh()
  }
  const fields = (['x', 'y', 'w', 'h'] as const).map((k) => {
    const f = numberField(input('shot-area-' + k), b, (n, id) => {
      if (b.shot.zone) b.patch({ zone: { ...b.shot.zone, [k]: n } }, id)
      refresh()
    })
    return () => {
      const r = b.shot.zone
      if (r) f.show(r[k], zoneLimits(r)[k])
    }
  })
  return () => {
    const shot = b.shot
    el('lens-default').hidden = !!b.index
    el('lens-gates').hidden = !b.index
    when.value = shot.when ?? ''
    unless.value = shot.unless ? 'off' : 'on'
    unless.disabled = !shot.when
    zone.checked = !!shot.zone
    lock.checked = !!shot.lock
    lock.disabled = !b.gated
    el('shot-region').hidden = !shot.zone
    for (const draw of fields) draw()
  }
}

function scenery(s: Session, b: LensBook, refresh: () => void) {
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
    height.show(b.plan.relief[tile.value as GardenTile] ?? 0, heightRange)
    for (const { cell, k, label } of cells) {
      const value = b.plan.relief[k] ?? 0
      cell.setAttribute('aria-pressed', String(k === tile.value))
      label.textContent = String(value)
      hint(cell, s.tr(`tile.${k}`) + ' · ' + value)
    }
  }
  return draw
}

export function fields(s: Session, b: LensBook, refresh: () => void) {
  const groups = [framing(s, b, refresh), triggers(s, b, refresh), scenery(s, b, refresh)]
  for (const [i, name] of ['flat', 'tilt', 'space'].entries()) {
    button('lens-' + name).onclick = () => {
      b.preset(i)
      refresh()
    }
  }
  return () => {
    for (const draw of groups) draw()
  }
}
