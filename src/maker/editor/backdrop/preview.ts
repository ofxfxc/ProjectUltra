/** @file 复用战斗的角色站位和图集取样。试映只读初始战况，强制条件仅作用于选中的一层。 */
import { Game, I18n } from '../../../engine/index.ts'
import { drawBattle, drawBackdrop, layers, playerMessages } from '../../../player/index.ts'
import { createTheme, grid } from '../../../kit/index.ts'
import { makeGame } from '../../project/game.ts'
import { layerStyle, motionLimits } from '../../project/backdrop.ts'
import { visibleWhen } from '../../project/scene-painter.ts'
import { button, input, select, el, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import type { BackdropBook } from './book.ts'

const skin = createTheme()
function clamp(n: number, [a, b]: readonly [number, number]) {
  return Math.min(b, Math.max(a, Math.round(n)))
}
/** @brief 鼠标和单指拖动采用逻辑像素。一个指针的整笔位移合并进一个撤销点。 */
function handles(surface: HTMLCanvasElement, book: BackdropBook, draw: () => void, signal: AbortSignal) {
  let from: { id: number; x: number; y: number; u: number; v: number; layer: string } | undefined
  function offset(x: number, y: number, group?: string) {
    if (
      book.edit((row) => {
        row.x = clamp(x, motionLimits.x)
        row.y = clamp(y, motionLimits.y)
      }, group)
    )
      draw()
  }
  surface.addEventListener(
    'pointerdown',
    (e) => {
      const row = book.row
      if (!row || e.button !== 0 || from) return
      surface.setPointerCapture(e.pointerId)
      from = { id: e.pointerId, x: e.clientX, y: e.clientY, u: row.x, v: row.y, layer: row.id }
      book.split()
    },
    { signal },
  )
  function drag(e: PointerEvent) {
    if (!from || from.id !== e.pointerId || from.layer !== book.row?.id) return
    const size = surface.getBoundingClientRect()
    if (size.width && size.height)
      offset(
        from.u + ((e.clientX - from.x) * surface.width) / size.width,
        from.v + ((e.clientY - from.y) * surface.height) / size.height,
        'drag',
      )
  }
  surface.addEventListener('pointermove', drag, { signal })
  const end = (e: PointerEvent) => {
    if (e.pointerId !== from?.id) return
    // 最后半帧的位移可能只随抬手到达。取消与失去捕获时沿用上次有效坐标。
    if (e.type === 'pointerup') drag(e)
    from = undefined
    book.split()
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    surface.addEventListener(name, end, { signal })
  surface.addEventListener(
    'keydown',
    (e) => {
      const row = book.row
      if (!row || e.altKey || e.ctrlKey || e.metaKey) return
      const step = e.shiftKey ? 10 : 1
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
      if (!dx && !dy) return
      e.preventDefault()
      e.stopPropagation()
      offset(row.x + dx, row.y + dy, 'nudge')
    },
    { signal },
  )
  surface.addEventListener('keyup', () => book.split(), { signal })
}

export function preview(s: Session, b: BackdropBook, draw: () => void, signal: AbortSignal) {
  const canvas = el<HTMLCanvasElement>('scene-view'),
    c = canvas.getContext('2d')!
  const player = button('scene-play'),
    seek = input('scene-seek')
  const solo = input('scene-solo'),
    show = input('scene-show'),
    mode = select('scene-preview')
  const project = makeGame(s.draft)
  const tr = new I18n(project.locale, playerMessages, project.locales)
  const game = new Game(project, undefined, tr, { role: 'trial' })
  let raf = 0,
    time = 0,
    base = 0
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(raf)
      game.dispose()
    },
    { once: true },
  )
  const battle = game.encounter(s.battle)
  const palette = new Map(s.draft.art?.sources.map((i) => [i.id, i.asset]))
  solo.checked = false
  show.checked = true
  mode.value = 'live'
  function scene() {
    const drawGrid = () => grid(c, time, 272)
    if (!b.scene.layers.length || b.scene.grid === 'under') drawGrid()
    for (const row of b.scene.layers) {
      if (solo.checked && b.row !== row) continue
      const image = palette.get(row.source)
      if (!image) continue
      const active =
        b.row === row && mode.value !== 'live' ? mode.value === 'pass' : visibleWhen(row, battle)
      drawBackdrop(c, image, layerStyle(row, active), time)
    }
    if (b.scene.grid === 'over' && b.scene.layers.length) drawGrid()
  }
  layers.background.wrap(battle.scope, scene, 10)
  const readout = el('scene-time')
  function paint() {
    if (signal.aborted) return
    const height = show.checked ? 432 : 272
    if (canvas.height !== height) canvas.height = height
    c.fillStyle = '#000'
    c.fillRect(0, 0, canvas.width, canvas.height)
    if (show.checked) drawBattle(c, battle, time, skin)
    else scene()
    setText(readout, time.toFixed(2) + ' s')
    seek.value = String(Math.round(time * 1000))
  }
  function frame(now: number) {
    if (!raf || signal.aborted) return
    time = (time + Math.max(0, now - base) / 1000) % 30
    base = now
    paint()
    raf = requestAnimationFrame(frame)
  }
  function play(on: boolean) {
    if (raf) cancelAnimationFrame(raf)
    base = performance.now()
    raf = on ? requestAnimationFrame(frame) : 0
    setText(player, s.tr(on ? 'scene.pause' : 'scene.play'))
    player.setAttribute('aria-pressed', String(on))
  }
  play(false)
  player.addEventListener('click', () => play(!raf), { signal })
  seek.addEventListener(
    'input',
    () => {
      play(false)
      time = seek.valueAsNumber / 1000
      paint()
    },
    { signal },
  )
  for (const ctl of [show, solo, mode]) ctl.addEventListener('change', paint, { signal })
  handles(canvas, b, draw, signal)
  return paint
}
