/** @file 独立格式化，导出的记录仍保留跨语言一致的原始键。 */
import { tradeTopic } from '../../project/logic/receipts.ts'
import type { Gift } from '../../project/supplies/model.ts'
import { grantLabel } from '../supplies/options.ts'
import { crewName } from '../../project/crew/model.ts'
import type { Parcel } from '../../project/logic/cargo.ts'
import { actorName } from '../actor-name.ts'
import { eventTitle } from '../logic/topics.ts'
import type { Builtin } from '../../project/logic/topics.ts'
import { district, nameOfRoom } from '../../project/atlas.ts'
import { battleTitle } from '../../project/lineups.ts'
import { findRole } from '../../project/members.ts'
import type { Order } from '../../project/logic/model.ts'
import type { RecordRow } from './notes.ts'
import type { Session } from '../state.ts'

function target(s: Session, a: Order) {
  const companion = 'ally' in a && a.ally ? actorName(s, '$ally' + a.ally) + ' · ' : ''
  switch (a.type) {
    case 'exchange': {
      const list = (rows: readonly Parcel[]) =>
        rows.map((p) => grantLabel(s, p.product) + ' × ' + p.units).join(' + ') || '—'
      return list(a.pay) + ' → ' + list(a.receive)
    }
    case 'transfer':
      return (
        s.tr(`cargo.${a.move}`) +
        ' · ' +
        grantLabel(s, a.product) +
        (a.move === 'use' ? ' → ' + crewName(s.draft, a.member, s.draft.locale) : ' × ' + a.units)
      )
    case 'equip':
    case 'unequip':
      return [
        crewName(s.draft, a.member, s.draft.locale),
        a.type === 'equip' ? grantLabel(s, a.product) : '',
        a.slot ? s.tr(a.slot === 'armor2' ? 'cargo.armor2' : `goods.${a.slot}`) : s.tr('cargo.auto'),
      ]
        .filter(Boolean)
        .join(' · ')
    case 'gesture':
      return [
        actorName(s, a.actor),
        s.tr(`gesture.move.${a.move}`),
        s.tr(`gesture.sign.${a.sign}`),
        a.cue,
      ]
        .filter(Boolean)
        .join(' · ')
    case 'course':
      return a.actor + ' → ' + a.path
    case 'follow':
      return a.actor + ' → ' + a.other
    case 'go':
      return a.actor + ' → (' + a.x + ', ' + a.y + ')'
    case 'steer':
      return a.actor + ' · ' + s.tr(`logic.steer.${a.mode}`)
    case 'wire':
      return s.channel(a.channel) + ' · ' + s.tr(`send.${a.write}`)
    case 'broadcast':
      return a.actor + ' · ' + a.name
    case 'call':
      return a.actor
    case 'focus':
      return a.shot
    case 'depart':
      return companion + '(' + a.x + ', ' + a.y + ')'
    case 'sound':
      return a.sound
    case 'recall':
      return companion + a.speed + ' px/s'
    case 'hold':
      return companion + a.dir
  }
}
export function labelRow(s: Session, r: RecordRow) {
  const { tr, draft: d } = s
  const label = tr(`log.${r.kind}`)
  const room = r.room ? nameOfRoom(d, r.room) : tr('pattern')
  const name = (id: string) => district(d, r.room)?.logic?.find((row) => row.id === id)?.title || id
  const warn =
    'result' in r && ['blocked', 'partial', 'fault', 'miss', 'denied', 'cancelled'].includes(r.result)
  function describe(r: RecordRow) {
    switch (r.kind) {
      case 'heard':
        return [
          name(r.rule) + ' / ' + (r.index + 1),
          tradeTopic(r.topic)
            ? grantLabel(s, r.actor as Gift)
            : actorName(s, r.actor, district(d, r.room)),
          tradeTopic(r.topic)
            ? tr(r.topic)
            : r.topic.startsWith('cue.')
              ? tr('logic.marker') + ' · ' + r.topic.slice(4)
              : r.topic.startsWith('msg.')
                ? r.topic.slice(4)
                : eventTitle(tr, r.topic as Builtin),
          r.within > 0 ? r.within + ' ms' : tr('log.heardFrame'),
        ].join(' · ')
      case 'look':
        return [
          findRole(d, r.actor)?.lines[d.locale].moth || r.actor,
          tr('pick.turn') + ' ' + (r.round + 1),
          tr('rule.title') + ' ' + r.move.slice(5),
          ...r.parts.map((p) => tr(`look.${p}`)),
          tr(`log.${r.result}`),
        ].join(' · ')
      case 'cue': {
        const row = d.waves[r.wave]?.chart?.cues.find((c) => c.id === r.cue)
        return [
          tr('pattern') + ' ' + (r.wave + 1),
          row?.title.trim() || r.cue,
          tr(`chart.${r.effect}`),
          Math.round(r.at) + ' ms',
          tr(`log.${r.result}`),
        ].join(' · ')
      }
      case 'room':
        return room
      case 'map':
      case 'stage':
        return (
          s.channel(r.channel) +
          ' · ' +
          Number(r.before) +
          ' → ' +
          Number(r.after) +
          (r.by ? ' · ' + r.by : '')
        )
      case 'rule':
        return (
          name(r.rule) +
          ' · ' +
          tr(`logic.${r.phase}`) +
          (r.count > 1 ? ' × ' + r.count : '') +
          ' · ' +
          tr(`log.${r.result}`)
        )
      case 'order':
        return (
          name(r.rule) +
          ' / ' +
          (r.index + 1) +
          ' · ' +
          tr(`logic.${r.action.type}`) +
          ' ' +
          target(s, r.action) +
          ' · ' +
          tr(`log.${r.result}`) +
          ((r.result === 'applied' ? r.action.onDone : r.action.onFail)
            ? ' → ' + (r.result === 'applied' ? r.action.onDone : r.action.onFail)
            : '')
        )
      case 'companion':
        return '#' + (r.index + 1) + ' · ' + tr(`logic.escort.${r.status}`)
      case 'shot':
        return r.shot + ' · ' + tr(`log.${r.reason}`)
      case 'battle':
        return battleTitle(d, r.battle) + ' · ' + tr(`log.${r.result}`)
      case 'enemy':
        return (findRole(d, r.foe)?.lines[d.locale].moth || r.foe) + ' · ' + tr(`log.${r.result}`)
    }
  }
  const text = describe(r)
  return {
    text,
    room,
    label,
    warn,
    search: [text, room, label, r.frame, JSON.stringify(r)].join(' ').toLowerCase(),
  }
}
