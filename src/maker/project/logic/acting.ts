/** @file 每人一条临时反应轨。作用域负责交接和卸载，关键帧事件在逻辑时钟中发出。 */
import { actorForSeat, actorIndex } from '../crew/model.ts'
import { PoseTrack, type World, type GameScope } from '../../../engine/index.ts'
import { styles, type DepthContext } from '../../../player/index.ts'
import { object, valid } from '../schema.ts'
import { gestureClip, gestureFrame, readGesture, type GestureOrder } from './gesture.ts'

interface Active {
  action: GestureOrder
  track: PoseTrack<'t'>
}
interface Stage {
  running: Map<string, Active>
  play: (order: GestureOrder) => boolean
}
const live = new WeakMap<World, Stage>()
/** @brief 预览和运行时按画笔来源对齐角色，避免使用当前列表下标认领物件。 */
export function actorKey(view: DepthContext) {
  if (view.kind === 'npc') return view.npc.id
  if (view.kind === 'walker') return actorForSeat(view.index)
  return ''
}
export function gestureAt(w: World, actor: string) {
  return live.get(w)?.running.get(actor)?.action
}

/** @brief 绘制和缓存共同使用同一个警觉标志判断。临时表情优先于巡逻状态。 */
export function agentMarker(world: World, id: string) {
  const state = world.agent(id)?.state
  if (state !== 'alert' && state !== 'search') return
  const reaction = gestureAt(world, id)
  return reaction && reaction.sign !== 'none' ? undefined : state
}

export function react(w: World, a: GestureOrder) {
  return live.get(w)?.play(a) ?? false
}

/** @brief 只在有动作时创建 PoseTrack 和深度变换。中断一个人的表情不会暂停其他人。 */
export function acting(w: World, scope: GameScope, actors: readonly string[]) {
  const running = new Map<string, Active>()
  const starting = new Set<string>()
  let remove: (() => void) | undefined
  function update() {
    if (!running.size) {
      remove?.()
      remove = undefined
    } else if (!remove)
      remove = styles.depth.patch(scope, (base, view) => {
        const row = running.get(actorKey(view))
        if (!row) return base
        return { ...base, ...gestureFrame(row.action, row.track.pose.t, base) }
      })
  }
  function build(action: GestureOrder): Active {
    const track = new PoseTrack<'t'>(scope, {
      id: 'pier/gesture/' + action.actor,
      initial: 'still',
      clips: { still: { frames: [{ value: { t: 0 }, duration: 1 }] }, react: gestureClip(action) },
      phases: ['world', 'dialogue', 'scene'],
    })
    const row = { action, track }
    track.scope.own(() => {
      if (running.get(action.actor) === row) {
        running.delete(action.actor)
        update()
      }
    })
    track.scope.on(
      'animation:end',
      ({ data }) => {
        if (data.track === track && track.done) track.scope.dispose()
      },
      { priority: -100 },
    )
    return row
  }
  function accept(row: Active) {
    const id = row.action.actor
    const before = running.get(id)
    connect()
    running.set(id, row)
    before?.track.scope.dispose()
    update()
  }
  function play(input: GestureOrder) {
    const id = input.actor
    if (scope.disposed || starting.has(id) || !actors.includes(id)) return false
    const member = actorIndex(id)
    if (member < 0 && !w.npcs.some((n) => n.id === id && !n.zone)) return false
    if (member > 0 && !w.followers[member - 1]) return false
    starting.add(id)
    try {
      const row = build(readGesture(input, 'gesture'))
      // 先让作者有机会拒绝或改派这一次播放。通过后才撤下旧轨，同一事件里的存档可以看到新动作。
      const observe = row.track.scope.on(
        'animation:play',
        ({ data }) => {
          if (data.track === row.track && data.to === 'react' && !row.track.scope.disposed) accept(row)
        },
        { priority: 100 },
      )
      try {
        row.track.play('react')
      } finally {
        observe()
        if (running.get(id) !== row) row.track.scope.dispose()
      }
      return running.get(id) === row
    } finally {
      starting.delete(id)
    }
  }
  const actorStage = { running, play }
  live.set(w, actorStage)
  scope.own(() => {
    if (live.get(w) === actorStage) live.delete(w)
  })
  let bound = false
  if (w.snapshots.waiting('pier/gestures')) connect()
  function connect() {
    if (bound) return
    bound = true
    w.snapshots.bind(
      'pier/gestures',
      {
        save: () => ({
          version: 1,
          rows: [...running.values()].map(({ action, track }) => ({
            action: { ...action },
            pose: track.save(),
          })),
        }),
        restore(raw) {
          const restored: Active[] = []
          const used = new Set<string>()
          try {
            const state = object(raw, 'gestures')
            valid(
              state.version === 1 && Array.isArray(state.rows) && state.rows.length <= actors.length,
              'gestures.rows',
            )
            for (const data of state.rows) {
              const d = object(data, 'gesture')
              const action = readGesture(d.action, 'gesture')
              valid(actors.includes(action.actor) && !used.has(action.actor), 'gesture.actor')
              used.add(action.actor)
              const row = build(action)
              restored.push(row)
              valid(row.track.restore(d.pose) && row.track.name === 'react', 'gesture.pose')
            }
          } catch (e) {
            for (const row of restored) row.track.scope.dispose()
            throw e
          }
          for (const row of running.values()) row.track.scope.dispose()
          for (const row of restored)
            if (!row.track.done) accept(row)
            else row.track.scope.dispose()
          return true
        },
      },
      scope,
    )
  }
}
