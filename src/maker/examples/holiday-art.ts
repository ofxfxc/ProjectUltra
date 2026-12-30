/** @file 天台美术册。场景、角色和敌人的名字都可以改，物件编号用于跨房间引用。 */
import type { ArtBook, ArtBinding } from '../../author/index.ts'
import type { Locale } from '../project/draft.ts'
import { sign } from './holiday-lines.ts'
import { platform } from '../art/holiday/platform.ts'
import { tram } from '../art/holiday/tram.ts'
import { horizon, cirrus } from '../art/holiday/sky.ts'
import { skyline, blocks } from '../art/holiday/city.ts'
import { windfin } from '../art/holiday/fish.ts'
import { punch } from '../art/holiday/clock.ts'
import { umbrella, scarf } from '../art/holiday/fighter.ts'
import { fixtures } from '../art/holiday/fixtures.ts'
import { linen } from '../art/holiday/linen.ts'
import { cable, windsock } from '../art/holiday/wind.ts'
import { lift } from '../art/holiday/lift.ts'
import { rail, roof, plates } from '../art/holiday/roof.ts'
import { tangFace, micaFace } from '../art/holiday/portrait.ts'
import { tang, mica } from '../art/holiday/walk.ts'

export const skies = ['horizon', 'cirrus', 'skyline', 'blocks', 'cable'] as const
const sources = {
  tram,
  platform,
  windfin,
  punch,
  umbrella,
  scarf,
  fixtures,
  linen,
  tangFace,
  micaFace,
  horizon,
  cirrus,
  skyline,
  blocks,
  cable,
  windsock,
  lift,
  rail,
  roof,
  plates,
  tang,
  mica,
}
type Source = keyof typeof sources
const cache: Partial<Record<Source, ReturnType<typeof tang>>> = {}

export function holidayArt(locale: Locale): ArtBook {
  const bindings: Record<string, ArtBinding> = {}
  const put = (name: string, source: Source, binding: Partial<ArtBinding> = {}) => {
    bindings['npc/prop-' + name] = { source, scale: 2, ...binding }
  }
  for (const i of [0, 1, 2]) {
    for (const key of skies)
      put(key + i, key, {
        dy: key === 'cirrus' || key === 'cable' ? 0 : 40,
        ...((key === 'horizon' || key === 'cirrus' || key === 'skyline') && i === 2
          ? { aliases: { idle: 'night' } }
          : {}),
      })
    put(
      'roof' + i,
      'roof',
      i === 1
        ? { aliases: { idle: 'split', off: 'split', on: 'bridge' } }
        : i === 2
          ? { aliases: { idle: 'night' } }
          : {},
    )
    put('mill' + i, 'fixtures')
    if (i > 0) {
      if (i === 1) put('linen' + i, 'linen')
      put('west' + i, 'fixtures', { aliases: { idle: 'arrows', off: 'dark', on: 'arrows' }, flip: true })
    }
    put('rail' + i, 'rail', i === 1 ? { aliases: { idle: 'split' } } : {})
  }
  for (const [i, source] of (['tangFace', 'micaFace'] as const).entries()) {
    bindings['portrait/' + i] = { source, scale: 2, flip: !!i }
    bindings['card/' + (i ? 'ember' : 'lan')] = { source, scale: 1 }
  }
  for (const [i, source] of (['windfin', 'punch'] as const).entries()) {
    const role = i ? 'clock' : 'wind'
    put(role, source, {
      scale: 1,
      dy: i ? 5 : 13,
      ...(i ? {} : { routes: [{ input: 'interact', clip: 'alert' }] }),
    })
    put(role + 'off', source, { scale: 1, dy: i ? 5 : 13, aliases: { idle: 'ready' } })
    bindings['portrait/prop-' + role] = { source, scale: 1 }
    bindings['enemy/enemy-' + i] = {
      source,
      scale: 2,
      routes: [
        {
          input: 'act',
          clip: 'bow',
          outputs: [{ cue: 'nod', signal: i ? 'sound/bellHigh' : 'sound/evade' }],
        },
        { input: 'volley', clip: 'volley' },
        { input: 'targetAttack', clip: 'alert', until: 'targetExit' },
        { input: 'targetAct', clip: 'bow', until: 'targetExit' },
        { input: 'mateSpared', clip: 'bow', stance: 'ready' },
        { input: 'matePacified', clip: 'bow', stance: 'ready' },
        { input: 'mateDefeated', clip: 'hurt', stance: 'alone' },
        { input: 'mateFrozen', clip: 'hurt', stance: 'alone' },
      ],
    }
  }
  bindings['party/lan'] = { source: 'umbrella', scale: 2 }
  bindings['party/ember'] = { source: 'scarf', scale: 2 }
  put('east1', 'fixtures', { aliases: { idle: 'dark', off: 'dark', on: 'arrows' } })
  put('mail', 'fixtures', { aliases: { idle: 'mail', off: 'mail', on: 'open' } })
  put('mail-prize', 'fixtures', { aliases: { idle: 'tea' } })
  for (const id of ['book', 'manual']) put(id, 'fixtures', { aliases: { idle: 'desk' } })
  put('queue', 'platform')
  put('windsock', 'windsock')
  put('call', 'lift')
  put('up', 'lift')
  put('sun', 'plates', { dy: 24, aliases: { idle: 'solar', off: 'solar', on: 'sunlit' } })
  put('moon', 'plates', { dy: 24, aliases: { idle: 'lunar', off: 'lunar', on: 'moonlit' } })
  for (const [who, source] of [
    ['lan', 'tang'],
    ['ember', 'mica'],
  ] as const)
    bindings['walker/' + who] = { source, scale: 2 }
  return {
    format: 'ultra.art/1',
    bindings,
    sources: (Object.keys(sources) as Source[]).map((id) => ({
      id,
      name: sign[id][locale],
      asset: (cache[id] ??= sources[id]()),
    })),
  }
}
