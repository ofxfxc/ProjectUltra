/** @file 为取景器装载独立世界，复用正式游戏的图层、景深、转轴和投影。 */
import { Game, Projection, type Point } from '../../../engine/index.ts'
import { styles } from '../../../player/index.ts'
import { gateName } from '../../project/ground-story.ts'
import { lensIn, type RoomLens } from '../../project/lens/binding.ts'
import { homeId } from '../../project/route.ts'
import { makeGame } from '../../project/game.ts'
import { drawMap } from '../../project/map.ts'
import type { Session } from '../state.ts'
import { el } from '../dom.ts'
import type { LensBook } from './book.ts'
import { previewCamera } from './geometry.ts'
import { drawPlan, guides } from './scope.ts'

function stage(s: Session, book: LensBook) {
  const id = s.board.room
  const lens = book.plan
  const d = s.draft
  const draft =
    id === homeId
      ? { ...d, lens }
      : { ...d, rooms: d.rooms?.map((r) => (r.id === id ? { ...r, lens } : r)) }
  const full = makeGame(draft, { arrival: false })
  const room = full.rooms.find((r) => r.id === id)!
  const game = new Game({ ...full, rooms: [room, ...full.rooms.filter((r) => r !== room)] })
  // 只复制地图编辑区的试用通道，不移动原稿的物件控制柄。
  const { board } = s
  if (board.editing || board.floor.editing) {
    const save = game.save()
    const flags = new Set(save.world.flags)
    if (board.floor.editing && board.floor.layer !== 'base') {
      for (const gate of board.floor.active) flags.add(gateName(gate))
    } else if (board.editing) {
      if (board.ending !== 'start') {
        flags.add('done')
        flags.add(board.ending)
      }
      for (const gate of board.on) flags.add(gateName(gate))
    }
    if (flags.size !== save.world.flags.length) {
      save.world.flags = [...flags]
      game.restore(save)
    }
  }
  return game
}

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
  readonly stand: Point
  constructor(s: Session, book: LensBook) {
    this.game = stage(s, book)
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
    const camera = (this.projection = previewCamera(preceding, shot, t, this.stand))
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
    drawPlan(p, camera, shot, this.stand)
    this.scene.dataset.shot = shot.id
    this.scene.dataset.seek = String(Math.round(1000 * t))
  }
  dispose() {
    this.game.dispose()
  }
}
