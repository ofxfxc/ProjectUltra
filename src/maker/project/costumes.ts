/** @file 把物件的信号与美术请求对接。只改变绘制，不更改碰撞、状态或掉落。 */
import type { ArtBook } from '../../author/index.ts'
import type { Encounter, World, Plugin } from '../../engine/index.ts'
import { applyArt, type SpriteDirector, type Costume, type CostumeView } from '../../player/index.ts'
import { fixturePose } from './receipt.ts'

const directions = new WeakMap<World | Encounter, SpriteDirector>()

/** @brief 同一个剧本可以被独立的预览、试玩和插件多次装载。状态跟随这次房间或战斗的作用域。 */
export function assignDirector(stage: World | Encounter, director: SpriteDirector) {
  directions.set(stage, director)
  director.scope.own(() => {
    if (directions.get(stage) === director) directions.delete(stage)
  })
}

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
    setup: (api) =>
      applyArt(api, book, {
        priority: -10,
        plan(pick, view) {
          fixtureArt(pick, view)
          directions.get('battle' in view ? view.battle : view.game.world)?.adapt(pick)
        },
      }),
  }
}
