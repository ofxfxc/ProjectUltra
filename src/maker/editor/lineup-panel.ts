/** @file 场次管理。角色库保留全体角色；这里的换位、撤下与规则覆盖只属于当前场次。 */
import { openBackdrop } from './backdrop/panel.ts'
import { openLineMusic } from './music/panel.ts'
import { addBattle, assignRole, battleUse, fixCast, removeBattle, swapSeats } from '../battle-book.ts'
import {
  battleTitle,
  firstBattle,
  lineupFor,
  maxBattles,
  maxOnstage,
  maxCast,
  titleLimit,
  type Lineup,
} from '../project/lineups.ts'
import { nameOfRoom } from '../project/atlas.ts'
import { members, parts, firstId } from '../project/members.ts'
import { textLimits } from '../project/limits.ts'
import { musicChoices } from '../project/climate.ts'
import { menus } from '../project/schema.ts'
import { emptyWords } from '../project/speech.ts'
import { button, el, input, select, options, setText, hint } from './dom.ts'
import { battlePicker } from './lineup-choice.ts'
import { settlementPanel } from './settlement-panel.ts'
import type { Session } from './state.ts'

function seats(s: Session) {
  const root = el('lineup-slots')
  const buttons = Array.from({ length: maxOnstage }, () => {
    const line = document.createElement('div')
    line.className = 'line-seat'
    const [focus, left, right, minus] = ['', '↑', '↓', '−'].map((value) => {
      const control = document.createElement('button')
      control.type = 'button'
      control.textContent = value
      line.append(control)
      return control
    })
    root.append(line)
    return { line, focus, left, right, minus }
  })
  return (group: Lineup, names: Map<string, string>) => {
    const { tr } = s
    buttons.forEach(({ line, focus, left, right, minus }, i) => {
      const key = group.actors[i]
      line.hidden = !key
      if (!key) return
      const name = names.get(key) ?? key
      setText(focus, name)
      hint(focus, name)
      focus.setAttribute('aria-pressed', String(s.foe === key))
      hint(left, tr('cast.earlier') + ' · ' + name)
      hint(right, tr('cast.later') + ' · ' + name)
      hint(minus, tr('removeModule') + ' · ' + name)
      left.disabled = i === 0
      right.disabled = i === group.actors.length - 1
      minus.disabled = group.actors.length <= 1
      focus.onclick = () => {
        s.focusFoe(key)
        s.refresh(true)
      }
      left.onclick = () => s.edit((d) => swapSeats(d, group.id, key, -1))
      right.onclick = () => s.edit((d) => swapSeats(d, group.id, key, 1))
      minus.onclick = () => s.edit((d) => assignRole(d, group.id, key, false))
    })
  }
}

/** @brief 所有编辑都经过会话的撤销与保存；使用位置来自真实引用，不对台词文本做模糊匹配。 */
export function lineupPanel(s: Session) {
  const field = select('lineup'),
    name = input('lineup-name'),
    song = select('lineup-song'),
    light = select('lineup-light'),
    flavor = input('lineup-flavor'),
    spares = select('lineup-choice'),
    mode = select('lineup-mode'),
    menu = select('lineup-menu'),
    tp = select('lineup-tp')
  const cast = seats(s)
  const payments = settlementPanel(s)
  function edit(change: (group: Lineup) => void, id?: string) {
    s.edit((d) => {
      const g = lineupFor(d, s.battle)
      if (g) change(g)
    }, id)
  }
  button('lineup-enable').onclick = () =>
    s.edit((d) => {
      fixCast(d)
    })
  button('lineup-add').onclick = () =>
    s.edit((d) => {
      const id = addBattle(d, s.battle)
      if (id) s.battle = id
    })
  button('lineup-remove').onclick = () =>
    s.edit((d) => {
      if (removeBattle(d, s.battle)) s.battle = firstBattle
    })
  button('lineup-include').onclick = () =>
    s.edit((d) => {
      if (assignRole(d, s.battle, spares.value, true)) s.focusFoe(spares.value)
    })
  button('lineup-music').onclick = () => openLineMusic(s)
  button('lineup-backdrop').onclick = () => openBackdrop(s)
  song.onchange = () =>
    edit((g) => {
      if (song.value === 'auto') delete g.song
      else g.song = song.value as (typeof musicChoices)[number]
    })
  light.onchange = () =>
    edit((g) => {
      if (light.value) g.darkness = light.value === 'dark'
      else delete g.darkness
    })
  flavor.maxLength = textLimits.flavor
  flavor.oninput = () =>
    edit((g) => {
      const words = (g.flavor ??= emptyWords())
      words[s.draft.locale] = flavor.value
      if (!Object.values(words).some(Boolean)) delete g.flavor
    }, 'lineup.flavor')
  flavor.onblur = () => s.history.split()
  name.maxLength = titleLimit
  name.oninput = () =>
    edit((g) => {
      const words = (g.name ??= emptyWords())
      words[s.draft.locale] = name.value
      if (!Object.values(words).some(Boolean)) delete g.name
    }, 'lineup.name')
  name.onblur = () => s.history.split()
  field.onchange = () => {
    s.history.split()
    s.battle = field.value
    const group = lineupFor(s.draft, field.value)
    if (group && !group.actors.includes(s.foe)) s.focusFoe(group.actors[0])
    s.refresh(true)
  }
  mode.onchange = () =>
    edit((g) => {
      if (mode.value) g.conduct = mode.value as Lineup['conduct']
      else delete g.conduct
    })
  menu.onchange = () =>
    edit((g) => {
      if (menu.value) g.menu = menu.value as Lineup['menu']
      else delete g.menu
    })
  tp.onchange = () =>
    edit((g) => {
      if (tp.value) g.tp = Number(tp.value)
      else delete g.tp
    })
  let locale = ''
  return () => {
    const { draft: d, tr, battle } = s
    const group = lineupFor(d, battle)
    for (const id of ['lineup-head', 'lineup-editor', 'lineup-cast']) el(id).hidden = !group
    el('lineup-start').hidden = !!group
    const lock = el('lineup-lock')
    lock.hidden = true
    if (!group || !d.lineups) return
    const ref = battleUse(d, battle)
    const actors = members(d)
    const names = new Map(
      actors.map(({ key, role }, n) => [key, n + 1 + ' · ' + (role.lines[d.locale].moth.trim() || key)]),
    )
    battlePicker(field, d, battle)
    button('lineup-add').disabled = d.lineups.length >= maxBattles
    button('lineup-remove').disabled = battle === firstBattle || !!ref
    const usage = el('lineup-ref')
    usage.hidden = !ref
    if (ref)
      setText(
        usage,
        tr('line.use') +
          ' · ' +
          nameOfRoom(d, ref.room) +
          ' · ' +
          (ref.piece ?? tr(ref.path.endsWith('hunt') ? 'line.hunt' : 'line.guide')),
      )
    const value = group.name?.[d.locale] ?? ''
    if (name.value !== value) name.value = value
    name.placeholder = group.actors.map((id) => names.get(id)).join(' / ')
    setText(el('cast-count'), actors.length + ' / ' + maxCast)
    setText(el('line-count'), group.actors.length + ' / ' + maxOnstage)
    cast(group, names)
    const vacant = actors.filter((a) => !group.actors.includes(a.key)).map((a) => a.key)
    el('lineup-more').hidden = !vacant.length || group.actors.length >= maxOnstage
    if (vacant.length) {
      const old = spares.value
      options(spares, vacant, (id) => names.get(id) ?? id)
      if (vacant.includes(old)) spares.value = old
    }
    const uses = d.lineups.filter((g) => g.actors.includes(s.foe))
    if (!group.actors.includes(s.foe) || (uses.length && s.foe !== firstId)) {
      lock.hidden = false
      const owner = uses.slice(0, 2).map((row) => battleTitle(d, row.id))
      if (uses.length > 2) owner.push('+' + (uses.length - 2))
      setText(
        lock,
        (!group.actors.includes(s.foe) ? tr('line.wait') + ' · ' : '') +
          (owner.length ? tr('line.lock') + ' · ' + owner.join(' / ') : names.get(s.foe)),
      )
    }
    if (locale !== d.locale) {
      const shared = tr('line.shared')
      options(song, musicChoices, (_, i) => tr(`sky.${musicChoices[i]}`))
      options(mode, ['', ...parts], (_, i) => (i ? tr(`cast.${parts[i - 1]}`) : shared))
      options(menu, ['', ...menus], (_, i) => (i ? tr(menus[i - 1]) : shared))
      options(tp, ['', ...Array.from({ length: 101 }, (_, i) => String(i))], (v) =>
        v ? v + ' TP' : shared,
      )
      locale = d.locale
    }
    song.value = group.song ?? 'auto'
    light.value = group.darkness === undefined ? '' : group.darkness ? 'dark' : 'normal'
    flavor.placeholder = d.lines[d.locale].flavor
    const override = group.flavor?.[d.locale] ?? ''
    if (flavor.value !== override) flavor.value = override
    mode.value = group.conduct ?? ''
    menu.value = group.menu ?? ''
    tp.value = String(group.tp ?? '')
    payments()
  }
}
