/** @file 路点检查器。数值输入只刷新地图和读数，避免输入法或键盘焦点被重建。 */
import type { Session } from '../state.ts'
import { el, button, select, setText } from '../dom.ts'
import { Controls } from '../logic/controls.ts'
import { messageName, nameLimit } from '../../project/logic/topics.ts'
import { facings } from '../../project/route.ts'
import { travelLimits } from '../../project/placement.ts'
import {
  newWatch,
  courseEnds,
  stopFacings,
  talkFacings,
  motionRange,
  type Watch,
} from '../../project/movement.ts'
import { actorName } from '../actor-name.ts'
import { roomOptions } from '../room-options.ts'
import type { RouteBook } from './book.ts'

export type Repaint = (full?: boolean) => void
export function courseTitle(title: string, id: string, index: number) {
  return index + 1 + ' · ' + (title.trim() || id)
}
/** @brief 用完整的本地名字区分同名角色。字符串一律作为文本节点渲染。 */
export function directory(s: Session, b: RouteBook) {
  const { tr } = s
  const list = b.paths.map(({ title, id }, i): [string, string] => [id, courseTitle(title, id, i)])
  roomOptions(select('move-path'), list.length ? list : [['', tr('move.empty')]], b.path?.id ?? '')
  if (b.actor?.motion) {
    const entry = select('move-entry-path')
    roomOptions(entry, [['', tr('move.notset')], ...list], b.actor.motion.path ?? '')
    entry.title = entry.selectedOptions[0]?.text ?? ''
  }
  setText(el('move-total'), String(b.paths.length))
  const count = b.path?.points.length ?? 0
  setText(el('move-stops'), String(count))
  setText(el('move-index'), b.step + 1 + ' / ' + count)
  button('move-bind').disabled = !b.actor || !b.path || !!b.bound
  setText(button('move-bind'), tr(b.bound ? 'move.bound' : 'move.bind'))
  const page = { ...b.page, pieces: b.pieces }
  const users = b.used.map((v) => actorName(s, v.id, page))
  setText(
    el('move-users'),
    tr('move.who') +
      ' · ' +
      (users.join(' / ') || '—') +
      (users.length && !b.refs.length ? '　' + tr('move.unassign') : ''),
  )
  const refs = b.refs.map((r) => r.title.trim() || r.id)
  el('move-references').hidden = !refs.length
  setText(el('move-references'), tr('move.refs') + ' · ' + refs.join(' / ') + '　' + tr('move.noDelete'))
}

function writing(
  c: Controls,
  key: string,
  label: string,
  value: string,
  max: number,
  write: (v: string, g: string) => void,
  normalize: (v: string) => string | undefined = (v) => v,
) {
  const node = document.createElement('input')
  node.type = 'text'
  node.autocomplete = 'off'
  node.maxLength = max
  node.value = value
  let last = value
  c.add(key, label, node, 'wide')
  node.oninput = () => {
    const v = normalize(node.value)
    node.setAttribute('aria-invalid', String(v === undefined))
    if (v !== undefined && v.length <= max) {
      last = v
      write(v, node.id)
    }
  }
  node.onblur = () => {
    node.value = last
    node.removeAttribute('aria-invalid')
    c.split()
  }
  return node
}

/** @brief 修改运动时不设置强制交互，也不替换原有外观。 */
export function settings(s: Session, b: RouteBook, refresh: Repaint) {
  const { tr } = s
  const controls = (id: string, prefix: string) => {
    const node = el('move-' + id)
    node.replaceChildren()
    return new Controls(node, 'move-' + prefix, () => b.split())
  }
  const page = { ...b.page, pieces: b.pieces }
  const actor = b.actor,
    m = actor?.motion
  const people = select('move-actor')
  roomOptions(
    people,
    b.mobile.map((p) => [p.id, actorName(s, p.id, page)]),
    actor?.id ?? '',
  )
  people.hidden = !actor
  el('move-empty').hidden = !!actor
  const head = controls('mobile', 'actor')
  const first = controls('first', 'entry')
  const eyes = controls('alarm', 'chase')
  el('move-watch').hidden = !m
  if (actor)
    head.tick('enabled', tr('move.mobile'), !!m, (on) => {
      b.changeMotion(on ? () => {} : undefined)
      refresh(true)
    })
  if (m) {
    head.select(
      'face',
      tr('move.face'),
      facings,
      m.dir,
      (v) => tr(`door.${v}`),
      (dir) => {
        b.changeMotion((next) => (next.dir = dir))
        refresh()
      },
    )
    head.select(
      'talk',
      tr('move.talk'),
      talkFacings,
      m.talk ?? 'hero',
      (v) => (v === 'hero' ? tr('move.turn') : v === 'keep' ? tr('logic.keep') : tr(`door.${v}`)),
      (talk) => {
        b.changeMotion((next) => (next.talk = talk))
        refresh()
      },
    )
    first.number('speed', tr('logic.pace'), m.speed, motionRange.speed, (v, g) => {
      b.changeMotion((next) => (next.speed = v), g)
      refresh()
    })
    first.select(
      'path',
      tr('move.first'),
      [''],
      m.path ?? '',
      (v) => v,
      (v) => {
        b.bind(v || undefined)
        refresh(true)
      },
    )
    eyes.tick('active', tr('move.pursuit'), !!m.chase, (on) => {
      b.changeMotion((next) => {
        if (on) next.chase = newWatch()
        else delete next.chase
      })
      refresh(true)
    })
    if (m.chase)
      for (const k of [
        'radius',
        'fov',
        'speed',
        'acceleration',
        'alert',
        'memory',
        'grace',
      ] as const satisfies readonly (keyof Watch)[])
        eyes.number(k, tr(`move.${k}`), m.chase[k], motionRange[k], (v, g) => {
          b.changeMotion((next) => {
            if (next.chase) next.chase[k] = v
          }, g)
          refresh()
        })
  }
  const fields = controls('fields', 'path')
  const point = controls('point', 'stop')
  el('move-plan').hidden = !b.path
  el('move-stop').hidden = !b.point
  if (!b.path || !b.point) return
  const name = writing(fields, 'name', tr('move.name'), b.path.title, 36, (title, g) => {
    b.update({ title }, g)
    refresh()
  })
  name.placeholder = b.path.id
  fields.select(
    'end',
    tr('move.finish'),
    courseEnds,
    b.path.finish,
    (v) => tr(`move.end.${v}`),
    (finish) => {
      b.update({ finish })
      refresh()
    },
    'wide',
  )
  const row = b.point
  const r = travelLimits(page.map)
  for (const k of ['x', 'y'] as const)
    point.number(k, k.toUpperCase(), row[k], r[k], (v, g) => {
      b.set({ [k]: v }, g)
      refresh()
    })
  point.number('pace', tr('logic.speed'), row.pace, motionRange.pace, (pace, g) => {
    b.set({ pace }, g)
    refresh()
  })
  point.number('wait', tr('move.wait'), row.wait, motionRange.wait, (wait, g) => {
    b.set({ wait }, g)
    refresh()
  })
  point.tick('run', tr('logic.run'), row.run, (run) => {
    b.set({ run })
    refresh()
  })
  point.select(
    'dir',
    tr('move.after'),
    stopFacings,
    row.dir,
    (v) => (v === 'keep' ? tr('logic.keep') : tr(`door.${v}`)),
    (dir) => {
      b.set({ dir })
      refresh()
    },
  )
  const cue = writing(
    point,
    'cue',
    tr('move.cue'),
    row.cue,
    nameLimit,
    (cue, g) => {
      b.set({ cue }, g)
      refresh()
    },
    (v) => (v === '' ? '' : messageName(v)),
  )
  cue.title = tr('logic.msgHint')
}
