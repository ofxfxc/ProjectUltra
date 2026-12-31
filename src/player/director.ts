/** @file 由宿主翻译事件。美术数据只知道输入名、要播放的片段和回传信号，没有任何脚本权限。 */
import type { GameScope, Marker, PoseTrack, SimulationPhase } from '../engine/index.ts'
import { Exclusive } from '../engine/events/exclusive.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import type { SpriteAsset } from '../author/art.ts'
import type { ArtRoute } from '../author/routes.ts'
import { readArtBook, type ArtBook, type ArtBinding } from '../author/cast.ts'
import type { Costume } from './costume.ts'
import { bindSpriteTrack, type SpriteAxis, type SpriteTrackOptions } from './sprite-track.ts'

/** @brief 标记对应的一个操作。接收方自行决定解释哪些名称。 */
export interface ArtSignal extends Marker {
  input: string
  signal: string
  slot: string
  track: PoseTrack<SpriteAxis>
}
/** @brief 每个游戏、房间或临时活动可使用自己的时域和消息解释器。 */
export interface DirectorOptions {
  id: string
  phases?: readonly SimulationPhase[]
  priority?: number
  when?: SpriteTrackOptions['when']
  output?: (event: Readonly<ArtSignal>) => void
}
type Shot = { slot: string; asset: SpriteAsset; binding: ArtBinding; route: ArtRoute }
type Active = { shot: Shot; track: PoseTrack<SpriteAxis> }

/**
 * @brief 一组受作用域约束的角色演出。一次输入可启动多个位置。对同一位置再次触发时，只有获准的新动作才接替原动作。
 * @details 与 applyArt 相互独立。没有活动演出时不安装图层。播放结束后恢复通常的动作采样。
 */
export class SpriteDirector {
  readonly scope: GameScope
  private options: DirectorOptions
  private sheets = new Map<string, SpriteAsset>()
  private states = new Map<string, string>()
  private routes = new Map<string, Shot[]>()
  private readonly stops = new Set<string>()
  private active = new Map<string, Active>()
  private starting = new Exclusive()
  private stepping = new Exclusive()

  constructor(owner: GameScope, art: ArtBook, options: DirectorOptions) {
    if (
      !options.id ||
      owner.disposed ||
      !Number.isFinite(options.priority ?? 0) ||
      (options.output !== undefined && typeof options.output !== 'function') ||
      (options.when !== undefined && typeof options.when !== 'function')
    )
      throw RangeError('art.director')
    const { bindings, sources } = readArtBook(art)
    const assets = new Map(sources.map((s) => [s.id, s.asset]))
    for (const [slot, binding] of Object.entries(bindings)) {
      this.sheets.set(slot, assets.get(binding.source)!)
      for (const route of binding.routes ?? []) {
        if (route.until) this.stops.add(route.until)
        const list = this.routes.get(route.input) ?? []
        list.push({ slot, binding, route, asset: assets.get(binding.source)! })
        this.routes.set(route.input, list)
      }
    }
    this.options = { ...options }
    const phases = new Set(options.phases)
    const scope = (this.scope = owner.fork())
    if (phases.size)
      scope.on('simulation:step', ({ data }) => {
        if (this.active.size && phases.has(data.phase)) this.step(data.dt)
      })
    scope.own(() => {
      this.states.clear()
      this.sheets.clear()
      this.routes.clear()
      this.stops.clear()
      this.active.clear()
    })
  }

  /** @brief 可在播放中插入变换、改速、替换片段和排队。 */
  at(slot: string) {
    return this.active.get(slot)?.track
  }
  /** @brief 常态不占用播放轨。动画自然结束或被其他动作打断后仍然保留，直到主动恢复或离场。 */
  stance(slot: string) {
    return this.states.get(slot)
  }

  /** @brief 按使用位置切换常态标签。传 null 恢复默认。未绑定、已释放或标签不存在时返回 false。 */
  setStance(slot: string, tag: string | null) {
    const sheet = this.sheets.get(slot)
    if (!sheet || this.scope.disposed) return false
    if (tag === null) this.states.delete(slot)
    else {
      if (!Object.hasOwn(sheet.clips, tag)) return false
      this.states.set(slot, tag)
    }
    return true
  }

  /** @brief 在 applyArt 的 plan 阶段调用。常态名为 dusk 时先找 dusk.hurt、再找 hurt。普通待机用 dusk。 */
  adapt(pick: Costume) {
    if (!this.states.size) return
    const slot = pick.slots.find((key) => this.sheets.has(key))
    const stance = slot && this.states.get(slot)
    if (!stance) return
    pick.poses = pick.poses.flatMap((row) => [
      { ...row, name: row.name === 'idle' ? stance : stance + '.' + row.name },
      row,
    ])
  }

  /** @brief 只撤销指定位置。没有参数时释放所有活动演出，之后仍可重新触发。 */
  stop(slot?: string) {
    if (slot !== undefined) this.at(slot)?.scope.dispose()
    else for (const { track } of this.active.values()) track.scope.dispose()
  }

  /** @brief 是否有使用这个名字的动作或提前结束条件。适合在构造大量目标列表之前检查。 */
  listens(input: string) {
    return this.routes.has(input) || this.stops.has(input)
  }
  /** @brief 把输入转发给指定目标或全组。返回实际启动的动作数。 */
  fire(input: string, targets?: readonly string[]) {
    const list = this.routes.get(input)
    if (this.scope.disposed || (!list && !this.active.size)) return 0
    return this.starting.run(this.scope.events, 'SpriteDirector.fire', 0, () => {
      for (const [slot, { shot }] of this.active) {
        if (shot.route.until === input && (!targets || targets.includes(slot))) this.stop(slot)
      }
      if (!list) return 0
      let count = 0
      for (const shot of list) {
        if (this.scope.disposed) break
        if (targets && !targets.includes(shot.slot)) continue
        if (this.start(shot)) {
          if (shot.route.stance !== undefined) this.setStance(shot.slot, shot.route.stance)
          count++
        }
      }
      return count
    })
  }
  private start(shot: Shot) {
    const { asset, route, slot, binding: b } = shot
    const old = this.active.get(slot)
    if (old?.shot === shot) return old.track.play(route.clip, { restart: true })
    const { id, priority, output, when } = this.options
    const track = bindSpriteTrack(this.scope, asset, {
      id: id + '/' + slot,
      slots: [slot],
      initial: route.clip,
      priority,
      finish: 'release',
      oneShot: !route.follow,
      style: { scale: b.scale || undefined, flipX: b.flip },
      transform: () => ({ x: b.dx ?? 0, y: b.dy ?? 0 }),
      when,
    })
    track.speed = (b.rate ?? 100) / 100
    if (!track.play(route.clip, { restart: true }) || track.scope.disposed) {
      track.scope.dispose()
      return false
    }
    old?.track.scope.dispose()
    this.active.set(slot, { track, shot })
    track.scope.own(() => {
      if (this.at(slot) === track) this.active.delete(slot)
    })
    if (output && route.outputs)
      track.scope.on(
        'animation:cue',
        ({ data }) => {
          if (data.track !== track) return
          for (const { cue, signal } of route.outputs!) {
            if (this.scope.disposed) break
            if (cue === data.cue)
              synchronous(output({ ...data, track, slot, input: route.input, signal }))
          }
        },
        { target: track.id },
      )
    return true
  }
  /** @brief 未配置 phases 时显式推进。回调中新启动的其他轨道从下一步开始，避免重复消费这一帧的时间。 */
  step(dt: number) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('art.dt')
    this.stepping.run(this.scope.events, 'SpriteDirector.step', undefined, () => {
      for (const { track } of Array.from(this.active.values())) {
        track.step(dt)
        if (track.done) track.scope.dispose()
      }
    })
  }
}
