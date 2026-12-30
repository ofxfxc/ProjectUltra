/** @file 可独立于战斗和地图使用的事件系统。 */
export { DelayedSignals, type DelayedSignal } from './delayed.ts'
export { Diagnostics, type Incident, type EventRecord } from './diagnostics.ts'
export { Dice } from './dice.ts'
export { Timeline, type Moment, type Alarm, type Schedule, type Rhythm } from './clock.ts'
export { EventScope } from './scope.ts'
export { Lifetime, type Cancel } from './lifetime.ts'
export {
  EventBus,
  Topic,
  Signal,
  type EventKey,
  type EventTargetId,
  type Payload,
  type Listen,
} from './bus.ts'
export { bindEach, type Discover } from './bind.ts'
export {
  bindQuery,
  bindWhen,
  type Match,
  type Query,
  type QueryTriggers,
  type Binding,
} from './query.ts'
export { Flow, type Task } from './flow.ts'
export {
  Memory,
  copyValue,
  type MemorySpace,
  type MemorySave,
  type Change,
  type SaveValue,
} from './memory.ts'
export {
  advanceTime,
  type SimulationPhase,
  type GameEvents,
  type GameScope,
  type GameBus,
} from './game-events.ts'
export { Pipeline, type Transform } from './pipeline.ts'
export {
  Activity,
  topActivity,
  routeActivity,
  type ActivityOptions,
  type ActivityInput,
  type ActivityEvents,
  type ActivityEnd,
  type EndReason,
} from './activity.ts'
