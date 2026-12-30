/** @file 每次排练重新建立世界。编辑器测试开关、脚底碰撞、视野、走跑和路点事件各用正式系统。 */
import type { Game } from '../../../engine/index.ts'
import { district } from '../../project/atlas.ts'
import { itinerary, newMotion } from '../../project/movement.ts'
import { rehearsal } from '../rehearsal.ts'
import type { Session } from '../state.ts'
import type { RouteBook } from './book.ts'

const none = new Set<string>()
export type Mark = { id: string; index: number; at: number; cue?: string }

/** @brief solo 只为当前演员试走选中路线。ensemble 让房间内所有人按作者设定演出。 */
export class WalkTrial {
  readonly game: Game
  readonly held = new Set<string>()
  readonly log: Mark[] = []
  frame = 0
  constructor(s: Session, b: RouteBook, solo: boolean) {
    const source = b.preview(s.draft)
    const page = district(source, b.room)!
    const actor = page.pieces?.find((p) => p.id === b.actor?.id)
    // 单线预演保留其他角色的图像和占地，撤下他们的进场动作及所有房间规则。
    if (solo) {
      delete page.logic
      for (const p of page.pieces ?? []) if (p !== actor && p.motion) delete p.motion.path
      if (actor && b.path) {
        actor.motion ??= newMotion()
        delete actor.motion.path
      }
    }
    const game = (this.game = rehearsal(s, page.lens, source))
    const w = game.world
    // 排练不打开交互界面、不进入战斗或切图。剧情实测留给完整试玩。
    if (solo)
      game.events.on('npc:drive', (e) => {
        if (e.data.npc.id !== actor?.id) e.cancel()
      })
    game.events.on('npc:before', (e) => e.cancel(), { priority: 100 })
    game.events.on('room:before', (e) => e.cancel(), { priority: 100 })
    game.events.on('npc:state', ({ data: { id, point, cue } }) => {
      if (point === undefined) return
      this.log.push({ id, index: point, at: this.frame, cue })
      if (this.log.length > 32) this.log.shift()
    })
    if (solo && actor && b.path) w.orderNpc(actor.id, itinerary(b.path))
  }
  step(count = 1) {
    for (let i = 0; i < count; i++) {
      this.frame++
      this.game.step(1 / 60, this.held, none)
    }
  }
  dispose() {
    this.held.clear()
    this.game.dispose()
  }
}
