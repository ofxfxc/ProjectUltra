/** @file 已知系统事件的类型契约。项目可通过 Topic 声明自己的强类型通道。 */
import type { AnimationEvents } from '../motion/model.ts'
import type { TriggerEvents } from '../logic/triggers.ts'
import type { UtilityEvents } from '../logic/utility.ts'
import type { StateEvents } from '../logic/model.ts'
import type { CheckpointEvents } from '../archive.ts'
import type { LootEvents } from '../world/loot.ts'
import type { CameraEvents } from '../view/events.ts'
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
  extends AnimationEvents,
    UtilityEvents,
    TriggerEvents,
    StateEvents,
    CheckpointEvents,
    LootEvents,
    CameraEvents,
    PanelEvents,
    CampaignEvents,
    WorldEvents,
    BattleEvents,
    ArenaEvents,
    ParticleEvents,
    ActivityEvents {
  /** @brief 共享时钟已前进。监听后每个活动模拟步派发一次。 */
  'simulation:step': { dt: number; phase: SimulationPhase; time: number }
  /** @brief 内容和启动插件就绪，即将激活初始房间。 */
  'game:start': { game: Game }
  /** @brief 语言已切换。可刷新缓存的排版和文案。 */
  'locale:change': { game: Game; locale: string; previous: string }
  /** @brief 存档数据已切换，房间和待恢复的战斗即将激活。 */
  'game:restore': { game: Game }
  /** @brief 活动战斗已释放，即将清理游戏作用域。 */
  'game:dispose': { game: Game }
  /** @brief 插件安装完成。 */
  'plugin:load': { id: string }
  /** @brief 插件即将卸载。此次回调结束后清理插件资源。 */
  'plugin:unload': { id: string }
  /** @brief 命名空间内的值已改变。battle 存在时来自战斗草稿。 */
  'memory:change': Change & { battle?: Encounter }
  /** @brief 战斗配置就绪，各敌人即将入场。 */
  'battle:start': { battle: Encounter }
  /** @brief 即将以当前检查点重试，可拦截本次重开。 */
  'battle:retry': { battle: Encounter; attempt: number; assisted: boolean }
  /** @brief 剧情战斗结果已确认。此时仍可写入待提交的战斗记忆。 */
  'battle:result': { battle: Encounter; result: 'won' | 'lost' | 'escaped' }
  /** @brief 旧战斗已释放，地图对白或探索已恢复。 */
  'battle:closed': { game: Game; battle: Encounter; result: 'won' | 'lost' | 'escaped' }
  /** @brief 战斗即将释放。独立练习和重试替换也会触发。 */
  'battle:dispose': { battle: Encounter }
  /** @brief 给纯数据剧本或跨插件约定的开放通道。 */
  [key: `user:${string}`]: unknown
}
