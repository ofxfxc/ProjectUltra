/** @file 在当前对象上包一层局部变换，在相同的深度绘制表情。 */
import type { DepthContext } from '../../player/styles.ts'
import type { Ink } from '../../player/paint.ts'
import { layers } from '../../player/layers.ts'
import { localMatrix, type FieldEffects } from '../../player/effects/local-pose.ts'
import { actorMarkBox, paintActorMark } from '../../player/effects/marks.ts'

/** @internal 可以复用于俯视、立绘、地面贴花和前景层。 */
export function decorate(
  who: DepthContext,
  x: number,
  y: number,
  draw: (c: Ink) => void,
  { pose, marks }: FieldEffects,
) {
  return (c: Ink) => {
    if (pose) {
      c.save()
      try {
        c.transform(...localMatrix(pose, x, y))
        draw(c)
      } finally {
        c.restore()
      }
    } else draw(c)
    if (marks)
      for (const mark of marks) {
        if (mark.alpha === 0) continue
        const box = actorMarkBox(mark, x + (pose?.dx ?? 0), y + (pose?.dy ?? 0))
        const view = { c, who, mark, box }
        c.save()
        try {
          c.globalAlpha *= mark.alpha ?? 1
          c.beginPath()
          c.rect(box.x, box.y, box.w, box.h)
          c.clip()
          layers.actorMark.draw(who.game.events, view, () => paintActorMark(view))
        } finally {
          c.restore()
          c.beginPath()
        }
      }
  }
}
