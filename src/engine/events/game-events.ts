/** @file 已知系统事件的类型契约。项目可通过 Topic 声明自己的强类型通道。 */
import type { ArenaEvents } from '../arena/events.ts'
import type { BattleEvents } from '../encounter/events.ts'
import type { WorldEvents } from '../world/events.ts'
import type { Game } from '../game.ts'
import type { Encounter } from '../encounter.ts'
import type { Change } from './memory.ts'
import type { EventBus } from './bus.ts'
import type { EventScope } from './scope.ts'

/** @brief 由同一游戏实例、独立遭遇或地图共享的事件通道。 */
export type GameBus = EventBus<GameEvents>
/** @brief 游戏事件的有界订阅。 */
export type GameScope = EventScope<GameEvents>

/** @brief 公开的同步事件。before 类信号在默认效果之前派发，允许取消或修改参数。 */
export interface GameEvents extends WorldEvents, BattleEvents, ArenaEvents {
  'game:start': { game: Game }
  'game:restore': { game: Game }
  'game:dispose': { game: Game }
  'plugin:load': { id: string }
  'plugin:unload': { id: string }
  'memory:change': Change & { battle?: Encounter }
  'battle:start': { battle: Encounter }
  'battle:retry': { battle: Encounter; attempt: number; assisted: boolean }
  'battle:result': { battle: Encounter; result: 'won' | 'lost' | 'escaped' }
  'battle:dispose': { battle: Encounter }
  /** @brief 给纯数据剧本或跨插件约定的开放通道。 */
  [key: `user:${string}`]: unknown
}
