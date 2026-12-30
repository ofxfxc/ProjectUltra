/** @file 脚底区域、剧情开关和手动选择共用镜头清单，跟随量也随动作平滑变化。 */
import {
  CameraDirector,
  CameraRig,
  easeValue,
  type CameraShot,
  type CameraPose,
  type World,
  type GameScope,
} from '../../../engine/index.ts'
import type { LensPlan, Shot } from './model.ts'
import { LensAim } from './aim.ts'
import { gateName } from '../ground-story.ts'

const rad = Math.PI / 180

/** @brief 从表单参数生成可跨房间复用的纯数据姿态。 */
export function lensPose(s: Shot): Partial<CameraPose> {
  return {
    x: s.x,
    y: s.y,
    cx: s.cx,
    cy: s.cy,
    tilt: s.tilt * rad,
    yaw: s.yaw * rad,
    roll: s.roll * rad,
    zoom: s.zoom / 100,
    perspective: s.distance ? 1 / s.distance : 0,
  }
}
export function available(s: Shot, world: World) {
  if (s.when && world.has(gateName(s.when)) === !!s.unless) return false
  const region = s.zone
  if (!region) return true
  const { x, y } = world.hero
  return x >= region.x && y >= region.y && x < region.x + region.w && y < region.y + region.h
}
function compile(s: Shot): CameraShot<World> {
  return {
    id: s.id,
    pose: lensPose(s),
    duration: s.duration / 1000,
    ease: s.ease,
    lock: s.lock,
    when: s.zone || s.when ? (w) => available(s, w) : undefined,
  }
}
/** @brief 摄影轨道只驱动视觉位置，人物运动仍由地图碰撞、队形和脚本控制。 */
export function watchShots(plan: LensPlan, w: World, scope: GameScope) {
  const rig = new CameraRig(scope, { id: 'pier/' + w.room.id, phases: ['world', 'dialogue', 'scene'] })
  const d = new CameraDirector(rig, plan.shots.map(compile))
  const lookup = new Map(plan.shots.map((s) => [s.id, s]))
  let aim = new LensAim(w, rig)
  let from = 0,
    follow = 0
  const sample = (id: string, t: number) => {
    const s = lookup.get(id)
    const k = easeValue(t, s?.ease ?? 'smooth')
    follow = from + ((s?.follow ?? 0) / 100 - from) * k
    aim.blend(k)
  }
  scope.on('camera:start', ({ data }) => {
    if (data.camera !== rig) return
    from = follow
    aim.start(lookup.get(data.id))
    sample(data.id, data.progress)
  })
  scope.on('camera:step', ({ data }) => {
    if (data.camera === rig) sample(data.id, data.progress)
  })
  scope.on('camera:end', ({ data }) => {
    if (data.camera === rig && data.reason === 'complete') sample(data.id, 1)
  })
  rig.effects.patch(
    (p) => {
      if (!follow) return p
      const point = aim.point
      return {
        ...p,
        x: p.x + (point.x - p.x) * follow,
        y: p.y + (point.y - p.y) * follow,
        z: p.z + (point.z - p.z) * follow,
      }
    },
    scope,
    -100,
  )
  w.snapshots.bind(
    'pier/camera',
    {
      save: () => {
        const tracking = aim.save()
        return { version: 1, from, follow, camera: d.save(), ...(tracking ? { tracking } : {}) }
      },
      restore: (value) => {
        if (
          !value ||
          Array.isArray(value) ||
          typeof value !== 'object' ||
          !('version' in value) ||
          value.version !== 1
        )
          return false
        const fraction = (n: unknown): n is number => typeof n === 'number' && n >= 0 && n <= 1
        const next = aim.decode(value.tracking, lookup)
        if (!next || !fraction(value.from) || !fraction(value.follow) || !d.restore(value.camera))
          return false
        aim = next
        from = value.from
        follow = value.follow
        return true
      },
    },
    scope,
  )
  d.update(w, true)
  const update = () => {
    d.update(w)
  }
  scope.on('world:step', update, { priority: 50 })
  scope.on('world:step', ({ data }) => aim.tick(data.dt), { priority: 40 })
  scope.on(
    'simulation:step',
    ({ data }) => {
      if (data.phase === 'scene' || data.phase === 'dialogue') aim.tick(data.dt)
    },
    { priority: -50 },
  )
  scope.on('script:after', update)
  scope.on('game:restore', update)
  scope.on(
    'simulation:step',
    ({ data }) => {
      if (data.phase === 'world' || data.phase === 'dialogue' || data.phase === 'scene') update()
    },
    { priority: 20 },
  )
  return d
}
