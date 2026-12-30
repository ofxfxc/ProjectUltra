/** @file 画面转动、地图取点、区域框选和试站位，统一鼠标、触屏与键盘。 */
import type { Point } from '../../../engine/index.ts'
import { lensLimits, type Shot } from '../../project/lens/model.ts'
import type { Session } from '../state.ts'
import { button, el, setText } from '../dom.ts'
import type { LensBook } from './book.ts'
import type { LensPreview } from './preview.ts'
import { cursor, drawZone, whole } from './geometry.ts'

type Tool = 'focus' | 'pawn' | 'draw'
const tools = ['focus', 'pawn', 'draw'] as const
const tabs = ['lens', 'cue', 'land'] as const
type Tab = (typeof tabs)[number]

function arrows(e: KeyboardEvent) {
  const x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
  const y = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
  if (!x && !y) return
  e.preventDefault()
  const n = e.shiftKey ? 8 : 1
  return { x: x * n, y: y * n }
}

function drag(
  canvas: HTMLCanvasElement,
  b: LensBook,
  signal: AbortSignal,
  apply: (start: Point, now: Point, shot: Shot, e: PointerEvent) => void,
) {
  let active: { id: number; from: Point; start: Shot } | undefined
  function update(e: PointerEvent) {
    if (!active || e.pointerId !== active.id) return
    apply(active.from, cursor(canvas, e), active.start, e)
  }
  function drop(e: PointerEvent) {
    if (e.pointerId !== active?.id) return
    active = undefined
    b.split()
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || active) return
      b.split()
      canvas.setPointerCapture(e.pointerId)
      active = { id: e.pointerId, from: cursor(canvas, e), start: b.shot }
      update(e)
    },
    { signal },
  )
  canvas.addEventListener('pointermove', update, { signal })
  canvas.addEventListener(
    'pointerup',
    (e) => {
      update(e)
      drop(e)
    },
    { signal },
  )
  canvas.addEventListener('pointercancel', drop, { signal })
  canvas.addEventListener('lostpointercapture', drop, { signal })
}

export function pilot(
  s: Session,
  b: LensBook,
  scene: LensPreview,
  redraw: () => void,
  repaint: () => void,
  signal: AbortSignal,
) {
  const screen = el<HTMLCanvasElement>('lens-frame'),
    map = el<HTMLCanvasElement>('lens-map')
  let tool: Tool = 'focus',
    panel: Tab = 'lens'
  const off = () => {
    b.split()
  }
  function switchPanel(next: Tab) {
    panel = next
    tool = next === 'cue' && b.index ? 'draw' : 'focus'
    b.split()
    show()
    el('lens-nav').parentElement!.scrollTop = 0
  }
  function show() {
    if (!b.index && tool === 'draw') tool = 'focus'
    for (const tab of tabs) {
      button('lens-' + tab).setAttribute('aria-pressed', String(tab === panel))
      el('lens-box-' + tab).hidden = tab !== panel
    }
    button('lens-draw').disabled = !b.index
    for (const t of tools) button('lens-' + t).setAttribute('aria-pressed', String(t === tool))
    setText(el('lens-note'), s.tr(`lens.${tool}Note`))
    map.dataset.tool = tool
    el('lens-nav').hidden = panel === 'land'
  }
  for (const tab of tabs) button('lens-' + tab).onclick = () => switchPanel(tab)
  for (const t of tools)
    button('lens-' + t).onclick = () => {
      if (t === 'draw' && panel !== 'cue') switchPanel('cue')
      else if (t === 'focus' && panel === 'cue') switchPanel('lens')
      else {
        tool = t
        b.split()
        show()
      }
    }
  const turn = (shot: Shot, x: number, y: number) => {
    if (
      b.patch(
        { yaw: whole(shot.yaw + x, lensLimits.yaw), tilt: whole(shot.tilt + y, lensLimits.tilt) },
        'orbit',
      )
    )
      redraw()
  }
  drag(screen, b, signal, (from, to, shot, e) => {
    if (!e.shiftKey) return turn(shot, (to.x - from.x) * 0.25, (from.y - to.y) * 0.2)
    const cx = whole(shot.cx + to.x - from.x, lensLimits.cx)
    const cy = whole(shot.cy + to.y - from.y, lensLimits.cy)
    if (b.patch({ cx, cy }, 'compose')) redraw()
  })
  screen.addEventListener(
    'wheel',
    (e) => {
      if (!e.deltaY || e.ctrlKey) return
      e.preventDefault()
      if (b.patch({ zoom: whole(b.shot.zoom - Math.sign(e.deltaY) * 4, lensLimits.zoom) }, 'wheel'))
        redraw()
    },
    { passive: false, signal },
  )
  screen.onkeydown = (e) => {
    const a = arrows(e)
    if (a) turn(b.shot, a.x, -a.y)
  }
  screen.onblur = screen.onkeyup = off
  screen.addEventListener('pointerleave', off, { signal })
  function focus(to: Point) {
    if (b.patch({ x: whole(to.x, lensLimits.x), y: whole(to.y, lensLimits.y) }, 'point')) redraw()
  }
  function pose(to: Point) {
    scene.move(to)
    repaint()
  }
  drag(map, b, signal, (from, to, _, e) => {
    if (tool === 'pawn') pose(to)
    else if (tool === 'focus') focus(to)
    else if (b.index && b.patch({ zone: drawZone(from, to, e.shiftKey ? 1 : 24) }, 'zone')) redraw()
  })
  map.onkeydown = (e) => {
    const a = arrows(e)
    if (!a) return
    if (tool === 'pawn') pose({ x: scene.stand.x + a.x, y: scene.stand.y + a.y })
    else if (tool === 'focus') focus({ x: b.shot.x + a.x, y: b.shot.y + a.y })
    else if (b.index) {
      const r = b.shot.zone ?? drawZone(scene.stand, scene.stand)
      b.patch(
        { zone: { ...r, x: whole(r.x + a.x, [0, 768 - r.w]), y: whole(r.y + a.y, [0, 432 - r.h]) } },
        'zone',
      )
      redraw()
    }
  }
  map.onblur = map.onkeyup = off
  return show
}
