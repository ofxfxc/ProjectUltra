/** @file 装入编辑器当前房间。每次预演都有独立的世界，调用方在关闭面板时释放游戏。 */
import { Game } from '../../engine/index.ts'
import { gateName } from '../project/ground-story.ts'
import { makeGame } from '../project/game.ts'
import { homeId } from '../project/route.ts'
import type { LensPlan } from '../project/lens/model.ts'
import type { Session } from './state.ts'

/** @brief 只加载，不推进逻辑时钟。可传入尚未应用的镜头清单。 */
export function rehearsal(s: Session, lens: LensPlan | undefined = s.page.lens) {
  const id = s.board.room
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
