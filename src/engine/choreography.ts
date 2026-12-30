/** @file 按脚底坐标编排地图角色、敌人和道具的位置、姿态及表情，不依赖实际渲染器。 */
import { restGait } from './world/gait.ts'
import type { Actor, Direction, Point } from './world/model.ts'
import { facing } from './world/terrain.ts'
import { curve, type Keyframe } from './animation.ts'

/** @brief 一个镜头里的角色动作。省略 to 即原地停留，可以转头、换表情或起跳。 */
export interface Gesture<Pose = string> {
  duration: number
  to?: Point
  dir?: Direction
  pose?: Pose
  pace?: 'walk' | 'run' | 'slide'
  /** @brief 最高离地高度，落点仍为 to。 */
  jump?: number
  /** @brief 片段结束时的不透明度。 */
  opacity?: number
  /** @brief 临时头顶符号，只在本段显示。 */
  emote?: string
  ease?: Keyframe[2]
}

/** @brief 按地面的 y 排遮挡，绘制时再减去 elevation，影子保留在原处。 */
export interface StageActor<Pose = string> extends Actor {
  pose?: Pose
  elevation: number
  opacity: number
  emote?: string
}

type Initial<P> = Point & Partial<Pick<StageActor<P>, 'dir' | 'opacity' | 'pose'>>
type Segment<P> = { end: number; read: (time: number) => StageActor<P> }

function checkPoint(p: Point, opacity: number) {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !(opacity >= 0 && opacity <= 1))
    throw new RangeError('无效的演出坐标或透明度')
}

/**
 * @brief 角色走位轨道。允许跳播、倒放与任意刷新率，不影响地图碰撞或剧情存档。
 * @details 传入 Cutscene 的 elapsed 即可独立播放多条轨道。位移自动计算朝向，也可以指定 dir 倒走。
 */
export class ActorTrack<Pose = string> {
  readonly duration: number
  private readonly clips: Segment<Pose>[] = []
  private readonly final: StageActor<Pose>

  constructor(start: Initial<Pose>, ...parts: Gesture<Pose>[]) {
    let origin: StageActor<Pose> = {
      x: start.x,
      y: start.y,
      dir: start.dir ?? 'down',
      walk: -1,
      running: false,
      elevation: 0,
      opacity: start.opacity ?? 1,
      pose: start.pose,
    }
    let clock = 0
    checkPoint(start, origin.opacity)
    for (const {
      duration,
      to,
      pace,
      dir,
      pose,
      jump = 0,
      emote,
      ease,
      opacity = origin.opacity,
    } of parts) {
      const from = origin
      const { x, y } = to ?? from
      const at = clock,
        end = at + duration
      checkPoint({ x, y }, opacity)
      if (!Number.isFinite(end) || end <= at || !Number.isFinite(jump) || jump < 0)
        throw new RangeError('无效的演出时长或跳跃高度')
      const moving = x !== from.x || y !== from.y
      const walking = moving && pace !== 'slide'
      const length = Math.hypot(x - from.x, y - from.y)
      const direction = dir ?? (moving ? facing(x - from.x, y - from.y) : from.dir)
      const fixedPose = pose ?? from.pose
      const sample = curve([at, 0, ease], [end, 1])
      const read = (time: number) => {
        const f = sample(time),
          u = (time - at) / duration
        return {
          x: from.x + (x - from.x) * f,
          y: from.y + (y - from.y) * f,
          dir: direction,
          walk: walking ? Math.max(0, from.walk) + time - at : -1,
          running: walking && pace === 'run',
          ...(walking && {
            walkPixels: (from.walkPixels ?? 0) + (pace === 'run' ? 0 : Math.abs(f) * length),
            runPixels: (from.runPixels ?? 0) + (pace === 'run' ? Math.abs(f) * length : 0),
          }),
          pose: fixedPose,
          emote,
          opacity: from.opacity + (opacity - from.opacity) * f,
          elevation: 4 * u * (1 - u) * jump,
        }
      }
      this.clips.push({ end, read })
      origin = read(end)
      clock = end
    }
    this.duration = clock
    this.final = { ...origin, elevation: 0, emote: undefined }
    restGait(this.final)
  }

  /** @brief 在给定秒数取样，越界时保持首帧或落地的结束姿势。 */
  sample(time: number): StageActor<Pose> {
    if (!Number.isFinite(time)) throw new RangeError('无效的演出采样时间')
    const active = this.clips.find((clip) => time < clip.end)
    return active ? active.read(Math.max(0, time)) : { ...this.final }
  }
}
