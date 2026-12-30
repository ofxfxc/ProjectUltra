/** @file 《散场以后》的美术册。四人共用动作约定，NPC、头像和战斗绑定各自独立。 */
import type { ArtBook, ArtRoute, ArtBinding } from '../../author/index.ts'
import type { Locale } from '../project/schema.ts'
import { label } from './film-lines.ts'
import { facade } from '../art/film/facade.ts'
import { audience, silver } from '../art/film/hall.ts'
import { pavement, carpet } from '../art/film/floor.ts'
import { booth } from '../art/film/booth.ts'
import { departure, reflection } from '../art/film/station.ts'
import { heron } from '../art/film/heron.ts'
import { seat } from '../art/film/seat.ts'
import { echo } from '../art/film/echo.ts'
import { operator } from '../art/film/operator.ts'
import { portal, lamp, tin, remnants } from '../art/film/props.ts'
import { wanFace, kipFace } from '../art/film/auditors.ts'
import { usherFace, crabFace, operatorFace } from '../art/film/staff.ts'
const sources = {
  wanFace,
  kipFace,
  usherFace,
  crabFace,
  operatorFace,
  facade,
  audience,
  booth,
  silver,
  pavement,
  carpet,
  heron,
  seat,
  echo,
  operator,
  departure,
  reflection,
  portal,
  lamp,
  tin,
  remnants,
}
type Source = keyof typeof sources
const library: Partial<Record<Source, ReturnType<typeof lamp>>> = {}

function cast(source: string, index: number): ArtBinding {
  const react = (input: string, safe: boolean): ArtRoute =>
    safe ? { input, clip: 'bow', stance: 'ready' } : { input, clip: 'hurt', stance: 'alone' }
  const sound = ['shutter', 'bellLow', 'bellHigh', 'projector'][index]
  return {
    source,
    scale: 2,
    routes: [
      { input: 'act', clip: 'bow', outputs: [{ cue: 'nod', signal: 'sound/' + sound }] },
      { input: 'volley', clip: 'volley' },
      { input: 'targetAct', clip: 'alert', until: 'targetExit' },
      { input: 'targetAttack', clip: 'alert', until: 'targetExit' },
      react('mateSpared', true),
      react('matePacified', true),
      react('mateFrozen', false),
      react('mateDefeated', false),
    ],
  }
}

/** @brief 重复打开剧本可复用不可变的像素，每一份工程都有自己的命名、路由和绑定。 */
export function filmArt(locale: Locale): ArtBook {
  const bindings: Record<string, ArtBinding> = {}
  const put = (id: string, source: Source, scale = 1, extra: Partial<ArtBinding> = {}) => {
    bindings['npc/prop-' + id] = { source, scale, ...extra }
  }
  for (const [i, id] of (['facade', 'audience', 'booth', 'silver'] as const).entries()) {
    put(id, id, 2)
    put(
      'aisle' + i,
      i ? 'carpet' : 'pavement',
      2,
      i < 2 ? {} : { aliases: { idle: i === 2 ? 'booth' : 'screen' } },
    )
    put('lamp' + i, 'lamp', 2)
    if (i > 0) put('west' + i, 'portal', 2, { flip: true })
    if (i < 3) put('east' + i, 'portal', 2)
  }
  for (const [i, id] of (['heron', 'seat', 'echo', 'operator'] as const).entries()) {
    put(id, id, 1, { routes: [{ input: 'interact', clip: 'bow' }] })
    const face = ['usherFace', 'seat', 'crabFace', 'operatorFace'][i]
    bindings['portrait/prop-' + id] = { source: face, scale: i === 1 ? 1 : 2 }
    bindings['enemy/enemy-' + i] = cast(id, i)
  }
  put('waiting', 'seat')
  put('return', 'heron', 1, { aliases: { idle: 'ready' } })
  bindings['portrait/prop-return'] = { source: 'usherFace', scale: 2 }
  bindings['portrait/0'] = { source: 'wanFace', scale: 2 }
  bindings['portrait/1'] = { source: 'kipFace', scale: 2 }
  put('tin', 'tin', 2)
  put('bolts', 'remnants')
  put('lost', 'remnants', 1, { aliases: { idle: 'crack' } })
  for (const [id, clip] of [
    ['poster', 'notice'],
    ['desk', 'desk'],
    ['page', 'page'],
    ['last', 'page'],
  ])
    put(id, 'remnants', 2, { aliases: { idle: clip } })
  return {
    format: 'ultra.art/1',
    sources: (Object.keys(sources) as Source[]).map((id) => ({
      id,
      name: label[id][locale],
      asset: (library[id] ??= sources[id]()),
    })),
    bindings,
  }
}
