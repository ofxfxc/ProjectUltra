/** @file 房间视口注册和可拦截的输入。渲染器只需要提供最后一帧的拾取结果。 */
import type { GameScope } from '../events/game-events.ts'
import type { World } from '../world.ts'
import type { Point } from '../world/model.ts'
import type { CameraDirector } from './director.ts'
import type { Point3, Projection } from './projection.ts'

/** @brief 视口里的可见表面，可以来自像素舞台或自定义渲染器。 */
export interface SurfaceHit {
  id?: string
  screen: Point
  world: Point3
  depth: number
}

/** @brief point 是原点击位置，ground 是投向 z=0 的交点，hit 是屏幕上看见的物件。 */
export interface WorldPick {
  view: WorldCamera
  world: World
  point: Point
  ground?: Point3
  hit?: SurfaceHit
  /** @brief 拦截器可将一个装饰件重定向到它所属的交互对象。 */
  object?: string
}

/** @brief 切换机位前的请求。方向 1 表示下一项，-1 表示上一项，可按输入来源过滤。 */
export interface CameraInput {
  view: WorldCamera
  direction: 1 | -1
  source: 'key' | 'pointer' | 'script'
}
/** @brief 将房间相机接到当前绘制结果和表面拾取器，供指针交互使用。 */
export interface ViewOptions {
  /** @brief 可返回当前屏幕已绘制的投影，避免在点击时重新采样镜头效果。 */
  projection?: () => Projection
  pick?: (x: number, y: number) => SurfaceHit | undefined
}

const active = new WeakMap<World, Map<string, WorldCamera>>()

/** @brief 获取已绑定的视口。省略名称时返回当前场景最先注册的视口。 */
export function worldCamera(world: World, id?: string): WorldCamera | undefined {
  const all = active.get(world)
  return id === undefined ? all?.values().next().value : all?.get(id)
}

/** @brief 把命名镜头组接到当前房间。离开房间或销毁轨道自动撤下绑定。 */
export class WorldCamera {
  readonly id: string
  readonly director: CameraDirector<World>
  readonly world: World
  readonly scope: GameScope
  private readonly options: ViewOptions
  constructor(world: World, director: CameraDirector<World>, options: ViewOptions = {}) {
    const rig = director.rig
    if (rig.scope.disposed || world.scene.disposed || rig.scope.events !== world.events)
      throw new Error('镜头与房间不在同一活动世界')
    const table = active.get(world) ?? new Map<string, WorldCamera>()
    if (table.has(rig.id)) throw new RangeError('重复的视口名称 ' + rig.id)
    this.id = rig.id
    this.scope = rig.scope.fork(world.scene)
    this.director = director
    this.world = world
    this.options = options
    active.set(world, table)
    table.set(rig.id, this)
    this.scope.own(() => {
      table.delete(rig.id)
      if (!table.size) active.delete(world)
    })
    this.scope.emit('camera:bind', { world, view: this }, this.id)
  }
  /** @brief 优先返回最后一次已显示的镜头。 */
  projection() {
    return this.options.projection?.() ?? this.director.rig.projection()
  }

  /** @brief 手动切镜。处理后的方向仍要遵守导演的锁定。 */
  cycle(direction: 1 | -1 = 1, source: CameraInput['source'] = 'script') {
    return (
      this.scope.request(
        'camera:input',
        { view: this, direction, source },
        (d) => {
          if (d.direction !== 1 && d.direction !== -1) throw new RangeError('镜头轮换方向无效')
          return this.director.cycle(d.direction)
        },
        this.id,
      ) ?? false
    )
  }
  /** @brief 只查位置，不执行事件。可用于悬停预览。 */
  pick(point: Point): WorldPick | undefined {
    if (this.scope.disposed || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return
    const hit = this.options.pick?.(point.x, point.y)
    const ground = this.projection().unproject(point)
    return {
      world: this.world,
      view: this,
      point: { x: point.x, y: point.y },
      ground,
      hit,
      object: hit?.id,
    }
  }
  /** @brief 发送可取消的拾取。返回 true 表示已消费这次输入，调用方无需再补发确认键。 */
  tap(point: Point, accept: (value: WorldPick) => boolean = () => false) {
    const hit = this.pick(point)
    if (!hit) return false
    const revision = this.world.lineRevision
    return (
      this.scope.request(
        'world:pick',
        hit,
        (current) => revision !== this.world.lineRevision || accept(current),
        this.world.room.id,
      ) ?? true
    )
  }
  /** @brief 单独移除视口，轨道可转交给另一个场景继续使用。 */
  dispose() {
    this.scope.dispose()
  }
}
