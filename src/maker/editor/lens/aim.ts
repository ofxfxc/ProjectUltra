/** @file 试镜独占的两条焦点轨。可拖动队伍观看追赶效果，不推进游戏时间。 */
import type { CameraFollow, Point, Point3, World } from '../../../engine/index.ts'
import type { Shot } from '../../project/lens/model.ts'
import { readAim } from '../../project/lens/aim.ts'
import { tracker } from '../../project/lens/track.ts'

function moved(w: World, stand: Point, shot: Shot) {
  const target = readAim(w, shot)
  if (!target) return
  const { id, at } = target
  if (id.startsWith('$')) {
    at.x += stand.x - w.hero.x
    at.y += stand.y - w.hero.y
  }
  return at
}

/** @brief 跟拍时不重建取景图，切换或修改机位才重置移动残量。 */
class PreviewTrack {
  private key?: Shot
  private motion?: CameraFollow
  private time = 0
  sample(shot: Shot, target: Point3 | undefined, fallback: Point3, now: number) {
    if (this.key !== shot || !this.motion) {
      this.key = shot
      this.motion = tracker(target ?? fallback, shot.track)
    } else if (target) {
      this.motion.step(target, Math.max(0.001, Math.min((now - this.time) / 1000, 0.1)))
    }
    this.time = now
    return this.motion.save()
  }
}
type Sample = ReturnType<PreviewTrack['sample']>
const running = ({ point, goal }: Sample) =>
  Math.abs(point.x - goal.x) + Math.abs(point.y - goal.y) > 0.075
/** @brief 拖动时间条按两个机位各自的当前站位插值。静止时不申请后续帧。 */
export class PreviewAim {
  private from = new PreviewTrack()
  private to = new PreviewTrack()
  frame(w: World, stand: Point, a: Shot, b: Shot, now: number) {
    const start = this.from.sample(a, moved(w, stand, a), { ...stand, z: 0 }, now)
    const end = this.to.sample(b, moved(w, stand, b), start.point, now)
    return {
      from: start.point,
      to: end.point,
      goal: end.goal,
      settling: !!((a.follow && running(start)) || (b.follow && running(end))),
    }
  }
}
