/** @file 把稳定的引用地址转成可读的两行。说明不作为链接键使用，重名不会跳错。 */
import { cols } from '../../project/ground.ts'
import { district, nameOfRoom } from '../../project/atlas.ts'
import { battleTitle } from '../../project/lineups.ts'
import { findRole } from '../../project/members.ts'
import type { Session } from '../state.ts'
import type { Address, Port } from './catalog.ts'

export function caption(s: Session, port: Port) {
  const { tr, draft: d } = s,
    { at: a } = port
  const lang = d.locale
  const foe = (id: string) => findRole(d, id)?.lines[lang].moth || id
  const title = tr(`wire.${a.kind}`)
  const test = port.match
  const match =
    test === undefined
      ? ''
      : typeof test === 'boolean'
        ? tr(test ? 'spawn.on' : 'spawn.off')
        : { eq: '=', gte: '≥', lte: '≤' }[test.op] + ' ' + test.value
  const aliases: string[] = []
  let excerpt = ''
  const type =
    title +
    (port.phase ? ' · ' + tr(`logic.${port.phase}`) : '') +
    (match ? ' · ' + match : '') +
    (port.write ? ' · ' + tr(`send.${port.write}`) : '') +
    (port.inactive ? ' · ' + tr('wire.off') : '')
  function name(a: Address) {
    if ('room' in a) {
      const page = district(d, a.room)
      const room = nameOfRoom(d, a.room)
      if (!page) return room
      const prefix = room + ' / '
      switch (a.kind) {
        case 'floor':
          return room
        case 'plate':
          return prefix + '(' + (a.cell % cols) + ', ' + Math.floor(a.cell / cols) + ')'
        case 'logic': {
          const rule = page.logic?.find((r) => r.id === a.id)
          if (rule)
            for (const field of [...rule.tests, ...rule.actions]) {
              if ('actor' in field) aliases.push(field.actor)
              if ('other' in field) aliases.push(field.other)
              if ('shot' in field) aliases.push(field.shot)
            }
          return prefix + (rule?.title || a.id)
        }
        case 'lens':
          aliases.push(page.lens?.shots.find((r) => r.id === a.id)?.track?.actor ?? '')
          return (
            prefix + '#' + ((page.lens?.shots.findIndex((r) => r.id === a.id) ?? -1) + 1) + ' · ' + a.id
          )
        case 'climate':
          return prefix + '#' + (a.index + 1)
        default: {
          const p = page.pieces?.find((p) => p.id === a.id)
          if (p?.label) aliases.push(...Object.values(p.label))
          if (a.kind === 'speech') {
            const row = p?.speech?.[a.line]
            const text = (a.answer === undefined ? row : row?.answers?.[a.answer])?.text
            excerpt = text?.[lang].trim().replace(/\s+/g, ' ') ?? ''
            if (text) aliases.push(...Object.values(text))
          }
          const line =
            a.kind === 'speech'
              ? ' · ' +
                tr('wire.speech') +
                ' ' +
                (a.line + 1) +
                (a.answer === undefined ? '' : ' · ' + tr('wire.answer') + ' ' + (a.answer + 1))
              : ''
          return prefix + (p?.label?.[lang]?.trim() || p?.id || a.id) + line
        }
      }
    }
    switch (a.kind) {
      case 'chart': {
        const row = d.waves[a.wave]?.chart?.cues.find((c) => c.id === a.id)
        return tr('pattern') + ' ' + (a.wave + 1) + ' / ' + (row?.title.trim() || a.id)
      }
      case 'act': {
        const row = findRole(d, a.foe)?.actSet?.actions.find((x) => x.id === a.index)
        return foe(a.foe) + ' / ' + (row?.name[lang].trim() || '#' + a.index)
      }
      case 'tactics':
        return foe(a.foe) + ' / #' + a.index
      case 'motion': {
        const route = d.art?.bindings[a.slot]?.routes?.[a.index]
        return a.slot + ' / ' + (route ? route.input + ' → ' + route.clip : '#' + (a.index + 1))
      }
      case 'backdrop': {
        const row = d.lineups
          ?.find((g) => g.id === a.battle)
          ?.backdrop?.layers.find((l) => l.id === a.layer)
        const name = d.art?.sources.find((s) => s.id === row?.source)?.name ?? a.layer
        return battleTitle(d, a.battle) + ' / ' + name + (row ? ' · ' + row.clip : '')
      }
      case 'mix':
        return battleTitle(d, a.battle) + ' / ' + tr(`music.${a.part}`)
      case 'payout':
        return (
          battleTitle(d, a.battle) +
          ' / ' +
          (a.foe ? foe(a.foe) : tr('line.group')) +
          ' · ' +
          (a.foe ? tr(`line.member.${a.ending}`) : tr(`line.${a.ending}`))
        )
    }
  }
  const path = name(a)
  return {
    type,
    path,
    excerpt,
    words: [type, path, ...Object.values(a), ...aliases].join(' ').toLowerCase(),
  }
}
