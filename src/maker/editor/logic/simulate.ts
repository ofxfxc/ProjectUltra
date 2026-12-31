/** @file 随时可复位的测试输入。仅测试值，不写入事件或草稿。 */
import { journeyStates } from '../../project/movement.ts'
import { movers } from '../../project/logic/references.ts'
import { actorName } from '../actor-name.ts'
import { patchKeys } from '../../project/ground.ts'
import { keys, limits, states, stocks, escortStates } from '../../project/logic/model.ts'
import { el } from '../dom.ts'
import type { Session } from '../state.ts'
import { shots, flagName, keyName, shotName } from './arguments.ts'
import { Controls, part } from './controls.ts'
import type { Sample } from './sample.ts'

export function simulate(s: Session, probe: Sample, redraw: (scene?: boolean) => void) {
  const { tr } = s
  const node = el('logic-probe')
  node.replaceChildren()
  const controls = new Controls(node, 'logic-try', () => {})
  const list = shots(s)
  if (list.length) {
    controls.select(
      'view',
      tr('logic.shot'),
      list,
      probe.shot ?? list[0],
      (v) => shotName(s, v),
      (v) => {
        probe.shot = v
        redraw()
      },
      'logic-ref',
    )
    controls.tick('moving', tr('logic.moving'), probe.moving, (v) => {
      probe.moving = v
      redraw()
    })
  }
  controls.select(
    'key',
    tr('logic.key'),
    ['', ...keys],
    probe.key,
    (v) => (v ? keyName(s, v) : tr('logic.noKey')),
    (v) => {
      probe.key = v
      redraw()
    },
    'logic-ref',
  )
  controls.tick('held', tr('logic.held'), probe.held, (v) => {
    probe.held = v
    redraw()
  })
  const people = movers(s.page)
  if (people.length) {
    let actor = people[0]
    if (people.length > 1)
      controls.select(
        'agent',
        tr('logic.actor'),
        people,
        actor,
        (v) => actorName(s, v),
        (v) => {
          actor = v
          stance.value = v === 'stray' ? probe.state : (probe.stances.get(v) ?? '')
          stance.title = stance.selectedOptions[0]?.text ?? ''
          status.value = probe.journeys.get(v) ?? ''
          status.title = status.selectedOptions[0]?.text ?? ''
        },
        'logic-ref',
      )
    const stance = controls.select(
      'state',
      tr('logic.patrol'),
      ['', ...states],
      actor === 'stray' ? probe.state : (probe.stances.get(actor) ?? ''),
      (v) => (v ? tr(`logic.state.${v}`) : tr('piece.autoDim')),
      (v) => {
        if (actor === 'stray') probe.state = v
        else probe.stances.set(actor, v)
        redraw()
      },
      'logic-ref',
    )
    const status = controls.select(
      'journey',
      tr('logic.journey'),
      ['', ...journeyStates] as const,
      probe.journeys.get(actor) ?? '',
      (v) => (v ? tr(`logic.journey.${v}`) : tr('piece.autoDim')),
      (v) => {
        if (v) probe.journeys.set(actor, v)
        else probe.journeys.delete(actor)
        redraw()
      },
      'logic-ref',
    )
  }

  const counts = part('div', 'logic-box')
  const fields = controls.child(counts)
  for (const k of stocks) {
    if (k === 'ally') continue
    fields.number(k, tr(`logic.${k}`), probe.stock[k], [0, limits.count], (v) => {
      probe.stock[k] = v
      redraw()
    })
  }
  for (const [i, a] of probe.companions.entries()) {
    const suffix = i === 0 ? '' : String(i + 1)
    const name = probe.companions.length === 1 ? '' : actorName(s, '$ally' + (i + 1)) + ' · '
    controls.select(
      'escort' + suffix,
      name + tr('logic.escort'),
      escortStates,
      a.escort ?? 'trail',
      (v) => tr(`logic.escort.${v}`),
      (v) => {
        a.escort = v
        redraw()
      },
      'logic-ref',
    )
    fields.number('ally' + suffix, name + tr('logic.ally'), a.hp, [0, limits.count], (v) => {
      a.hp = v
      redraw()
    })
  }
  node.append(counts)
  const group = part('div', 'logic-flags')
  const flags = controls.child(group)
  for (const gate of patchKeys) {
    flags.tick(gate, flagName(s, gate), probe.on(gate), (v) => {
      probe.flag(gate, v)
      redraw(true)
    })
  }
  node.append(group)
}
