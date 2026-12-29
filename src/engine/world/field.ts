import type { Point, Room, Gate } from './model.ts'
import type { Progress } from './progress.ts'
import type { Party } from './motion.ts'
import { Patrols } from './pursuit.ts'
import { blocked } from './terrain.ts'

function fixed(g: Gate) {
  return !g.requires && !g.unless && !g.when
}

/** @brief 载入存档前仅按永久地形验证坐标。开关状态在进度恢复后统一求值。 */
export function permanent(room: Room): Room {
  if (!room.solids?.some((r) => !fixed(r))) return room
  return { ...room, solids: room.solids.filter(fixed) }
}

/** @brief 隔离单个房间的可变地形与巡逻状态，不修改作者的原始地图。 */
export class Field {
  private readonly template: Room
  private readonly dynamic: boolean
  private readonly story: Progress
  private revision = -1
  private delayed = false
  readonly patrols: Patrols
  room: Room

  constructor(room: Room, progress: Progress) {
    this.template = room
    this.room = permanent(room)
    this.dynamic = this.room !== room
    this.story = progress
    this.patrols = new Patrols(this.room)
  }

  /** @brief 关闭门前检查队伍轨迹及移动 NPC。占用中的门会延迟关闭，防止夹住角色。 */
  refresh(party?: Party) {
    if (!this.dynamic || (!this.delayed && this.revision === this.story.revision)) return
    this.revision = this.story.revision
    this.delayed = false
    const solids = this.template.solids!.filter((r) => {
      if (fixed(r)) return true
      if (!this.story.allows(r)) return false
      const area = { x: r.x - 6.999, y: r.y - 2.999, w: r.w + 13.998, h: r.h + 5.998 }
      const occupied = (a: Point, b = a) => blocked(a, b, area)
      if (
        (party &&
          (occupied(party.hero) ||
            (party.followers.length > 0 &&
              party.trail
                .slice(0, -1)
                .some((p, i) =>
                  occupied(
                    p,
                    i === party.trail.length - 2 ? party.followers.at(-1) : party.trail[i + 1],
                  ),
                )))) ||
        this.template.npcs?.some((n) => n.patrol && occupied(this.patrols.resolve(n)))
      ) {
        this.delayed = true
        return false
      }
      return true
    })
    if (solids.length === this.room.solids?.length && solids.every((r, i) => r === this.room.solids![i]))
      return
    this.room = { ...this.template, solids }
    this.patrols.terrain(this.room)
  }
}
