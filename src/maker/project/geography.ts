/** @file 把单页作者数据编译成普通的引擎房间。地面、巡逻、队形、故事入口各自可选。 */
import type { NPC, Room } from '../../engine/index.ts'
import type { Draft } from './draft.ts'
import { districts } from './atlas.ts'
import { challenge, onstage } from './lineups.ts'
import { phraseKey } from './members.ts'
import { travelArea, wandering } from './placement.ts'
import { plane } from './ground-story.ts'
import { pinned } from './pin.ts'
import { fixture } from './fixtures.ts'

function narrator(d: Draft, id?: string): NPC['lines'] {
  const duel = challenge(id)
  const line = { portrait: 'guide', voice: d.voice, speed: d.rate }
  return [
    {
      ...line,
      text: '@hello',
      unless: duel.set,
      choices: [{ text: '@yes', ...duel }, { text: '@no' }],
    },
    { ...line, text: '@safe', requires: duel.onSpare },
    { ...line, text: '@quiet', requires: duel.onDefeat },
  ]
}

/** @brief 所有地图共用同一份队伍与剧情进度。出发点、向导和追击路径取自各自的配置。 */
export function geography(d: Draft): Room[] {
  return districts(d).map(([id, { map, pieces }]) => {
    const { spawn, ground, post, delay } = map
    const npcs: NPC[] = []
    if (map.guide !== false)
      npcs.push({ id: 'guide', name: '@guide', ...post, lines: narrator(d, map.talkBattle) })
    npcs.push(
      ...wandering(map, '@' + phraseKey(onstage(d, map.hunt)[0].key, 'moth')),
      ...(pieces ?? [])
        .filter((p) => !pinned(p))
        .map((piece) => fixture(piece, !!d.art?.bindings['portrait/' + piece.id])),
    )
    return {
      id,
      spawn,
      bounds: travelArea(map),
      ...(ground ? { tiles: [plane(ground)] } : {}),
      facing:
        map.facing ??
        (map.guide === false
          ? (pieces?.find((p) => p.act === 'door')?.x ?? 0) >= spawn.x
            ? 'right'
            : 'left'
          : post.x >= spawn.x
            ? 'right'
            : 'left'),
      follow: { formation: 'line', delay: delay / 1000 },
      npcs,
    }
  })
}
