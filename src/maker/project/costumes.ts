/** @file 把物件的信号与美术请求对接。只改变绘制，不更改碰撞、状态或掉落。 */
import type { ArtBook } from '../../author/index.ts'
import type { Plugin } from '../../engine/index.ts'
import { applyArt, type Costume, type CostumeView } from '../../player/index.ts'
import { fixturePose } from './receipt.ts'

/** @brief 上一次切换后 400 毫秒内按进度播放过渡，没有相应标签则回退到稳定状态。 */
export function fixtureArt(pick: Costume, view: Readonly<CostumeView>) {
  if (view.place !== 'npc') return
  const { active, changed } = fixturePose(view.game.world, view.npc)
  if (active === undefined) return
  pick.poses.unshift({ name: active ? 'on' : 'off' })
  if (changed !== undefined)
    pick.poses.unshift({ name: active ? 'turnOn' : 'turnOff', progress: changed / 0.4 })
}

/** @brief 与美术编辑器和 DOM 无关的游戏内插件。优先级较低，便于作者覆盖。 */
export function costumes(book: ArtBook): Plugin {
  return {
    id: 'pier/art',
    api: 1,
    setup: (api) => applyArt(api, book, { priority: -10, plan: fixtureArt }),
  }
}
