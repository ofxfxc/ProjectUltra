/** @file 镜头跟随房间加载和释放。键盘、手柄与点击共用可取消的切换请求。 */
import {
  WorldCamera,
  type Game,
  type GameScope,
  type Plugin,
  type Projection,
  type World,
} from '../../../engine/index.ts'
import { styles, switchHit, type ViewSwitch } from '../../../player/index.ts'
import {
  screenFacing,
  castAreas,
  castFocus,
  castBody,
  type PromptLayout,
  type ProjectedField,
} from '../../../kit/index.ts'
import { district } from '../atlas.ts'
import type { LensPlan } from './model.ts'
import { wardrobeBounds } from './bounds.ts'
import type { Draft } from '../draft.ts'
import { anchorMap } from './mount.ts'
import { watchShots } from './shots.ts'

export interface RoomLens {
  anchors: ReturnType<typeof anchorMap>
  appearance: ReturnType<typeof wardrobeBounds>
  plan: LensPlan
  view: WorldCamera
  field?: ProjectedField
  button?: ViewSwitch
  last?: Projection
  prompt?: PromptLayout
}
const active = new WeakMap<World, RoomLens>()
export const lensIn = (w: World) => active.get(w)

/** @brief 放大的角色也给对话框留出足够空间，画面只消费视口坐标。 */
function hints(w: World, state: RoomLens, scope: GameScope) {
  styles.walker.patch(
    scope,
    (actor, { camera }) => (camera ? { ...actor, dir: screenFacing(camera, actor) } : actor),
    -50,
  )
  styles.dialogue.patch(
    scope,
    (base) => {
      const eye = state.view.director.rig.projection()
      const project = state.anchors(eye)
      return {
        ...base,
        avoid: castAreas(w, (at) => {
          const p = project(at)
          return p ? castBody(p) : undefined
        }),
        focus: castFocus(w, project),
      }
    },
    -50,
  )
}

function controls(game: Game, state: RoomLens, scope: GameScope) {
  const { view, plan } = state,
    w = game.world
  if (plan.controls)
    scope.on(
      'world:input',
      (e) => {
        if (e.cancelled || w.dialogue || w.shop || w.encounter) return
        const keys = e.data.pressed
        const dir = Number(keys.has('next') || keys.has('view')) - Number(keys.has('previous'))
        if (dir && view.director.choices.length > 1) view.cycle(dir > 0 ? 1 : -1, 'key')
      },
      { priority: -10 },
    )
  scope.on(
    'world:tap',
    (e) => {
      if (e.cancelled) return
      const point = e.data.point
      const step = switchHit(state.button, point)
      if (step && plan.controls) {
        e.cancel()
        view.cycle(step, 'pointer')
        return
      }
      const consumed = view.tap(point, ({ object, point: hit }) => {
        const tip = state.prompt
        const nearby = w.nearby?.id
        if (
          tip &&
          tip.npc.id === nearby &&
          hit.x >= tip.x &&
          hit.x < tip.x + tip.w &&
          hit.y >= tip.y &&
          hit.y < tip.y + tip.h
        )
          return false
        // 让宿主照常发送确认，仍然检查交互距离、朝向和按键限制。
        if (object && object === nearby) return false
        return true
      })
      if (consumed) e.cancel()
    },
    { priority: -10 },
  )
  if (plan.screenWalk)
    scope.on(
      'world:drive',
      (e) => {
        const v = e.data.motion
        if (e.cancelled || (!v.vx && !v.vy)) return
        const p = view.director.rig.projection().groundDirection(w.hero, { x: v.vx, y: v.vy })
        v.vx = p?.x ?? 0
        v.vy = p?.y ?? 0
      },
      { priority: 20 },
    )
}

/** @brief 无镜头的房间保留原有输入和画面。单页、试玩和独立工程从同一份镜头清单构造。 */
export function lensPlan(atlas: Draft): Plugin {
  return {
    id: 'pier/lens',
    api: 1,
    setup(api) {
      api.forRooms(({ room, world }, scope) => {
        const page = district(atlas, room.id)
        const plan = page?.lens
        if (!plan) return
        const d = watchShots(plan, world, scope)
        let state: RoomLens | undefined
        const view = new WorldCamera(world, d, {
          projection: () => state?.last ?? d.rig.projection(),
          pick: (x, y) => state?.field?.pick(x, y),
        })
        if (view.scope.disposed) return
        const now: RoomLens = {
          plan,
          view,
          anchors: anchorMap(page.pieces ?? []),
          appearance: wardrobeBounds(atlas.art, page.pieces ?? []),
        }
        state = now
        active.set(world, now)
        view.scope.own(() => {
          if (active.get(world) === now) active.delete(world)
        })
        hints(world, now, view.scope)
        controls(api.game, now, view.scope)
      })
    },
  }
}
