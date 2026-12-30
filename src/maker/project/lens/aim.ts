/** @file 对象跟拍。镜头切换时从当前有效焦点起步，手动取消或再次切换不会跳回旧目标。 */
import { sceneSubjects, type Point3, type CameraRig, type World } from '../../../engine/index.ts'
import { lookAt, tracker, type TrackSettings } from './track.ts'
import type { Shot } from './model.ts'

/** @brief 用所有在队成员的平均脚底作为构图目标；预留视线方向取自队长。 */
export function subject(w: World, id: string) {
  const p = w.hero
  switch (id) {
    case '$hero':
      return p
    case '$ally1':
      return w.followers[0]
    case '$party': {
      const allies = w.followers
      let x = p.x,
        y = p.y
      for (const a of allies) {
        x += a.x
        y += a.y
      }
      return { x: x / (allies.length + 1), y: y / (allies.length + 1), dir: p.dir }
    }
    default:
      return sceneSubjects(w).find((a) => a.id === id)
  }
}

/** @brief 共用的跟拍目标与离场处理。空值表示沿用最后一次成功取样。 */
export function readAim(w: World, shot?: Shot) {
  const t = shot?.track
  const id = t?.actor ?? '$hero'
  const found = subject(w, id)
  if (found) return { id, at: lookAt(found, t?.lead) }
  if (t?.lost === 'hero') return { id: '$hero', at: lookAt(w.hero, t.lead) }
  if (t?.lost === 'frame' && shot) return { id: shot.id, at: lookAt(shot) }
}
function same(a?: TrackSettings, b?: TrackSettings) {
  return (
    a === b ||
    !!(
      a &&
      b &&
      a.actor === b.actor &&
      a.marginX === b.marginX &&
      a.marginY === b.marginY &&
      a.lead === b.lead &&
      a.lost === b.lost &&
      a.halfLife === b.halfLife
    )
  )
}
function between(a: Point3, b: Point3, t: number): Point3 {
  return { x: a.x * (1 - t) + b.x * t, y: a.y * (1 - t) + b.y * t, z: a.z * (1 - t) + b.z * t }
}
function point(p: Point3) {
  return p && typeof p === 'object' && !Array.isArray(p) && [p.x, p.y, p.z].every(Number.isFinite)
}

/** @brief 一个房间共享一条可续接的焦点轨。只在模拟时推进，绘制调用只读位置。 */
export class LensAim {
  private current?: Shot
  private readonly w: World
  private readonly rig: CameraRig
  private source?: Point3
  private ratio = 1
  private motion: ReturnType<typeof tracker>
  constructor(w: World, rig: CameraRig) {
    this.w = w
    this.rig = rig
    this.motion = tracker(w.hero)
  }

  private get direct() {
    return !this.current?.track && !this.rig.scope.events.wants('camera:aim')
  }
  /** @brief 目标暂时离场时，可保持上一位置、返回领队或沿用机位自身的焦点。 */
  private sample() {
    const target = readAim(this.w, this.current)
    if (target) return this.rig.aim(target.id, target.at)
  }
  get point() {
    const current = this.direct ? lookAt(this.w.hero) : this.motion.point
    return this.source ? between(this.source, current, this.ratio) : current
  }
  start(shot: Shot | undefined) {
    const from = this.point
    const change = !same(this.current?.track, shot?.track)
    this.source = change || this.source ? from : undefined
    this.current = shot
    this.ratio = 0
    if (change || !this.direct) {
      const aim = this.sample() ?? from
      if (change) this.motion = tracker(aim, shot?.track)
      else if (!shot?.track) this.motion.snap(aim)
    }
  }
  blend(k: number) {
    this.ratio = k
    if (k >= 1) this.source = undefined
  }
  tick(dt: number) {
    if (this.direct || !dt) return
    const current = this.motion
    const target = this.sample()
    // 取样回调可以切换镜头。已经换掉的目标不能写回新轨道。
    if (target && current === this.motion && !this.rig.scope.disposed) current.step(target, dt)
  }
  save() {
    if (this.direct && !this.source) return
    return {
      version: 1,
      id: this.current?.id ?? '',
      source: this.source ? { ...this.source } : null,
      ratio: this.ratio,
      motion: this.motion.save(),
    }
  }
  /** @brief 先构建新轨迹，通过完整验证后再交给房间。读档不会重放 camera:aim。 */
  decode(value: unknown, shots: ReadonlyMap<string, Shot>) {
    const next = new LensAim(this.w, this.rig)
    if (value === undefined) return next
    if (!value || typeof value !== 'object' || Array.isArray(value)) return
    const { version, id, source, ratio, motion } = value as NonNullable<ReturnType<LensAim['save']>>
    const shot = shots.get(id)
    if (
      version !== 1 ||
      (!shot && id !== '') ||
      !Number.isFinite(ratio) ||
      ratio < 0 ||
      ratio > 1 ||
      (source !== null && !point(source))
    )
      return
    next.current = shot
    next.motion = tracker(this.w.hero, shot?.track)
    if (!next.motion.restore(motion)) return
    next.source = source ? lookAt(source) : undefined
    next.ratio = ratio
    return next
  }
}
