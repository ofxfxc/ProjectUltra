/** @file 地图对象的行为生存期。只在作者需要时注册查询，不改变寻路和碰撞循环。 */
import type { GameScope, GameEvents } from '../events/game-events.ts'
import { bindQuery, type QueryTriggers } from '../events/query.ts'
import type { Cancel } from '../events/lifetime.ts'
import type { NPC } from './model.ts'
import type { World } from '../world.ts'

/** @brief 一次可见期间的对象。位置读取 npc，识别实体用 definition，行为与监听交由 scope 回收。 */
export interface ObjectLife {
  readonly world: World
  readonly room: string
  readonly id: string
  readonly definition: Readonly<NPC>
  readonly npc: Readonly<NPC>
  readonly scope: GameScope
}

/** @internal 房间级安装。标记改变、脚本记忆变化、战斗结束与地图对象替换都可能改变可见集合。 */
export function bindObjects(
  world: World,
  visit: GameScope,
  install: (life: ObjectLife) => void | Cancel,
  options: QueryTriggers<GameEvents>,
) {
  const room = world.room.id
  bindQuery(
    visit,
    {
      name: options.name ?? 'objects/' + room,
      priority: options.priority ?? 100,
      on: ['object:change', 'script:after', 'memory:change', 'battle:closed', ...(options.on ?? [])],
      select: () => world.selectObjects((npc, definition) => ({ npc, definition })),
      key: (row) => row.definition,
    },
    (row, scope) =>
      install({
        world,
        room,
        scope,
        id: row.key.id,
        definition: row.key,
        get npc() {
          return row.current.npc
        },
      }),
  )
}
