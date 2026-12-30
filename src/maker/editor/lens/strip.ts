/** @file 用房间四角的实际投影绘制镜头缩略符号，便于区分手动、条件与锁定机位。 */
import { button, el, hint } from '../dom.ts'
import type { Session } from '../state.ts'
import type { Shot } from '../../project/lens/model.ts'
import { previewCamera } from './geometry.ts'
import type { LensBook } from './book.ts'

function icon(c: CanvasRenderingContext2D, s: Shot, active: boolean) {
  c.clearRect(0, 0, 48, 36)
  const camera = previewCamera(s, s, 1, { x: 384, y: 216 })
  const flag = !!s.when || !!s.zone
  const color = flag ? '#ff97bb' : active ? '#66f4da' : '#bcbfda'
  c.fillStyle = color + '38'
  c.strokeStyle = color
  c.lineWidth = 2
  c.beginPath()
  for (const [x, y] of [
    [-178, -119],
    [178, -119],
    [178, 119],
    [-178, 119],
  ]) {
    const p = camera.project({ x: x + camera.pose.x, y: y + camera.pose.y })!
    c.lineTo(24 + (p.x - 384) / (camera.pose.zoom * 13), 18 + (p.y - 216) / (camera.pose.zoom * 13))
  }
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = active ? '#ffe361' : color
  c.fillRect(22, 16, 4, 4)
}
const mode = (s: Shot) => (s.distance ? 'space' : s.tilt ? 'tilted' : 'flat')

export function strip(s: Session, b: LensBook, redraw: () => void) {
  const line = el('lens-shots')
  const nodes = new Map<string, HTMLButtonElement>()
  const tap = (id: string, press: () => boolean) => {
    button('lens-' + id).onclick = () => {
      if (press()) redraw()
    }
  }
  tap('left', () => b.move(-1))
  tap('right', () => b.move(1))
  tap('new', () => b.add(false))
  tap('copy', () => b.add())
  tap('delete', () => b.remove())
  tap('undo', () => b.undo())
  tap('redo', () => b.undo(true))
  let key = ''
  return () => {
    button('lens-new').disabled = button('lens-copy').disabled = b.full
    button('lens-left').disabled = !b.canMove(-1)
    button('lens-right').disabled = !b.canMove(1)
    button('lens-delete').disabled = !b.canRemove
    button('lens-undo').disabled = !b.canUndo
    button('lens-redo').disabled = !b.canRedo
    const ids = b.shots.map((sh) => sh.id).join('/')
    if (ids !== key) {
      key = ids
      nodes.clear()
      line.replaceChildren(
        ...b.shots.map((shot, i) => {
          const label = document.createElement('button')
          const graphic = document.createElement('canvas')
          graphic.width = 48
          graphic.height = 36
          const text = document.createElement('span')
          label.dataset.id = shot.id
          label.append(graphic, text)
          label.onclick = () => {
            b.select(i)
            redraw()
          }
          nodes.set(shot.id, label)
          return label
        }),
      )
    }
    for (const [i, shot] of b.shots.entries()) {
      const node = nodes.get(shot.id)!
      const signal = shot.when || shot.zone
      const selected = i === b.index
      icon(node.querySelector('canvas')!.getContext('2d')!, shot, selected)
      const n = String(i + 1).padStart(2, '0')
      node.querySelector('span')!.textContent = n + (shot.lock ? ' ◆' : signal ? ' ◇' : '')
      node.setAttribute('aria-current', String(selected))
      hint(
        node,
        [n, s.tr(`lens.${mode(shot)}`), shot.id, shot.when, shot.zone ? s.tr('lens.area') : '']
          .filter(Boolean)
          .join(' · '),
      )
    }
    const active = nodes.get(b.shot.id)!
    if (active.offsetLeft < line.scrollLeft) line.scrollLeft = active.offsetLeft
    else if (active.offsetLeft + active.offsetWidth > line.scrollLeft + line.clientWidth)
      line.scrollLeft = active.offsetLeft + active.offsetWidth - line.clientWidth
  }
}
