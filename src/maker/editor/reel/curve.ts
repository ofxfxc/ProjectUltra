/** @file 分镜的曲线辅助线。只绘制在暂停的编辑预览中，不写到片段或回放。 */
import { scenePose, type SceneMotion } from '../../../player/index.ts'
import type { Strip } from '../../project/reel.ts'

/** @brief 二次弧线走过一半参数距离时对应的时间比例。 */
export function bendTime(track: Readonly<SceneMotion>) {
  return track.ease === 'in' ? Math.SQRT1_2 : track.ease === 'out' ? 1 - Math.SQRT1_2 : 0.5
}
/** @brief 中点以起止位置的平均值为基准。随后平移整条轨迹时不会消除弯曲。 */
export function bendThrough(t: SceneMotion, x: number, y: number) {
  const a = t.x ?? 384,
    b = t.y ?? 216
  t.bendX = Math.round(x - (a + (t.toX ?? a)) / 2)
  t.bendY = Math.round(y - (b + (t.toY ?? b)) / 2)
}
export function guide(canvas: HTMLCanvasElement, t: Readonly<Strip> | undefined, time: number) {
  if (!t || t.kind === 'cue') return
  const a = scenePose(t, 0),
    m = scenePose(t, bendTime(t)),
    b = scenePose(t, 1)
  const c = canvas.getContext('2d')!
  c.save()
  try {
    const path = new Path2D()
    path.moveTo(a.x, a.y)
    path.quadraticCurveTo(2 * m.x - (a.x + b.x) / 2, 2 * m.y - (a.y + b.y) / 2, b.x, b.y)
    c.lineWidth = 4
    c.strokeStyle = '#0b0925'
    c.stroke(path)
    c.lineWidth = 2
    c.strokeStyle = '#93fdec'
    c.setLineDash([6, 4])
    c.stroke(path)
    c.setLineDash([])
    for (const k of [a, b, m]) {
      c.fillStyle = '#0b0925'
      c.fillRect(Math.round(k.x) - 7, Math.round(k.y) - 7, 14, 14)
      c.fillStyle = k === m ? '#ffd658' : '#93fdec'
      c.fillRect(Math.round(k.x) - 5, Math.round(k.y) - 5, 10, 10)
    }
    if (time >= t.at && time <= t.at + t.duration) {
      const here = scenePose(t, (time - t.at) / t.duration)
      const ring = new Path2D()
      ring.arc(here.x, here.y, 11, 0, Math.PI * 2)
      c.lineWidth = 5
      c.strokeStyle = '#0b0925'
      c.stroke(ring)
      c.lineWidth = 2
      c.strokeStyle = '#fffeef'
      c.stroke(ring)
    }
  } finally {
    c.restore()
  }
}
