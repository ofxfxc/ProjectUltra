/** @file 将作品里的分镜注册为游戏作用域内可覆盖的普通过场。 */
import type { ArtBook } from '../../author/index.ts'
import type { Plugin } from '../../engine/index.ts'
import { styles, createStoryboard, sfx, type Storyboard } from '../../player/index.ts'
import type { Piece } from './pieces.ts'
import { reelId } from './conversation.ts'
import { resolveReel } from './reel.ts'

/** @brief 每一行的每次播放都有独立的时钟。一个图集可以跨房间、角色和过场共用。 */
export function storyboards(pieces: readonly Piece[], art?: ArtBook): Plugin | undefined {
  const scenes = new Map<string, Storyboard>()
  for (const p of pieces) {
    if (p.act !== 'talk') continue
    for (const [i, row] of (p.speech ?? []).entries()) {
      if (!row.reel) continue
      const id = reelId(p, i)
      scenes.set(
        id,
        resolveReel(row.reel, (_, index) => '@' + id + '.' + index),
      )
    }
  }
  if (!scenes.size) return
  const sources = new Map(art?.sources.map(({ id, asset }) => [id, asset]))
  return {
    api: 1,
    id: 'pier/storyboards',
    setup(scope) {
      styles.scene.patch(
        scope,
        (base, { id }) => {
          const scene = scenes.get(id)
          if (!scene) return base
          return {
            create: (name, game) =>
              createStoryboard(name, scene, {
                i18n: game.i18n,
                game,
                lookup: (source) => sources.get(source),
                play: sfx,
              }),
          }
        },
        -10,
      )
    },
  }
}
