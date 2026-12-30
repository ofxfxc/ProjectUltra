/** @file 以任意命名的数值通道表达关节、镜头偏移、界面或图层参数。 */
import type { Clip, Keyframe, Marker } from '../animation.ts'
import type { GameScope, SimulationPhase } from '../events/game-events.ts'
import type { SceneSnapshots } from '../world/snapshots.ts'

/** @brief 同一轨道的每个姿势必须含相同通道。 */
export type Pose<K extends string = string> = Readonly<Record<K, number>>

/** @brief 可手动更新，或绑定一个或多个场景时钟。角度通道按弧度走最短路径。 */
export interface PoseOptions<K extends string = string> {
  id: string
  clips: Readonly<Record<string, Clip<Pose<K>>>>
  initial: string
  angles?: readonly K[]
  phases?: readonly SimulationPhase[]
  snapshots?: SceneSnapshots
  snapshotKey?: string
}

/** @brief 跨动画轨道的事件视图。 */
export interface PoseView {
  readonly id: string
  readonly name: string
  readonly scope: GameScope
  readonly pose: Pose
  readonly frame: number
  readonly done: boolean
}

/** @brief 过渡按当前播放倍率计算。重复设置相同片段时默认继续播放。 */
export interface Blend {
  duration?: number
  ease?: Keyframe[2]
  restart?: boolean
}

/** @brief 一次片段切换的请求。 */
export interface PlayRequest extends Blend {
  readonly track: PoseView
  readonly from: string
  to: string
}

/** @brief 以动画轨道 ID 作为目标。仅逻辑更新发出帧标记。 */
export interface AnimationEvents {
  /** @brief 显式切换片段前可修改目标、过渡时间或取消。 */
  'animation:before': PlayRequest
  /** @brief 显式切换或自动衔接到下一段动画。 */
  'animation:play': { track: PoseView; from: string; to: string }
  /** @brief 到达关键帧。at 为在这次 step 中经过的实际秒数。 */
  'animation:cue': Marker & { track: PoseView }
  /** @brief 播放完最后一帧并停住。 */
  'animation:end': { track: PoseView; clip: string }
}
