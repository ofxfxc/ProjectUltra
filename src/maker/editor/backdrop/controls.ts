/** @file 层的属性与显示条件。光标保留在输入框里，改同一数值时合并撤销。 */
import { backdropRepeats, backdropBlends } from '../../../player/index.ts'
import { dimensions, grids, periods, motionLimits, type SceneLayer } from '../../project/backdrop.ts'
import { maxTests } from '../../project/tactics.ts'
import { button, el, select, setText, options } from '../dom.ts'
import type { Session } from '../state.ts'
import { numeric } from '../numeric.ts'
import { condition } from '../rule-fields.ts'
import type { BackdropBook } from './book.ts'

export function controls(s: Session, b: BackdropBook, refresh: () => void) {
  const tr = s.tr,
    images = s.draft.art?.sources ?? []
  const numbers = el('scene-numbers'),
    tests = el('scene-tests')
  const grid = select('scene-grid'),
    mode = select('scene-mode')
  const update = (fn: (row: SceneLayer) => void, key?: string) => {
    if (b.edit(fn, key)) refresh()
  }
  numbers.replaceChildren()
  tests.replaceChildren()
  const dims = dimensions.map((name) => {
    const label = document.createElement('label')
    const cap = document.createElement('span')
    setText(cap, tr(`scene.${name}`))
    const value = numeric(s, 'scene-' + name, (n, id) =>
      update((row) => {
        row[name] = n
      }, id),
    )
    value.node.addEventListener('blur', () => b.split())
    label.append(cap, value.node)
    numbers.append(label)
    return (row: SceneLayer) => value.draw(row[name], motionLimits[name])
  })
  const fields = Array.from({ length: maxTests }, (_, i) => condition(s, i, update, 'scene'))
  options(grid, grids, (_, i) => tr(`scene.${grids[i]}`))
  grid.onchange = () => {
    b.setGrid(grids[grid.selectedIndex])
    refresh()
  }
  options(select('scene-during'), periods, (_, i) => tr(`scene.${periods[i]}`))
  options(select('scene-blend'), backdropBlends, (_, i) => tr(`scene.${backdropBlends[i]}`))
  options(select('scene-repeat'), backdropRepeats, (_, i) => {
    const kind = backdropRepeats[i]
    return kind === 'x' || kind === 'y' ? tr(`scene.tile.${kind}`) : tr(`scene.${kind}`)
  })
  select('scene-during').onchange = () =>
    update((row) => {
      row.during = periods[select('scene-during').selectedIndex]
    })
  select('scene-repeat').onchange = () =>
    update((row) => {
      row.repeat = backdropRepeats[select('scene-repeat').selectedIndex]
    })
  select('scene-blend').onchange = () =>
    update((row) => {
      row.blend = backdropBlends[select('scene-blend').selectedIndex]
    })
  const source = select('scene-source'),
    clip = select('scene-clip')
  options(
    source,
    images.map((s) => s.id),
    (_, i) => images[i].name,
  )
  source.onchange = () =>
    update((row) => {
      const image = images[source.selectedIndex]
      row.source = image.id
      if (!Object.hasOwn(image.asset.clips, row.clip)) row.clip = Object.keys(image.asset.clips)[0]
    })
  clip.onchange = () =>
    update((row) => {
      row.clip = clip.value
    })
  button('scene-add').onclick = () => {
    if (!b.row || b.row.tests.length >= maxTests) return
    update((row) => {
      row.tests.push({ fact: 'active', op: 'eq', value: 1 })
    })
    select('fact-scene-' + (b.row.tests.length - 1)).focus()
  }
  mode.onchange = () =>
    update((row) => {
      row.mode = mode.value === 'all' ? 'all' : 'any'
    })
  let showing = ''
  return () => {
    const row = b.row
    el('scene-dialog').querySelector<HTMLElement>('.scene-right')!.hidden = !row
    if (!row) return
    grid.value = b.scene.grid
    if (row.source !== showing) {
      showing = row.source
      source.value = showing
      const layer = images[source.selectedIndex]
      options(clip, Object.keys(layer.asset.clips), (v) => v)
    }
    clip.value = row.clip
    for (const k of ['repeat', 'during', 'blend'] as const) select('scene-' + k).value = row[k]
    for (const draw of dims) draw(row)
    fields.forEach((draw, i) => draw(row.tests[i]))
    mode.value = row.mode
    mode.hidden = row.tests.length < 2
    button('scene-add').disabled = row.tests.length >= maxTests
  }
}
