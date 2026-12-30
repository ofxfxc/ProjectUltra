/** @file 把远景、立体几何、角色、光效和游戏界面组合。静态层只随镜头或场景状态刷新。 */
import { Projection, type Game, type Point3 } from '../../engine/index.ts'
import { Pixel, facet } from '../../kit/art/pixel.ts'
import { PixelModel } from '../../player/space/model.ts'
import { PixelStage } from '../../player/space/stage.ts'
import type { Ink } from '../../player/paint.ts'
import { folding, clock, stand, stepPlate, board } from './layout.ts'
import { flurry } from './spray.ts'
import { actors } from './cast.ts'
import { horizon } from './horizon.ts'
import { lighthouse, hands } from './lighthouse.ts'
import { jetty, bridge } from './jetty.ts'
import { ribbon } from './ribbon.ts'
import { headlandScene, type TideScene } from './scene.ts'

type Scenery = { lit: boolean; rung: boolean; open: boolean; moving?: boolean }

/** @brief 每个房间实例独立持有两块缓冲。离开地图后没有全局引用持有相机或游戏。 */
export class Harbor {
  readonly stage = new PixelStage()
  private readonly base = new PixelStage()
  private readonly pier = new PixelModel(jetty)
  private tower?: { lit: boolean; model: PixelModel }
  private last = ''
  begin(c: Ink, lens: Projection, time: number, scene: Scenery) {
    horizon(c, lens.pose, time)
    return this.prepare(lens, scene)
  }
  /** @brief 只绘制场景的实体，供静态缓存、相机移动和无窗口的拾取测试共用。 */
  prepare(lens: Projection, { lit, rung, open, moving }: Scenery) {
    const fold = folding(lens.pose.tilt)
    // 镜头移动时下一帧的投影会变化。直接写入显示缓冲，避免重复复制颜色、深度与拾取名。
    const key = moving ? '' : Object.values(lens.pose).join('/') + '!' + [lit, rung, open].join()
    if (moving || this.last !== key) {
      const target = moving ? this.stage : this.base
      target.begin(lens)
      if (this.tower?.lit !== lit) this.tower = { lit, model: new PixelModel((s) => lighthouse(s, lit)) }
      this.pier.draw(target)
      this.tower.model.draw(target)
      bridge(target, fold, rung, open)
      if (moving) return fold
      this.last = key
    }
    this.stage.beginFrom(this.base)
    return fold
  }
  finish(c: Ink, time: number, lit: boolean, angle: number, flash: number) {
    const stage = this.stage
    hands(stage, angle, lit, time)
    stage.present(c)
    c.save()
    const p = new Pixel(c)
    const lens = stage.camera
    const lamp = lens.project({ x: clock.x, y: clock.y + 34, z: 171 })
    if (lamp) {
      const { x, y } = lamp
      const color = lit ? '#51ffe9' : '#ff9944'
      if (lit || flash > 0.04) {
        const horizon = y + Math.sin(time * 1.62) * 46
        c.globalCompositeOperation = 'lighter'
        c.globalAlpha = lit ? 0.106 : 0.12 * flash
        facet(p, color, [x - 6, y - 9], [x - 6, y + 9], [0, horizon + 47], [0, horizon - 47])
        c.globalAlpha = 1
        c.globalCompositeOperation = 'source-over'
      }
      p.glow(x, y, 72 * lamp.scale, color, 0.48 + Math.sin(time * 3.4) * 0.07)
      p.glow(x, y, 34 * lamp.scale, '#ffedd0', 0.27)
    }
    for (const [x, y, z] of [
      [42, 162, 70],
      [372, 162, 70],
      [36, board.front - 7, 42],
      [732, board.front - 7, 42],
    ]) {
      const point = lens.project({ x, y, z })
      if (point) p.glow(point.x, point.y, 32 * point.scale, '#ff994a', 0.38)
    }
    if (flash > 0.025) p.glow(376, 224, 570, '#ffc685', flash * 0.32)
    c.restore()
  }
}

const screens = new WeakMap<TideScene, Harbor>()
function effects(c: Ink, stage: PixelStage, game: Game, fold: number, time: number) {
  const w = game.world
  const p = new Pixel(c)
  const spark = (at: Point3, r: number, color: string) => {
    const q = stage.camera.project(at)
    if (!q) return
    p.glow(q.x, q.y, r, color, 0.19)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + time * 1.5
      p.star(q.x + Math.sin(a) * r * 0.54, q.y + Math.cos(a) * r * 0.56, i % 2 === 0 ? 2 : 1, color)
    }
  }
  for (const n of w.npcs) {
    if (n.id === 'tide-star') spark(stand(n, fold, 51), 49, '#ffcb55')
    if (n.id === 'letter') spark(stand(n, fold, 27), 42, '#ffed92')
  }
  if (!w.has('tide.rung')) {
    const q = stage.camera.project(stand(stepPlate, fold, 3))
    if (!q) return
    p.glow(q.x, q.y, 51, '#ff8422', 0.46 + Math.sin(time * 4) * 0.21)
    const h = (1 - fold) * 25
    const y = q.y - h - 17 + Math.round(Math.sin(time * 4) * 3)
    for (const n of [0, 7]) {
      const x = q.x
      facet(
        p,
        n ? '#fff0a3' : '#ffa44e',
        [x - 10, y + n - 3],
        [x, y + n + 3],
        [x + 10, y + n - 3],
        [x + 10, y + n + 1],
        [x, y + n + 7],
        [x - 10, y + n + 1],
      )
    }
  }
}

/** @brief 仅在插件已挂接目标房间时接管绘图，移除插件时正常回退。 */
export function drawHeadland(c: Ink, game: Game, time: number) {
  const w = game.world
  const scene = headlandScene(w)
  if (!scene) return false
  let harbor = screens.get(scene)
  if (!harbor) {
    harbor = new Harbor()
    screens.set(scene, harbor)
    const stage = harbor.stage
    scene.pick = (x, y) => stage.pick(x, y)?.id
  }
  const lit = w.has('tide.done')
  const fold = harbor.begin(c, scene.rig.projection(), time, {
    lit,
    rung: w.tiles.get('plate', 0, 0) === 2,
    open: w.tiles.get('locks', 0, 0) === 0,
    moving: scene.rig.moving,
  })
  actors(harbor.stage, game, time, fold)
  const gear = scene.works.pose
  harbor.finish(c, time, lit, gear.angle, gear.flash)
  effects(c, harbor.stage, game, fold, time)
  flurry(c, harbor.stage, scene, fold)
  ribbon(c, game, scene, harbor.stage, fold, time)
  return true
}
