/** @file 同一组图像用于地图和战斗。收到事件后可以切换常态，回到地图后根据进度选择位置。 */
import type { ArtBook, ArtBinding, ArtRoute } from '../../author/index.ts'
import type { Locale } from '../project/draft.ts'
import { puppet } from '../art/duet/index.ts'
import { theatre } from '../art/duet/hall.ts'
import { seats, ticket } from '../art/duet/props.ts'
import { duetText as t } from './duet-lines.ts'

function actor(source: string): ArtBinding {
  const sun = source === 'day'
  const sound = sun ? 'sound/bellLow' : 'sound/bellHigh'
  function reaction(input: string, safe: boolean): ArtRoute {
    return safe
      ? { input, clip: 'smile', stance: 'wait', outputs: [{ cue: 'glint', signal: sound }] }
      : { input, clip: 'startle', stance: 'alone', outputs: [{ cue: 'snap', signal: 'sound/door' }] }
  }
  return {
    source,
    scale: 2,
    routes: [
      { input: 'act', clip: 'bow', outputs: [{ cue: 'bend', signal: sound }] },
      { input: 'volley', clip: 'volley' },
      { input: 'targetAct', clip: 'reach', until: 'targetExit' },
      reaction('mateSpared', true),
      reaction('matePacified', true),
      reaction('mateDefeated', false),
      reaction('mateFrozen', false),
    ],
  }
}
export function theatreArt(tag: Locale): ArtBook {
  const bindings: Record<string, ArtBinding> = {
    'npc/prop-hall': { source: 'hall', scale: 2 },
    'npc/prop-sun': {
      source: 'day',
      scale: 1,
      flip: true,
      routes: [{ input: 'switch/B/on', clip: 'bow' }],
    },
    'npc/prop-moon': { source: 'night', scale: 1, routes: [{ input: 'switch/B/on', clip: 'bow' }] },
    'npc/prop-dawn': { source: 'day', scale: 1, aliases: { idle: 'ready' } },
    'npc/prop-dusk': { source: 'night', scale: 1, aliases: { idle: 'ready' }, flip: true },
    'npc/guide': { source: 'box', scale: 1, routes: [{ input: 'interact', clip: 'punch' }] },
    'portrait/guide': { source: 'box', scale: 1 },
    'enemy/enemy-0': actor('day'),
    'enemy/enemy-1': actor('night'),
  }
  for (let i = 0; i < 6; i++) bindings['npc/prop-seat' + i] = { source: 'chair', scale: 2 }
  return {
    format: 'ultra.art/1',
    sources: [
      { id: 'day', name: t.day[tag], asset: puppet('day') },
      { id: 'night', name: t.night[tag], asset: puppet('night') },
      { id: 'hall', name: t.stage[tag], asset: theatre() },
      { id: 'chair', name: t.chair[tag], asset: seats() },
      { id: 'box', name: t.box[tag], asset: ticket() },
    ],
    bindings,
  }
}
