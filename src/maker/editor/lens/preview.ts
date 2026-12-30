/** @file 为取景器装载独立世界，复用正式游戏的图层、景深、转轴和投影。 */
import { Game, Projection, type Point } from '../../../engine/index.ts'
import { styles } from '../../../player/index.ts'
import { lensIn, type RoomLens } from '../../project/lens/binding.ts'
import { drawMap } from '../../project/map.ts'
import type { Session } from '../state.ts'
import { el } from '../dom.ts'
import type { LensBook } from './book.ts'
import { previewCamera } from './geometry.ts'
import { drawPlan, guides } from './scope.ts'
import { PreviewAim } from './aim.ts'
import { rehearsal } from '../rehearsal.ts'

/** @brief 预演不步进剧情时钟，不自动拾取、不触发区域、不读写存档。 */
export class LensPreview {
  private readonly game: Game
  private readonly view: RoomLens
  private readonly scene = el<HTMLCanvasElement>('lens-frame')
  private readonly map = el<HTMLCanvasElement>('lens-map')
  private readonly background = document.createElement('canvas')
  private readonly book: LensBook
  private projection = new Projection()
  private last = ''
  private readonly tracking = new PreviewAim()
  settling = false
  readonly stand: Point
  constructor(s: Session, book: LensBook) {
    this.game = rehearsal(s, book.plan)
    this.book = book
    const view = lensIn(this.game.world)
    if (!view) {
      this.game.dispose()
      throw Error('lens.preview')
    }
    this.view = view
    const hero = this.game.world.hero
    this.stand = { x: hero.x, y: hero.y }
    styles.walker.patch(
      view.view.scope,
      (actor) => ({ ...actor, x: actor.x + this.stand.x - hero.x, y: actor.y + this.stand.y - hero.y }),
      -200,
    )
    this.background.width = 768
    this.background.height = 432
    view.view.director.rig.effects.patch(() => ({ ...this.projection.pose }), view.view.scope, 500)
  }
  move(at: Point) {
    this.stand.x = Math.max(0, Math.min(768, Math.round(at.x)))
    this.stand.y = Math.max(0, Math.min(432, Math.round(at.y)))
  }
  draw(t: number, grid: boolean) {
    const { plan, shot, preceding } = this.book
    if (this.view.plan.pixel !== plan.pixel) this.view.field = undefined
    this.view.plan = plan
    const aim = this.tracking.frame(this.game.world, this.stand, preceding, shot, performance.now())
    this.settling = aim.settling
    const camera = (this.projection = previewCamera(preceding, shot, t, aim.from, aim.to))
    const c = this.scene.getContext('2d')!
    c.save()
    try {
      c.imageSmoothingEnabled = false
      drawMap(c, this.game, 0.6 + (t * shot.duration) / 1000, true)
      if (grid) guides(c, camera)
    } finally {
      c.restore()
    }
    const mark = this.stand.x + '/' + this.stand.y
    if (this.last !== mark) {
      const floor = this.background.getContext('2d')!
      floor.save()
      try {
        floor.imageSmoothingEnabled = false
        drawMap(floor, this.game, 0.6, true, true)
      } finally {
        floor.restore()
      }
      this.last = mark
    }
    const p = this.map.getContext('2d')!
    p.drawImage(this.background, 0, 0)
    drawPlan(p, camera, shot, this.stand, aim)
    this.scene.dataset.focus = [camera.pose.x, camera.pose.y].map(Math.round).join(',')
    this.scene.dataset.shot = shot.id
    this.scene.dataset.seek = String(Math.round(1000 * t))
  }
  dispose() {
    this.game.dispose()
  }
}
