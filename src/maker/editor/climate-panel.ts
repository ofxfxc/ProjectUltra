/** @file 天气规则使用地图已有的开关。试用只切换取景，不会改写出生状态和游戏进度。 */
import { openMusic } from './music/panel.ts'
import { phenomena } from '../../kit/index.ts'
import {
  climateLimit,
  climateRanges,
  freshClimate,
  forecast,
  musicChoices,
  type Climate,
} from '../project/climate.ts'
import { patchKeys, type PatchKey } from '../project/ground.ts'
import { button, el, input, select, setText } from './dom.ts'
import { numeric } from './numeric.ts'
import { roomOptions } from './room-options.ts'
import type { Session } from './state.ts'

function label(s: Session, key?: PatchKey) {
  if (!key) return s.tr('sky.always')
  return key === 'done' || key === 'quiet' || key === 'safe' ? s.tr(`spawn.${key}`) : s.channel(key)
}
function name(s: Session, row: Climate, i: number) {
  return i + 1 + ' · ' + (row.unless ? '¬ ' : '') + label(s, row.when) + ' · ' + s.tr(`sky.${row.kind}`)
}

export function climatePanel(s: Session) {
  const list = select('sky-list'),
    gate = select('sky-gate'),
    unless = select('sky-unless'),
    kind = select('sky-kind'),
    song = select('sky-song'),
    tint = input('sky-tint')
  let index = 0,
    room = ''
  const current = () => s.page.climate?.[index]
  function patch(values: Partial<Climate>, group?: string) {
    if (current()) s.editPage((d) => Object.assign(d.climate![index], values), group)
  }
  const numbers = (['density', 'wind', 'wash', 'fade'] as const).map((key) => {
    const control = numeric(s, 'sky-' + key, (v, g) => patch({ [key]: v }, g))
    el('sky-number-' + key).append(control.node)
    return (v: Climate) => control.draw(v[key], climateRanges[key])
  })
  function update() {
    const rows = s.page.climate ?? []
    if (s.board.room !== room) {
      room = s.board.room
      index = 0
    }
    index = Math.max(0, Math.min(index, rows.length - 1))
    setText(el('sky-count'), rows.length + ' / ' + climateLimit)
    button('sky-add').disabled = rows.length >= climateLimit
    const entry = rows[index]
    list.disabled = !entry
    roomOptions(
      list,
      entry ? rows.map((r, i): [string, string] => [String(i), name(s, r, i)]) : [['0', '—']],
      String(index),
    )
    el('sky-fields').hidden = !entry
    if (!entry) return
    button('sky-up').disabled = index === 0
    button('sky-down').disabled = index === rows.length - 1
    roomOptions(
      gate,
      [['', label(s)], ...patchKeys.map((k): [string, string] => [k, label(s, k)])],
      entry.when ?? '',
    )
    unless.disabled = !entry.when
    unless.value = String(!!entry.unless)
    roomOptions(
      kind,
      phenomena.map((p) => [p, s.tr(`sky.${p}`)]),
      entry.kind,
    )
    roomOptions(
      song,
      musicChoices.map((p) => [p, s.tr(`sky.${p}`)]),
      entry.song,
    )
    if (tint.value !== entry.tint.toLowerCase()) tint.value = entry.tint
    for (const render of numbers) render(entry)
    const b = s.board
    const match = forecast(rows, (k) =>
      b.floor.editing && b.floor.layer !== 'base' ? b.floor.active.has(k) : b.editing && b.matches(k),
    )
    const desc = match ? name(s, match, rows.indexOf(match)) : s.tr('sky.auto')
    setText(el('sky-active'), s.tr('sky.match') + ' · ' + desc)
  }
  list.onchange = () => {
    s.history.split()
    index = Number(list.value)
    update()
  }
  button('sky-add').onclick = () => {
    index = s.page.climate?.length ?? 0
    if (index >= climateLimit) return
    const row = freshClimate()
    row.kind = 'fireflies'
    if (index > 0) row.when = 'safe'
    s.editPage((page) => {
      ;(page.climate ??= []).push(row)
    })
  }
  button('sky-remove').onclick = () => {
    if (current())
      s.editPage((page) => {
        page.climate!.splice(index, 1)
        if (!page.climate!.length) delete page.climate
      })
  }
  function move(by: number) {
    const at = index + by
    if (!s.page.climate?.[at]) return
    const was = index
    index = at
    s.editPage((page) => {
      const rows = page.climate!
      rows.splice(at, 0, ...rows.splice(was, 1))
    })
  }
  button('sky-up').onclick = () => move(-1)
  button('sky-down').onclick = () => move(1)
  kind.onchange = () => patch({ kind: kind.value as Climate['kind'] })
  button('sky-music').onclick = () => {
    const entry = current()
    if (entry) openMusic(s, entry, (book) => s.editPage((page) => book.save(page.climate![index])))
  }
  song.onchange = () => patch({ song: song.value as Climate['song'] })
  gate.onchange = () =>
    patch(gate.value ? { when: gate.value as PatchKey } : { when: undefined, unless: undefined })
  unless.onchange = () => patch({ unless: unless.value === 'true' })
  tint.oninput = () => patch({ tint: tint.value }, 'sky-tint')
  tint.onblur = () => s.history.split()
  button('sky-preview').onclick = () => {
    const row = current(),
      b = s.board
    if (!row) return
    b.floor.editing = false
    b.id ??= s.page.pieces?.[0]?.id ?? ''
    const flag = row.when
    if (!flag) {
      b.on.clear()
      b.ending = 'start'
    } else if (flag === 'safe' || flag === 'quiet' || flag === 'done')
      b.ending = row.unless ? 'start' : flag === 'done' ? 'safe' : flag
    else if (row.unless) b.on.delete(flag)
    else b.on.add(flag)
    s.history.split()
    s.refresh(false)
  }
  return update
}
