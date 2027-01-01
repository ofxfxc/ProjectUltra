/** @file 按地图、物件、行、分镜和回答的顺序登记词条，沿用实际编译后的遭遇分配。 */
import type { Draft } from '../project/draft.ts'
import type { Piece } from '../project/pieces.ts'
import { districts } from '../project/atlas.ts'
import { challenge } from '../project/lineups.ts'
import { conversation, speechKey, reelId } from '../project/conversation.ts'
import { join, flags, write, type Cue } from './cue.ts'

function* speech(p: Piece, place: string): Generator<Cue> {
  if (p.act !== 'talk' || !p.speech) return
  const lines = conversation(p)
  const location = { place, actor: p.id }
  for (const [i, row] of p.speech.entries()) {
    const key = speechKey(p, i)
    const line = lines[i]
    yield {
      ...location,
      key,
      kind: row.auto ? 'auto' : 'line',
      parent: p.id,
      when: flags(row),
      effects: join(write(row.send), line.encounter && 'battle → ' + line.encounter),
    }
    const parent = { ...location, parent: key }
    if (row.name) yield { ...parent, kind: 'speaker', key: key + '.name' }
    for (const [j, track] of (row.reel?.tracks ?? []).entries())
      if (track.kind === 'caption') yield { ...parent, kind: 'caption', key: reelId(p, i) + '.' + j }
    for (const [j, answer] of (row.answers ?? []).entries()) {
      const choice = line.choices![j]
      const id = key + '.pick.' + j
      yield {
        ...parent,
        key: id,
        kind: 'choice',
        when: flags(answer),
        effects: join(write(answer.send), choice.encounter && 'battle → ' + choice.encounter),
      }
      if (answer.reply) yield { ...location, kind: 'reply', key: id + '.reply', parent: id }
    }
  }
}

function* guide(place: string, battle?: string): Generator<Cue> {
  const { encounter, set, onSpare, onDefeat } = challenge(battle)
  const loc = { place, actor: 'guide' }
  yield { ...loc, key: 'guide', kind: 'label', trigger: 'key' }
  yield { ...loc, key: 'hello', kind: 'line', parent: 'guide', when: '!' + set }
  yield { ...loc, key: 'yes', kind: 'choice', parent: 'hello', effects: 'battle → ' + encounter }
  yield { ...loc, key: 'no', kind: 'choice', parent: 'hello' }
  yield { ...loc, key: 'safe', kind: 'line', parent: 'guide', when: onSpare }
  yield { ...loc, key: 'quiet', kind: 'line', parent: 'guide', when: onDefeat }
}

function object(p: Piece, place: string): Cue {
  const { id, act, show, watch, route: r } = p
  const visibility =
    show === 'always'
      ? ''
      : show === 'on'
        ? watch
        : show === 'off'
          ? '!' + watch
          : show === 'before'
            ? '!done'
            : show
  const field = act === 'door' && r?.require ? (r.unless ? '!' : '') + r.require : undefined
  const edge =
    act === 'door' && r ? 'door' + (field ? ' [' + field + ']' : '') + ' → ' + r.to : undefined
  return {
    place,
    actor: id,
    key: id,
    kind: act,
    trigger: act === 'idle' ? '' : p.sensor,
    when: join(visibility, flags(p)),
    effects: join(
      edge,
      act === 'shop' && p.shop && 'shop → ' + p.shop,
      act !== 'idle' && p.write !== 'none' && write({ channel: p.channel, write: p.write }),
    ),
  }
}

/** @brief 物件的默认文本可能被分支取代。门的条件标在通行边，默认文本只用于锁门。 */
export function* mapCues(d: Draft): Generator<Cue> {
  for (const [place, room] of districts(d)) {
    yield { place, kind: 'room', key: 'map.' + place }
    if (room.map.guide !== false) yield* guide(place, room.map.talkBattle)
    for (const p of room.pieces ?? []) {
      yield object(p, place)
      if (p.label || p.act === 'door')
        yield { place, actor: p.id, key: p.id + '.label', parent: p.id, kind: 'label' }
      yield* speech(p, place)
    }
  }
}
