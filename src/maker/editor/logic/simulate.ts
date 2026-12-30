/** @file 随时可复位的测试输入。仅测试值，不写入事件或草稿。 */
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
  if (s.page.map.behavior !== 'absent')
    controls.select(
      'state',
      tr('logic.patrol'),
      ['', ...states],
      probe.state,
      (v) => (v ? tr(`logic.state.${v}`) : tr('piece.autoDim')),
      (v) => {
        probe.state = v
        redraw()
      },
      'logic-ref',
    )
  controls.select(
    'escort',
    tr('logic.escort'),
    escortStates,
    probe.escort ?? 'trail',
    (v) => tr(`logic.escort.${v}`),
    (v) => {
      probe.escort = v
      redraw()
    },
    'logic-ref',
  )
  const counts = part('div', 'logic-box')
  const fields = controls.child(counts)
  for (const k of stocks)
    fields.number(k, tr(`logic.${k}`), probe.stock[k], [0, limits.count], (v) => {
      probe.stock[k] = v
      redraw()
    })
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
