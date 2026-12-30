/** @file 折页时切换运动模型。房间、背包、识别码、NPC 和脚印全程不重建。 */
import {
  CameraRig,
  StateMachine,
  PlatformMotion,
  PlatformParty,
  type Point,
  type World,
  type GameScope,
} from '../../engine/index.ts'
import { playEffect, sfx } from '../../player/audio.ts'
import { viewOrder, views, planks, type View } from './layout.ts'

/** @brief 视角拨盘命中范围。三格分别选中对应镜头。 */
export const dial = { x: 318, y: 12, unit: 44, height: 36 }
export function selection({ x, y }: Point) {
  if (y < dial.y - 5 || y >= dial.y + dial.height + 5) return
  return viewOrder[Math.floor((x - dial.x) / dial.unit)]
}

function pageTurn(to: View) {
  const pan = to === 'page' ? 0.44 : -0.44
  playEffect([
    ['noise', 950, 5700, 0.24, 0.055, 0, -pan, 0.06],
    ['noise', 6700, 660, 0.31, 0.06, 0.1, pan, 0.005],
    ['sine', to === 'pier' ? 610 : 488, to === 'pier' ? 305 : 976, 0.28, 0.052, 0.07, pan, 0.018],
  ])
}

export function foldingRoom(w: World, scope: GameScope) {
  const rig = new CameraRig(scope, { id: 'headland', pose: views.pier })
  w.snapshots.bind('tide/camera', rig, scope)
  let motion: PlatformMotion | undefined
  const switchTo = (to: View) => {
    if (to !== 'page') w.regroup(w.hero.dir === 'left' ? 'left' : 'right')
    if (rig.move(to, views[to], 0.78)) pageTurn(to)
  }
  const walk = () => {
    w.record({ clear: 'tide.side' })
  }
  const mode = new StateMachine<View>(scope, {
    id: 'map-fold',
    initial: 'pier',
    snapshots: w.snapshots,
    states: {
      pier: {
        bind: walk,
        enter(_, change) {
          if (change.cause !== 'start') switchTo('pier')
        },
      },
      deep: {
        bind: walk,
        enter() {
          switchTo('deep')
        },
      },
      page: {
        bind(f) {
          w.record({ set: 'tide.side' })
          w.bodies.patch((body, { npc }) => (npc.id === 'keeper' ? null : body), f.scope)
          motion = new PlatformMotion(
            w,
            {
              id: 'pleats',
              height: 48,
              gravity: 810,
              jumpSpeed: 397,
              speed: 152,
              runSpeed: 205,
              jumpWindow: 0.112,
              platforms: planks,
            },
            f.scope,
          )
          new PlatformParty(motion, { spacing: 38, delay: 0.105 })
          f.scope.own(() => {
            motion = undefined
          })
          f.scope.on('platform:jump', () => sfx('jump'), { target: 'pleats' })
          f.scope.on('platform:contact', ({ data }) => {
            if (data.controller === motion && data.kind === 'land')
              sfx(data.surface ? 'bellLow' : 'step')
          })
        },
        enter() {
          switchTo('page')
        },
      },
    },
  })
  scope.on('world:input', (e) => {
    if (w.dialogue || w.shop || w.encounter) return
    const keys = e.data.pressed
    const step = Number(keys.has('next')) - Number(keys.has('previous'))
    if (step) mode.go(viewOrder[(viewOrder.indexOf(mode.state) + step + 3) % 3])
    if (rig.moving || step) {
      e.data.held = new Set()
      e.data.pressed = new Set()
    }
  })
  const backEdge = (x: number) => (x > 580 ? 268 : 235)
  scope.on('world:motion', ({ data }) => {
    if (
      mode.state !== 'page' &&
      data.from.y < backEdge(data.from.x) &&
      w.hero.y >= backEdge(w.hero.x) - 1e-7
    )
      w.regroup('right')
  })
  scope.on('world:drive', ({ data }) => {
    if (mode.state === 'page') return
    const v = data.motion,
      dt = data.dt
    if (dt <= 0) return
    // 半空中展开，沿法线回到地板。钟楼背后不允许角色完全离开视野。
    const edge = backEdge(w.hero.x)
    if (w.hero.y < edge) v.vy = Math.min(284, (edge - w.hero.y) / dt)
    else v.vy = Math.max((edge - w.hero.y) / dt, v.vy)
  })
  return {
    mode,
    rig,
    get motion() {
      return motion
    },
  }
}

export type FoldingRoom = ReturnType<typeof foldingRoom>
