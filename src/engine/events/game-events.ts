/** @file 已知系统事件的类型契约。项目可通过 Topic 声明自己的强类型通道。 */
import type { PanelEvents } from '../panels.ts'
import type { CampaignEvents } from '../transactions.ts'
import type { ActivityEvents } from './activity.ts'
import type { ParticleEvents } from '../particles.ts'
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

/** @brief 逻辑步所属场景。扩展的小型活动可以用自定义字符串作为通道名。 */
export type SimulationPhase =
  | 'world'
  | 'battle'
  | 'arena'
  | 'practice'
  | 'dialogue'
  | 'inventory'
  | 'scene'
  | 'result'
  | 'activity'
  | `user:${string}`

/** @brief 一次模拟步只由当前独占输入的子系统推进。不会在静态重绘中调用。 */
export function advanceTime(events: GameBus, dt: number, phase: SimulationPhase) {
  events.clock.advance(dt)
  if (events.listening('simulation:step'))
    events.emit('simulation:step', { dt, phase, time: events.clock.time }, phase)
}

/** @brief 公开的同步事件。before 类信号在默认效果之前派发，允许取消或修改参数。 */
export interface GameEvents
  extends PanelEvents,
    CampaignEvents,
    WorldEvents,
    BattleEvents,
    ArenaEvents,
    ParticleEvents,
    ActivityEvents {
  'simulation:step': { dt: number; phase: SimulationPhase; time: number }
  'game:start': { game: Game }
  'locale:change': { game: Game; locale: string; previous: string }
  'game:restore': { game: Game }
  'game:dispose': { game: Game }
  'plugin:load': { id: string }
  'plugin:unload': { id: string }
  'memory:change': Change & { battle?: Encounter }
  'battle:start': { battle: Encounter }
  'battle:retry': { battle: Encounter; attempt: number; assisted: boolean }
  'battle:result': { battle: Encounter; result: 'won' | 'lost' | 'escaped' }
  /** @brief 剧情结果已提交，旧战斗已释放，地图恢复了对白或自由移动。可在此衔接后续事件。 */
  'battle:closed': { game: Game; battle: Encounter; result: 'won' | 'lost' | 'escaped' }
  'battle:dispose': { battle: Encounter }
  /** @brief 给纯数据剧本或跨插件约定的开放通道。 */
  [key: `user:${string}`]: unknown
}
