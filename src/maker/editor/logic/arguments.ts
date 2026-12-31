/** @file 条件与动作使用共享的对象、机位和进度选择器。切换参数不重建整张表单。 */
import { seatCount } from '../../project/crew/model.ts'
import { gardenTiles } from '../../../kit/index.ts'
import { patchKeys, type PatchKey } from '../../project/ground.ts'
import { facings } from '../../project/route.ts'
import { channels, writes } from '../../project/signals.ts'
import {
  keys,
  stocks,
  states,
  forCompanion,
  escortStates,
  escortSpeed,
  sounds,
  limits,
  type Fact,
  type Order,
} from '../../project/logic/model.ts'
import { journeyStates, motionRange, stopFacings } from '../../project/movement.ts'
import { bodyMoves, signs, gestureLimits } from '../../project/logic/gesture.ts'
import { steeringModes } from '../../project/logic/motion.ts'
import { actors, movers, needsMotion } from '../../project/logic/references.ts'
import { travelLimits } from '../../project/placement.ts'
import { zoneLimits } from '../lens/geometry.ts'
import type { Session } from '../state.ts'
import { actorName } from '../actor-name.ts'
import { cargoFields } from './cargo.ts'
import { eventField, messageField } from './topics.ts'
import { Controls, part } from './controls.ts'

type Key = (typeof keys)[number]
type Change = (data: Partial<Fact> | Partial<Order>, group?: string, focus?: string) => void

export const keyName = (s: Session, k: Key) =>
  k === 'up' || k === 'left' || k === 'right' || k === 'down'
    ? s.tr(`door.${k}`)
    : s.tr(`logic.key.${k}`)
export const flagName = (s: Session, v: PatchKey) =>
  v === 'done' || v === 'quiet' || v === 'safe' ? s.tr(`spawn.${v}`) : s.channel(v)
export const shots = (s: Session) => s.page.lens?.shots.map((a) => a.id) ?? []
export function shotName(s: Session, id: string) {
  const list = s.page.lens?.shots ?? []
  const i = list.findIndex((shot) => shot.id === id)
  const camera = list[i]
  return !camera
    ? '× ' + id
    : i +
        1 +
        ' · ' +
        s.tr(camera.distance ? 'lens.space' : camera.tilt ? 'lens.tilted' : 'lens.flat') +
        ' / ' +
        id
}

/** @brief 边界互相约束。对同一矩形连续填写 X、Y、宽和高时，始终基于当前的矩形修改。 */
function area(c: Controls, s: Session, row: Extract<Fact, { type: 'area' }>, change: Change) {
  const box = { ...row.box }
  const host = part('div', 'logic-box')
  c.wrap.append(host)
  const fields = c.child(host)
  const range = zoneLimits(box)
  const axes = ['x', 'y', 'w', 'h'] as const
  const labels = { x: 'X', y: 'Y', w: s.tr('piece.width'), h: s.tr('piece.height') }
  const inputs = axes.map((key) =>
    fields.number(key, labels[key], box[key], range[key], (v, group) => {
      box[key] = v
      change({ box: { ...box } }, group)
      const max = zoneLimits(box)
      for (const [i, k] of axes.entries()) inputs[i].max = String(max[k][1])
    }),
  )
}

/** @brief 列表中的引用使用稳定标识，翻译与标题变化不影响保存值。 */
export function parameters(
  c: Controls,
  s: Session,
  item: Fact | Order,
  change: Change,
  rules = s.page.logic,
) {
  const { tr, page } = s
  if (forCompanion(item) && (seatCount(s.draft) !== 2 || (item.ally ?? 1) !== 1))
    c.select(
      'ally',
      tr('logic.actor'),
      Array.from({ length: seatCount(s.draft) - 1 }, (_, i) => String(i + 1)),
      String(item.ally ?? 1),
      (v) => actorName(s, '$ally' + v),
      (v) => change({ ally: Number(v) }),
      'logic-ref',
    )
  if ('actor' in item)
    c.select(
      'actor',
      tr('logic.actor'),
      item.type === 'heard'
        ? ['*', ...actors(page, false, seatCount(s.draft))]
        : needsMotion(item.type)
          ? movers(page)
          : actors(page, item.type === 'call', seatCount(s.draft)),
      item.actor,
      (v) => (v === '*' ? tr('logic.allActors') : actorName(s, v)),
      (actor) => change({ actor }),
      'logic-ref',
    )
  if ('shot' in item)
    c.select(
      'shot',
      tr(item.type === 'focus' ? 'logic.destination' : 'logic.shot'),
      shots(s),
      item.shot,
      (v) => shotName(s, v),
      (shot) => change({ shot }),
      'logic-ref',
    )

  const yesNo = (
    key: string,
    title: string,
    off: string,
    on: string,
    value: boolean,
    write: (v: boolean) => void,
  ) =>
    c.select(
      key,
      title,
      ['no', 'yes'],
      value ? 'yes' : 'no',
      (v) => (v === 'yes' ? on : off),
      (v) => write(v === 'yes'),
    )
  switch (item.type) {
    case 'trade':
    case 'quantity':
    case 'equip':
    case 'unequip':
    case 'exchange':
    case 'transfer':
      return cargoFields(c, s, item, change)
    case 'gesture': {
      c.select(
        'move',
        tr('gesture.move'),
        bodyMoves,
        item.move,
        (v) => tr(`gesture.move.${v}`),
        (move) => change({ move }),
      )
      c.select(
        'sign',
        tr('gesture.sign'),
        signs,
        item.sign,
        (v) => tr(`gesture.sign.${v}`),
        (sign) => change({ sign }),
      )
      for (const k of ['duration', 'strength', 'height', 'shift', 'size', 'at'] as const)
        c.number(k, tr(`gesture.${k}`), item[k], gestureLimits[k], (v, g) => change({ [k]: v }, g))
      messageField(c, s, item.cue, (cue, g) => change({ cue }, g), true)
      return
    }
    case 'journey':
      c.select(
        'state',
        tr('logic.journey'),
        journeyStates,
        item.state,
        (v) => tr(`logic.journey.${v}`),
        (state) => change({ state }),
      )
      return
    case 'steer': {
      const mode = c.select(
        'mode',
        tr('logic.steer'),
        steeringModes,
        item.mode,
        (v) => tr(`logic.steer.${v}`),
        (mode) => {
          change({ mode })
          field.parentElement!.hidden = mode !== 'stay'
        },
      )
      const field = c.select(
        'dir',
        tr('logic.facing'),
        stopFacings,
        item.dir,
        (v) => (v === 'keep' ? tr('logic.keep') : tr(`door.${v}`)),
        (dir) => change({ dir }),
      )
      field.parentElement!.hidden = mode.value !== 'stay'
      return
    }
    case 'course': {
      const paths = page.paths ?? []
      c.select(
        'path',
        tr('logic.path'),
        paths.map((p) => p.id),
        item.path,
        (v) => paths.find((p) => p.id === v)?.title.trim() || v,
        (path) => change({ path }),
        'logic-ref',
      )
      c.tick('watch', tr('logic.watch'), item.watch, (watch) => change({ watch }))
      return
    }
    case 'go':
    case 'follow': {
      if (item.type === 'go') {
        const bounds = travelLimits(page.map)
        for (const k of ['x', 'y'] as const)
          c.number(k, k.toUpperCase(), item[k], bounds[k], (v, g) => change({ [k]: v }, g))
        c.select(
          'dir',
          tr('logic.facing'),
          stopFacings,
          item.dir,
          (v) => (v === 'keep' ? tr('logic.keep') : tr(`door.${v}`)),
          (dir) => change({ dir }),
        )
      } else {
        c.select(
          'other',
          tr('logic.other'),
          actors(page, false, seatCount(s.draft)),
          item.other,
          (v) => actorName(s, v),
          (other) => change({ other }),
          'logic-ref',
        )
        for (const k of ['distance', 'dx', 'dy'] as const)
          c.number(
            k,
            k === 'distance' ? tr('logic.gap') : k === 'dx' ? 'ΔX' : 'ΔY',
            item[k],
            motionRange[k],
            (v, g) => change({ [k]: v }, g),
          )
      }
      c.number('pace', tr('logic.speed'), item.pace, motionRange.pace, (pace, g) => change({ pace }, g))
      c.tick('run', tr('logic.run'), item.run, (run) => change({ run }))
      c.tick('watch', tr('logic.watch'), item.watch, (watch) => change({ watch }))
      return
    }
    case 'broadcast':
      messageField(c, s, item.name, (name, g) => change({ name }, g))
      return
    case 'heard': {
      const tip = eventField(c, s, item, (topic, g) => change({ topic }, g), rules)
      c.number('within', tr('logic.within'), item.within, [0, limits.ms], (within, g) =>
        change({ within }, g),
      )
      c.wrap.append(tip)
      return
    }
    case 'escort':
      c.select(
        'state',
        tr('logic.escort'),
        escortStates,
        item.state,
        (v) => tr(`logic.escort.${v}`),
        (state) => change({ state }),
      )
      return
    case 'depart':
    case 'hold':
    case 'recall': {
      if (item.type === 'depart') {
        const limits = travelLimits(s.page.map)
        for (const k of ['x', 'y'] as const)
          c.number(k, k.toUpperCase(), item[k], limits[k], (v, g) => change({ [k]: v }, g))
      }
      if (item.type !== 'hold')
        c.number('speed', tr('logic.pace'), item.speed, escortSpeed, (speed, g) => change({ speed }, g))
      if (item.type !== 'recall')
        c.select(
          'dir',
          tr('logic.facing'),
          ['keep', ...facings] as const,
          item.dir,
          (v) => (v === 'keep' ? tr('logic.keep') : tr(`door.${v}`)),
          (dir) => change({ dir }),
        )
      return
    }
    case 'area':
      return area(c, s, item, change)
    case 'gate':
      c.select(
        'key',
        tr('logic.gate'),
        patchKeys,
        item.key,
        (v) => flagName(s, v),
        (key) => change({ key }),
      )
      return
    case 'shot':
      yesNo(
        'settled',
        tr('logic.whenShot'),
        tr('logic.selected'),
        tr('logic.settled'),
        item.settled,
        (settled) => change({ settled }),
      )
      return
    case 'sight':
    case 'distance':
      c.select(
        'other',
        tr('logic.other'),
        actors(page, false, seatCount(s.draft)),
        item.other,
        (v) => actorName(s, v),
        (other) => change({ other }),
        'logic-ref',
      )
      c.number('radius', tr('logic.radius'), item.radius, [0, limits.radius], (radius, g) =>
        change({ radius }, g),
      )
      if (item.type === 'sight')
        c.number('angle', tr('logic.angle'), item.angle, [1, 360], (angle, g) => change({ angle }, g))
      return
    case 'facing':
      c.select(
        'dir',
        tr('logic.facing'),
        facings,
        item.dir,
        (v) => tr(`door.${v}`),
        (dir) => change({ dir }),
      )
      return
    case 'patrol':
      c.select(
        'state',
        tr('logic.patrol'),
        states,
        item.state,
        (v) => tr(`logic.state.${v}`),
        (state) => change({ state }),
      )
      return
    case 'tile':
      c.select(
        'tile',
        tr('logic.tile'),
        gardenTiles,
        item.tile,
        (v) => tr(`tile.${v}`),
        (tile) => change({ tile }),
      )
      return
    case 'key':
      c.select(
        'key',
        tr('logic.key'),
        keys,
        item.key,
        (v) => keyName(s, v),
        (key) => change({ key }),
      )
      yesNo('held', tr('logic.keyEdge'), tr('logic.pressed'), tr('logic.held'), item.held, (held) =>
        change({ held }),
      )
      return
    case 'stock':
      c.select(
        'stock',
        tr('logic.stock'),
        stocks,
        item.stock,
        (v) => tr(`logic.${v}`),
        (stock) => change({ stock }),
        '',
        (v) => v !== 'ally' || seatCount(s.draft) > 1,
      )
      c.number('min', tr('logic.minimum'), item.min, [0, limits.count], (min, g) => change({ min }, g))
      return
    case 'wire':
      c.select('channel', tr('piece.channel'), channels, item.channel, s.channel, (channel) =>
        change({ channel }),
      )
      c.select(
        'write',
        tr('piece.write'),
        writes,
        item.write,
        (v) => tr(`send.${v}`),
        (write) => change({ write }),
      )
      return
    case 'sound':
      c.select(
        'sound',
        tr('logic.sound'),
        sounds,
        item.sound,
        (v) => tr(`logic.sound.${v}`),
        (sound) => change({ sound }),
      )
      return
    case 'focus':
      yesNo('snap', tr('logic.transition'), tr('logic.ease'), tr('logic.snap'), item.snap, (snap) =>
        change({ snap }),
      )
      return
  }
}
