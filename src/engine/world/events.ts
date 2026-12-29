/** @file 地图、剧本和场景钩子。所有目标名都相对当前房间。 */
import type { World } from '../world.ts'
import type { Choice, Dialogue, Direction, Event, Line, NPC, Point, Room, Verdict } from './model.ts'
import type { FieldSignal } from './pursuit.ts'
import type { SaveValue } from '../events/memory.ts'

/** @brief 条件函数只根据本次计算的快照求值，恢复存档时同样可用。 */
export interface StoryFacts {
  has: (flag: string) => boolean
  value: (variable: string) => number
  read: (space: string, key: string) => SaveValue | undefined
}

/** @brief 已选取的剧情动作。自动台词、选择、战后结果和手动写入走同一条管线。 */
export interface StoryAction {
  world: World
  event: Event
  npc?: string
  verdict?: Verdict
}

/** @brief 允许在交互前取消、在提交前改选分支。index 为可见下标。 */
export interface DialogueDecision {
  world: World
  npc: string
  line: Line
  index: number
  choice?: Choice
}

/** @brief 房间切换请求，执行前可改目的地、出生点和朝向。 */
export interface Travel {
  world: World
  from: string
  to: string
  spawn?: Point
  facing?: Direction
}

/** @brief 可拦截的探索输入及步长。 */
export interface WorldInput {
  world: World
  dt: number
  held: ReadonlySet<string>
  pressed: ReadonlySet<string>
}

/** @brief 地图、场景、剧情控制和追击的内置事件。 */
export interface WorldEvents {
  'world:input': WorldInput
  'world:step': WorldInput
  'room:before': Travel
  'room:leave': Travel
  'room:enter': { world: World; room: Room; from?: string; reason: 'start' | 'travel' | 'restore' }
  'npc:before': { world: World; npc: NPC; source: 'key' | 'contact' | 'script' }
  'npc:signal': { world: World; npc: NPC; signal: FieldSignal }
  'npc:interact': { world: World; npc: NPC; source: 'key' | 'contact' | 'script' }
  'dialogue:line': { world: World; npc: string; line: Dialogue }
  'dialogue:focus': { world: World; npc: string; index: number }
  'dialogue:before': DialogueDecision
  'dialogue:commit': DialogueDecision
  'dialogue:end': { world: World; npc: string }
  'script:before': StoryAction
  'script:after': StoryAction
  'shop:open': { world: World; id: string }
  'shop:close': { world: World; id: string }
  'scene:start': { world: World; id: string }
  'scene:end': { world: World; id: string; skipped: boolean }
}
