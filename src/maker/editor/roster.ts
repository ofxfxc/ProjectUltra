/** @file 角色选择是编辑器状态。所有实际编队调整均进入创作器的撤销栈。 */
import { lineupPanel } from './lineup-panel.ts'
import { maxCast } from '../project/lineups.ts'
import { openBackdrop } from './backdrop/panel.ts'
import { openLineMusic } from './music/panel.ts'
import { enlist, moveRole, releaseRole, usedBy, scoreUse, backdropUse } from '../casting.ts'
import { capacity, firstId, members, parts, entrances, staging, type Part } from '../project/members.ts'
import { partBounds } from '../project/limits.ts'
import type { Session } from './state.ts'
import type { RulePanel } from './rules.ts'
import { button, el, select, options, setText } from './dom.ts'
import { tuningPanel } from './tune.ts'
import { numeric } from './numeric.ts'

/** @brief 同名角色也能通过当前位置区分。切换面板时仍用固定 ID 跟踪对象。 */
export function rosterPanel(s: Session, rules: RulePanel) {
  const tune = tuningPanel(s)
  const schedule = lineupPanel(s)
  const selectors = [select('foe'), select('look-foe')]
  const direction = select('foe-direction'),
    conduct = select('conduct')
  const fault = el('foe-error')
  for (const node of selectors)
    node.onchange = () => {
      s.focusFoe(node.value)
      s.refresh(true)
    }
  function add(copy?: string) {
    const current = s.foe
    try {
      s.edit((d) => {
        const id = enlist(d, copy, s.battle)
        if (id) s.focusFoe(id)
      })
    } catch (error) {
      if (!copy || current !== s.foe) throw error
      fault.hidden = false
    }
  }
  button('foe-add').onclick = () => add()
  button('foe-copy').onclick = () => add(s.foe)
  button('foe-earlier').onclick = () => s.edit((d) => moveRole(d, s.foe, -1))
  button('foe-later').onclick = () => s.edit((d) => moveRole(d, s.foe, 1))
  button('foe-remove').onclick = () => s.edit((d) => releaseRole(d, s.foe))
  button('foe-ref').onclick = () => {
    const ref = usedBy(s.draft, s.foe)
    if (ref) return rules.focus(ref.key, ref.index)
    const music = scoreUse(s.draft, s.foe)
    if (music) {
      rules.showLineup(music.battle)
      return openLineMusic(s, music.part)
    }
    const stage = backdropUse(s.draft, s.foe)
    if (stage) {
      rules.showLineup(stage.battle)
      openBackdrop(s, stage.layer)
    }
  }
  conduct.onchange = () =>
    s.edit((d) => {
      d.conduct = conduct.value as (typeof parts)[number]
    })
  const part = () => s.role().part ?? staging(Number(s.foe.slice(6)))
  function patch(change: Partial<Part>, group?: string) {
    const next = { ...part(), ...change }
    s.edit((d) => {
      s.role(d).part = next
    }, group)
  }
  direction.onchange = () => patch({ direction: direction.value as Part['direction'] })
  const fields = (['delay', 'shift'] as const).map((key) => {
    const value = numeric(s, 'foe-' + key, (n, group) => patch({ [key]: n }, group))
    el('foe-' + key + '-row').append(value.node)
    return () => value.draw(part()[key], partBounds[key])
  })
  let prior = ''
  return () => {
    schedule()
    tune()
    const { draft: d, tr, foe } = s
    const cast = members(d)
    const keys = cast.map((a) => a.key)
    const at = keys.indexOf(foe)
    const names = cast.map(({ role }, i) => i + 1 + ' · ' + (role.lines[d.locale].moth.trim() || '—'))
    const signature = JSON.stringify([keys, names, d.locale])
    if (prior !== signature) {
      prior = signature
      for (const node of selectors) options(node, keys, (_, i) => names[i])
      options(conduct, parts, (_, i) => tr(`cast.${parts[i]}`))
      options(direction, entrances, (_, i) => tr(`cast.${entrances[i]}`))
    }
    fault.hidden = true
    for (const node of selectors) node.value = foe
    el('look-foe-row').hidden = el('foe-group').hidden = keys.length === 1
    button('foe-add').disabled = button('foe-copy').disabled =
      keys.length >= (d.lineups ? maxCast : capacity)
    button('foe-earlier').disabled = at <= 0
    button('foe-later').disabled = at >= keys.length - 1
    const ref = usedBy(d, foe),
      music = scoreUse(d, foe),
      stage = backdropUse(d, foe)
    button('foe-remove').disabled =
      foe === firstId || !!ref || !!music || !!stage || !!d.lineups?.some((g) => g.actors.includes(foe))
    el('foe-main').hidden = foe !== firstId
    const link = button('foe-ref')
    link.hidden = !ref && !music && !stage
    if (stage) setText(link, tr('scene.title') + ' · ' + stage.layer + ' →')
    if (music) setText(link, tr('music.title') + ' · ' + tr(`music.${music.part}`) + ' →')
    if (ref) setText(link, tr('cast.reference') + ' · ' + names[keys.indexOf(ref.key)] + ' →')
    const mode = d.conduct ?? 'together'
    conduct.value = mode
    setText(el('conduct-help'), tr(`cast.help.${mode}`))
    direction.value = part().direction
    for (const draw of fields) draw()
  }
}
