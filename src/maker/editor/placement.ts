/** @file 地图编辑。指针操作按整次拖动撤销，滑杆也能完全通过键盘操作。 */
import type { Point } from '../../engine/index.ts'
import {
  paths,
  mapLimits,
  separated,
  targets,
  type Placement,
  type Target,
} from '../project/placement.ts'
import { clearStart } from '../project/pieces.ts'
import { PiecePanel } from './piece-panel.ts'
import { pickPiece } from './board.ts'
import { el, select, options, setText } from './dom.ts'
import { markers, pinColors } from './paths.ts'
import type { Session } from './state.ts'

type Knob = keyof typeof mapLimits
const suffix = { x: ' px', y: ' px', delay: ' ms', pace: ' px/s', reach: ' px' }

/** @brief 选择已有标记时保留鼠标与脚底的偏移，点击空地则直接移动选中项。 */
function hit(map: Placement, p: Point, selected: Target) {
  const order = [selected, ...markers(map).filter((k) => k !== selected)]
  return order.find((k) => {
    const at = map[k]
    return Math.abs(p.x - at.x) <= 16 && p.y >= at.y - (k === 'turn' ? 7 : 48) && p.y <= at.y + 36
  })
}

function constrain(n: number, axis: 'x' | 'y') {
  const [lo, hi] = mapLimits[axis]
  return Math.min(hi, Math.max(lo, Math.round(n)))
}

/** @brief 为地图创建一组静态控件。切换语言、撤销或加载作品时仅同步内容。 */
export class PlacementUI {
  private readonly book: Session
  private readonly objects: PiecePanel
  private readonly knobs: (() => void)[] = []
  private readonly pins = new Map<Target, HTMLButtonElement>()
  constructor(s: Session) {
    this.book = s
    this.objects = new PiecePanel(s)
    const behavior = select('behavior')
    behavior.onchange = () =>
      s.edit(({ map }) => {
        map.behavior = behavior.value as Placement['behavior']
        // 隐藏巡逻员期间，作者可能把队伍起点挪到了它的旧位置。
        if (!separated(map)) map.rover.x = map.spawn.x + (map.spawn.x > 384 ? -140 : 140)
      })
    for (const [i, key] of targets.entries()) {
      const pin = document.createElement('button')
      pin.dataset.pin = key
      pin.style.setProperty('--pin', pinColors[key])
      const badge = document.createElement('b'),
        title = document.createElement('span')
      badge.textContent = String(i + 1)
      pin.append(badge, title)
      pin.onclick = () => this.choose(key)
      el('positions').append(pin)
      this.pins.set(key, pin)
    }
    for (const label of document.querySelectorAll<HTMLElement>('[data-knob]'))
      this.slider(label, label.dataset.knob as Knob)
    this.point(el<HTMLCanvasElement>('game'))
  }

  private choose(key: Target) {
    this.book.target = key
    this.book.history.split()
    this.book.refresh(false)
  }
  private place(point: Point, group: string) {
    const s = this.book,
      k = s.target
    const at = { x: constrain(point.x, 'x'), y: constrain(point.y, 'y') }
    if (s.board.editing) return this.objects.move(at, group)
    const next = { ...s.draft.map, [k]: at }
    const blocked = s.draft.pieces?.some((p) => !clearStart(next, p))
    const valid = !blocked && separated(next)
    setText(el('overlap'), s.tr(blocked ? 'piece.blocked' : 'overlap'))
    el('overlap').hidden = valid
    if (!valid) return false
    s.edit((d) => {
      d.map[k] = at
    }, group)
    return true
  }
  private slider(box: HTMLElement, key: Knob) {
    const s = this.book,
      caption = document.createElement('span'),
      label = document.createElement('span')
    const output = document.createElement('output'),
      range = document.createElement('input')
    if (key === 'x' || key === 'y') label.textContent = key.toUpperCase()
    else label.dataset.t = key
    range.id = 'place-' + key
    range.type = 'range'
    const [min, max] = mapLimits[key]
    range.min = String(min)
    range.max = String(max)
    output.htmlFor.add(range.id)
    caption.append(label, output)
    box.append(caption, range)
    const value = () => (key === 'x' || key === 'y' ? s.draft.map[s.target][key] : s.draft.map[key])
    range.oninput = () => {
      const n = range.valueAsNumber
      const group = 'place-' + key
      if (key === 'x' || key === 'y') {
        if (!this.place({ ...s.draft.map[s.target], [key]: n }, group)) range.value = String(value())
      } else
        s.edit((d) => {
          d.map[key] = n
        }, group)
    }
    range.onchange = () => s.history.split()
    this.knobs.push(() => {
      const v = value()
      range.value = String(v)
      setText(output, v + suffix[key])
    })
  }
  private point(canvas: HTMLCanvasElement) {
    const s = this.book
    let drag: { id: number; offset: Point } | undefined
    const allowed = () => s.pane === 'map' && !document.body.hasAttribute('data-live')
    const local = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: ((e.clientX - rect.left) * canvas.width) / rect.width,
        y: ((e.clientY - rect.top) * canvas.height) / rect.height,
      }
    }
    const move = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId || !allowed()) return
      const p = local(e)
      this.place({ x: p.x + drag.offset.x, y: p.y + drag.offset.y }, 'pin')
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (!allowed() || drag || e.button !== 0 || !e.isPrimary) return
      const p = local(e),
        map = s.draft.map,
        name = s.board.editing ? undefined : hit(map, p, s.target),
        piece = s.board.editing
          ? pickPiece(s.draft.pieces ?? [], p, s.board.selected(s.draft))
          : undefined,
        target = name ? map[name] : piece
      if (s.board.editing && !s.draft.pieces?.length) return
      if (!target && (p.y < mapLimits.y[0] - 10 || p.y > mapLimits.y[1] + 10)) return
      e.preventDefault()
      s.history.split()
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
      drag = {
        id: e.pointerId,
        offset: target ? { x: target.x - p.x, y: target.y - p.y } : { x: 0, y: 0 },
      }
      if (name) this.choose(name)
      else if (piece) this.objects.choose(piece.id)
      else move(e)
    })
    const arrows: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    canvas.addEventListener('keydown', (e) => {
      if (!allowed() || drag || e.altKey || e.ctrlKey || e.metaKey || !Object.hasOwn(arrows, e.key))
        return
      const p = s.board.editing ? s.board.selected(s.draft) : s.draft.map[s.target]
      if (!p) return
      const [dx, dy] = arrows[e.key],
        step = e.shiftKey ? 8 : 1
      e.preventDefault()
      if (!e.repeat) s.history.split()
      this.place({ x: p.x + dx * step, y: p.y + dy * step }, 'nudge')
    })
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', move)
    canvas.addEventListener('lostpointercapture', (e) => {
      if (e.pointerId === drag?.id) {
        drag = undefined
        s.history.split()
      }
    })
  }
  draw(full: boolean) {
    this.objects.draw()
    const s = this.book,
      map = s.draft.map,
      active = markers(map)
    if (!active.includes(s.target)) s.target = 'spawn'
    if (full) {
      const b = select('behavior')
      options(b, paths, (v) => s.tr(v as Placement['behavior']))
      b.value = map.behavior
    }
    for (const [k, pin] of this.pins) {
      pin.hidden = !active.includes(k)
      pin.setAttribute('aria-pressed', String(k === s.target))
      setText(pin.lastElementChild as HTMLElement, s.tr(k))
    }
    el('overlap').hidden = true
    el('pursuit').hidden = map.behavior !== 'chase'
    setText(
      el('paths-tip'),
      s.tr(
        map.behavior === 'chase' ? 'pathHelp' : map.behavior === 'patrol' ? 'shareResult' : 'followHelp',
      ),
    )
    for (const fn of this.knobs) fn()
  }
}
