/** @file 可中断、可续接的镜头轨道。位姿由模拟时钟推进，跟随和抖动作为非破坏性变换叠加。 */
import { focusPoint } from './follow.ts'
import type { Position3 } from './projection.ts'
import { curve } from '../animation.ts'
import type { GameScope, SimulationPhase } from '../events/game-events.ts'
import { Pipeline } from '../events/pipeline.ts'
import { Projection, flatView, poseFields, validatePose, type CameraPose } from './projection.ts'
import type { CameraMove, CameraFrame } from './events.ts'

type Ease = CameraMove['ease']
type Move = {
  id: string
  from: CameraPose
  to: CameraPose
  duration: number
  elapsed: number
  ease: Ease
}
type Segment = Move & { sample: (time: number) => number }

/** @brief 默认只在地图模拟时运动。传 false 改为手动 step，或选择任意多个场景时钟。 */
export interface CameraOptions {
  id?: string
  pose?: Partial<CameraPose>
  phases?: readonly SimulationPhase[] | false
}

function pose(start: CameraPose, patch: Partial<CameraPose>) {
  const p = { ...start }
  for (const k of poseFields) if (Object.hasOwn(patch, k)) p[k] = patch[k]!
  validatePose(p)
  return Object.freeze(p)
}

function segment(data: Move): Segment {
  const { duration, elapsed, ease, id } = data
  if (
    typeof id !== 'string' ||
    !id ||
    ![duration, elapsed].every(Number.isFinite) ||
    elapsed < 0 ||
    duration < elapsed ||
    !['linear', 'hold', 'in', 'out', 'smooth'].includes(ease)
  )
    throw new RangeError('无效的相机过渡')
  const sample = duration ? curve([0, 0, ease], [duration, 1]) : () => 1
  return { ...data, sample }
}

function interpolate(s: Segment) {
  if (s.elapsed >= s.duration) return s.to
  const k = s.sample(s.elapsed)
  const p = { ...s.from }
  for (const key of poseFields) p[key] = s.from[key] * (1 - k) + s.to[key] * k
  return Object.freeze(p)
}

/** @brief 在一个事件作用域内控制任意画面或视口，可作为 world.snapshots 的组件。 */
export class CameraRig {
  readonly scope: GameScope
  readonly id: string
  readonly effects: Pipeline<CameraPose, CameraRig>
  private base: CameraPose
  private motion?: Segment
  private serial = 0
  private label = ''

  constructor(owner: GameScope, options: CameraOptions = {}) {
    this.id = options.id ?? 'main'
    if (!this.id) throw new RangeError('镜头缺少 ID')
    this.base = pose(flatView, options.pose ?? {})
    this.scope = owner.fork()
    this.scope.own(() => {
      this.motion = undefined
    })
    this.effects = new Pipeline(this.scope, 'camera.' + this.id, validatePose)
    const phases = options.phases ?? ['world']
    if (phases)
      this.scope.on('simulation:step', ({ data }) => {
        if (phases.includes(data.phase)) this.step(data.dt)
      })
  }
  /** @brief 叠加表现效果之前的位姿，可用于保存、计算和过场衔接。 */
  get pose() {
    return this.base
  }
  /** @brief 最近接收的镜头动作标识。 */
  get shot() {
    return this.label
  }
  get moving() {
    return !!this.motion
  }
  get progress() {
    return this.motion?.duration ? this.motion.elapsed / this.motion.duration : 1
  }

  /** @brief 拷贝目标坐标并交给事件拦截。跟随脚本应在逻辑步内调用，绘制不发起取样。 */
  aim(subject: string, at: Position3) {
    if (this.scope.disposed) return
    const point = focusPoint(at)
    if (!this.scope.events.wants('camera:aim')) return point
    return this.scope.request(
      'camera:aim',
      { camera: this, subject, point },
      (data) => {
        try {
          return focusPoint(data.point)
        } catch (error) {
          this.scope.diagnostics.fault(
            'camera',
            this.id + '/aim',
            error,
            this.scope.owner,
            this.scope.events.current,
          )
        }
      },
      this.id,
    )
  }

  /** @brief 在同一帧重用返回值，使画面与拾取使用完全一致的投影。 */
  projection() {
    return new Projection(this.effects.sample(this.base, this))
  }

  /** @brief 立即切换或从当前状态开始过渡。角度按作者给出的弧度插值，可执行多圈旋转。 */
  move(id: string, to: Partial<CameraPose>, duration = 0, ease: Ease = 'smooth'): boolean {
    const serial = this.serial
    return (
      this.scope.request(
        'camera:before',
        { camera: this, id, to: { ...to }, duration, ease },
        (request) => {
          if (serial !== this.serial) return false
          const from = this.base
          const next = segment({
            id: request.id,
            from,
            to: pose(from, request.to),
            duration: request.duration,
            elapsed: 0,
            ease: request.ease,
          })
          if (this.motion) {
            this.finish('replaced')
            if (this.scope.disposed || this.serial !== serial + 1) return false
          }
          this.serial++
          this.label = next.id
          this.motion = next
          if (!next.duration) this.base = next.to
          this.scope.emit('camera:start', this.frame(), this.id)
          if (!next.duration && this.motion === next && !this.scope.disposed) this.finish('complete')
          return true
        },
        this.id,
      ) ?? false
    )
  }

  /** @brief 手动推进时以秒为单位，在自动时钟下无需调用。 */
  step(dt: number) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('无效的镜头步长')
    const s = this.motion
    if (this.scope.disposed || !s || !dt) return
    s.elapsed = Math.min(s.duration, s.elapsed + dt)
    if (s.duration - s.elapsed <= 1e-10) s.elapsed = s.duration
    this.base = interpolate(s)
    if (this.scope.events.wants('camera:step')) this.scope.emit('camera:step', this.frame(), this.id)
    if (s.elapsed >= s.duration && s === this.motion && !this.scope.disposed) this.finish('complete')
  }
  /** @brief 停在当前画面，或直接完成剩余转场。 */
  stop(complete = false) {
    if (!this.motion || this.scope.disposed) return false
    if (complete) {
      this.motion.elapsed = this.motion.duration
      this.base = this.motion.to
    }
    this.finish(complete ? 'complete' : 'cancelled')
    return true
  }
  private frame(): CameraFrame {
    return { camera: this, id: this.label, pose: this.pose, progress: this.progress }
  }
  private finish(reason: 'complete' | 'replaced' | 'cancelled') {
    const frame = this.frame()
    this.motion = undefined
    this.serial++
    this.scope.emit('camera:end', { ...frame, reason }, this.id)
  }
  /** @brief 可直接绑定到场景快照。只包含数值、动作和进度，不序列化变换函数。 */
  save() {
    const s = this.motion
    return {
      version: 1,
      pose: { ...this.base },
      shot: this.label,
      motion:
        s && s.duration > 0 && s.elapsed < s.duration
          ? {
              id: s.id,
              from: { ...s.from },
              to: { ...s.to },
              elapsed: s.elapsed,
              duration: s.duration,
              ease: s.ease,
            }
          : null,
    }
  }
  /** @brief 恢复验证过的相机状态，不重放已经经过的开始或结束事件。 */
  restore(raw: unknown) {
    if (this.scope.disposed || !raw || typeof raw !== 'object') return false
    try {
      const d = raw as ReturnType<CameraRig['save']>
      if (d.version !== 1 || typeof d.shot !== 'string') return false
      validatePose(d.pose)
      let next: Segment | undefined
      if (d.motion !== null) {
        const m = d.motion
        if (m.id !== d.shot || m.elapsed >= m.duration) return false
        validatePose(m.from)
        validatePose(m.to)
        next = segment({
          id: m.id,
          duration: m.duration,
          elapsed: m.elapsed,
          ease: m.ease,
          from: pose(flatView, m.from),
          to: pose(flatView, m.to),
        })
      }
      this.base = next ? interpolate(next) : pose(flatView, d.pose)
      this.motion = next
      this.label = d.shot
      this.serial++
      return true
    } catch {
      return false
    }
  }
  dispose() {
    this.scope.dispose()
    this.motion = undefined
  }
}
