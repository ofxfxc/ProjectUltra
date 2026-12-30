/** @file 组合普通房间、场景相机、临时控制器和物件事件。无 Canvas 也能从头玩到结尾。 */
import { PoseTrack, type Game, type GameScope, type Plugin, type World } from '../../engine/index.ts'
import { playEffect, sfx } from '../../player/audio.ts'
import { savePoint } from '../../player/save/point.ts'
import { foldingRoom, selection, type FoldingRoom } from './fold.ts'
import { flecks } from './spray.ts'
import { guide } from './messenger.ts'
import { foot } from './layout.ts'
import { conversation } from './ribbon.ts'
import { address } from './room.ts'

export interface TideScene extends FoldingRoom {
  readonly flecks: ReturnType<typeof flecks>
  readonly works: PoseTrack<'angle' | 'flash' | 'rise'>
  pick?: (x: number, y: number) => string | undefined
}
const scenes = new WeakMap<World, TideScene>()
export const headlandScene = (w: World) => scenes.get(w)

function build(game: Game, scope: GameScope): TideScene {
  const w = game.world
  const fold = foldingRoom(w, scope)
  const works = new PoseTrack<'angle' | 'flash' | 'rise'>(scope, {
    id: 'tide-clock',
    initial: 'wait',
    snapshots: w.snapshots,
    phases: ['world'],
    clips: {
      wait: {
        repeat: 'loop',
        frames: [
          { value: { angle: -1.12, flash: 0, rise: 0 }, duration: 1.2, ease: 'smooth' },
          { value: { angle: -0.96, flash: 0, rise: 0 }, duration: 1.2, ease: 'smooth' },
        ],
      },
      chime: {
        frames: [
          { value: { angle: -1.12, flash: 0, rise: 0 }, duration: 0.16, ease: 'in' },
          { value: { angle: 0, flash: 1, rise: 0 }, duration: 0.16, ease: 'out', cue: 'turn' },
          { value: { angle: 0.12, flash: 0.5, rise: 0 }, duration: 0.6, ease: 'in' },
          { value: { angle: -1.12, flash: 0, rise: 0 }, duration: 0.03 },
        ],
        next: 'wait',
      },
      taken: {
        frames: [
          { value: { angle: -1, flash: 0.1, rise: 1 }, duration: 0.23, ease: 'out' },
          { value: { angle: 0, flash: 1, rise: 28 }, duration: 0.26 },
          { value: { angle: 1, flash: 0.4, rise: 37 }, duration: 0.41, cue: 'open' },
          { value: { angle: 5.16, flash: 0, rise: 0 }, duration: 0.04 },
        ],
        next: 'wait',
      },
    },
  })
  const scene: TideScene = {
    ...fold,
    get motion() {
      return fold.motion
    },
    works,
    flecks: flecks(w, scope),
  }
  const change = (id: 'page' | 'deep') => {
    if (fold.mode.state !== id) fold.mode.go(id)
  }
  const ring = () => {
    if (w.has('tide.mail')) {
      if (w.tiles.get('locks', 0, 0)) unseal(w)
      return
    }
    if (!w.has('tide.rung')) {
      if (game.loot.drop('letter', address, [{ prefab: 'stamped' }], 0) !== 'spawned') {
        sfx('error')
        return
      }
      w.record({ set: 'tide.rung' })
      w.tiles.paint([{ layer: 'plate', col: 0, row: 0, value: 2 }])
    }
    sfx('bellLow')
    works.play('chime', { duration: 0.07, restart: true })
  }
  scope.on(
    'tile:enter',
    () => {
      if (!w.has('tide.rung')) ring()
    },
    { target: 'plate' },
  )
  scope.on('npc:before', (e) => {
    if (e.target !== 'bell') return
    e.cancel()
    ring()
  })
  scope.on(
    'animation:cue',
    ({ data }) => {
      if (data.track !== works) return
      if (data.cue === 'turn') {
        sfx('bellHigh')
        change('page')
      }
      if (data.cue === 'open') {
        change('deep')
        sfx('door')
      }
    },
    { target: 'tide-clock' },
  )
  scope.on(
    'pickup:result',
    ({ data }) => {
      if (data.result !== 'taken' || data.game !== game) return
      w.record({ set: 'tide.mail' })
      unseal(w)
      sfx('chest')
      works.play('taken', { duration: 0.08 })
    },
    { target: 'letter' },
  )
  const busy = () =>
    (works.name === 'taken' && works.frame < 2) || (works.name === 'chime' && works.frame === 0)
  scope.on(
    'world:input',
    (e) => {
      if (!w.dialogue && busy()) e.cancel()
    },
    { priority: 100 },
  )
  scope.on('world:tap', (e) => {
    const p = e.data.point
    const id = selection(p)
    if (busy()) {
      e.cancel()
      return
    }
    if (id) {
      e.cancel()
      fold.mode.go(id)
      return
    }
    if (fold.rig.moving) {
      e.cancel()
      return
    }
    const hit = scene.pick?.(p.x, p.y)
    if (!hit || !w.npcs.some((n) => n.id === hit)) return
    e.cancel()
    if (w.nearby?.id === hit) w.interact(hit)
    else sfx('move')
  })
  return scene
}

function unseal(w: World) {
  w.tiles.fill('locks', { x: 0, y: 0, w: 1, h: 4 }, 0)
  playEffect([
    ['noise', 560, 2400, 0.24, 0.096],
    ['triangle', 210, 640, 0.19, 0.08, 0.08, 0.36],
  ])
}

/** @brief 独立存档点与动态物件的行为随物件隐藏而释放，不污染其他地点的同名角色。 */
export const tidefold: Plugin = {
  id: 'tidefold',
  api: 1,
  setup(api) {
    const game = api.game
    api.on(
      'dialogue:end',
      () => {
        const w = game.world
        if (w.room.id !== 'pier' || !w.has('tide.sail')) return
        w.record({ clear: 'tide.sail' })
        w.travel('tidefold')
      },
      { target: 'sailboard' },
    )
    // 以各自离场时的结果写回。两名敌人的结局互不覆盖，败退、训练、独立试战都不能写入。
    api.forBattles((b, scope) => {
      const w = game.world
      if (!b.story || b.id !== 'post' || w.room.id !== 'tidefold') return
      scope.on('battle:result', ({ data }) => {
        if (data.battle !== b || data.result !== 'won') return
        for (const { id, state } of b.combat.agents) {
          if (!state.outcome) continue
          w.record({ set: 'tide.' + id + '.' + state.outcome })
          if (id === 'tock' && state.outcome !== 'spared') w.record({ set: 'tide.quiet' })
          if (id === 'return')
            w.place({ id: 'postmark', prefab: 'postmark', data: state.outcome, x: 482, y: foot })
        }
      })
    })
    api.forRooms(({ world: w, room }, scope) => {
      if (room.id !== 'tidefold') return
      const scene = build(game, scope)
      scenes.set(w, scene)
      conversation(w, scene, scope)
      scope.on(
        'dialogue:end',
        () => {
          if (!w.has('tide.leave')) return
          w.record({ clear: 'tide.leave' })
          w.travel('pier', { x: 495, y: 356 }, 'right')
        },
        { target: 'boat' },
      )
      return () => {
        scenes.delete(w)
      }
    })
    api.forObjects((life) => {
      if (life.room !== 'tidefold') return
      if (life.id === 'gull') guide(life)
      if (life.id === 'tide-star')
        life.scope.on(
          'npc:before',
          (e) => {
            e.cancel()
            savePoint(
              game,
              {
                id: life.id,
                title: '@map.tidefold',
                start() {
                  game.award({ heal: true })
                },
              },
              life.scope,
            )
          },
          { target: life.id },
        )
      if (life.id === 'letter')
        life.scope.on(
          'npc:before',
          (e) => {
            e.cancel()
            game.loot.take(life.id, { gold: 7 })
          },
          { target: life.id },
        )
    })
  },
}
