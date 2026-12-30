/** @file 触摸、鼠标和键盘都以一次松开为撤销边界。取消手势不会留下半笔。 */
import { gardenSize } from '../../kit/index.ts'
import { cols } from '../project/ground.ts'
import { el, button, setText } from './dom.ts'
import { FloorStroke, cursorAt, tools, type Tool } from './floor-brush.ts'
import { repaintFloor } from './floor-scene.ts'
import { stroke } from './stroke.ts'
import type { Session } from './state.ts'

interface Controls {
  tool: (name: Tool) => void
  select: () => void
  notice: (skipped: boolean) => void
  probe: () => void
}

/** @brief 只在地面页且未进入实时试玩时接收画图输入。渲染按显示刷新率合并。 */
export function floorInput(s: Session, ui: Controls) {
  const canvas = el<HTMLCanvasElement>('game')
  const allowed = () =>
    s.board.floor.editing &&
    s.pane === 'map' &&
    s.page.map.ground &&
    !document.body.hasAttribute('data-live')
  const local = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect()
    const p = s.board.floor.camera.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
    return cursorAt(p.x, p.y)
  }
  const pans = { left: [-1, 0], up: [0, -1], down: [0, 1], right: [1, 0] } as const
  function controls() {
    const { x, y, scale, w, h } = s.board.floor.camera
    setText(button('floor-fit'), scale + '×')
    button('floor-out').disabled = scale <= 1
    button('floor-in').disabled = scale >= 4
    button('floor-left').disabled = !x
    button('floor-up').disabled = !y
    button('floor-right').disabled = x + w >= canvas.width
    button('floor-down').disabled = y + h >= canvas.height
  }
  function zoom(factor: number) {
    const b = s.board.floor
    if (!allowed() || b.stroke) return
    b.camera.zoom(b.camera.scale * factor, b.cursor)
    repaint()
  }
  for (const [id, n] of [
    ['in', 2],
    ['out', 0.5],
    ['fit', 0],
  ] as const)
    button('floor-' + id).onclick = () => zoom(n)
  for (const [id, [dx, dy]] of Object.entries(pans))
    button('floor-' + id).onclick = () => {
      const b = s.board.floor
      if (!allowed() || b.stroke) return
      const { x, y } = b.camera
      b.camera.pan(dx, dy)
      b.cursor = cursorAt(
        ((b.cursor % cols) + 0.5) * gardenSize + b.camera.x - x,
        (Math.floor(b.cursor / cols) + 0.5) * gardenSize + b.camera.y - y,
      )
      repaint()
    }
  let frame = 0
  function repaint() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!allowed()) return
      controls()
      ui.probe()
      repaintFloor(canvas, s.draft, s.board.floor)
    })
  }
  function move(cell: number) {
    const b = s.board.floor
    if (!allowed() || b.cursor === cell) return
    b.cursor = cell
    b.stroke?.move(cell)
    repaint()
  }
  function begin(cell: number, sample: boolean) {
    const b = s.board.floor
    ui.notice(false)
    b.cursor = cell
    if (sample || b.tool === 'sample') {
      b.sample(s.page.map.ground!, cell)
      ui.select()
    } else b.stroke = new FloorStroke(s.page.map, b, cell)
    repaint()
  }
  function finish(keep: boolean) {
    const b = s.board.floor,
      ink = b.stroke
    b.stroke = undefined
    if (keep && ink && allowed() && s.page.map === ink.source) {
      s.editPage((d) => {
        d.map.ground = ink.preview
      })
      ui.notice(ink.skipped.size > 0)
    }
    repaint()
  }
  const dragging = stroke(canvas, {
    begin(e) {
      if (!allowed() || s.board.floor.stroke) return false
      canvas.focus({ preventScroll: true })
      begin(local(e), e.shiftKey)
      return true
    },
    move: (e) => move(local(e)),
    release(e) {
      move(local(e))
      finish(true)
    },
    end: () => finish(false),
  })
  // 部分触屏浏览器给外接鼠标只发 MouseEvent。重复报告同一格由 move 合并。
  const hover = (e: MouseEvent) => {
    if (!e.buttons && !dragging() && !s.board.floor.stroke && allowed()) move(local(e))
  }
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') hover(e)
  })
  canvas.addEventListener('mousemove', hover)
  const directions: Record<string, [number, number]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  }
  canvas.addEventListener('keydown', (e) => {
    if (!allowed() || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
    const b = s.board.floor
    if (e.key === 'Escape') {
      e.preventDefault()
      finish(false)
      return
    }
    if (dragging()) return
    if (['+', '=', '-', '0'].includes(e.key)) {
      e.preventDefault()
      zoom(e.key === '0' ? 0 : e.key === '-' ? 0.5 : 2)
    } else if (Object.hasOwn(directions, e.key)) {
      e.preventDefault()
      const [x, y] = directions[e.key]
      move(
        cursorAt(((b.cursor % cols) + x) * gardenSize, (Math.floor(b.cursor / cols) + y) * gardenSize),
      )
      b.camera.follow(b.cursor)
    } else if (e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat && !b.stroke) begin(b.cursor, e.shiftKey)
    } else if (/^[1-8]$/.test(e.key) && !b.stroke) {
      e.preventDefault()
      ui.tool(tools[Number(e.key) - 1])
    }
  })
  canvas.addEventListener('keyup', (e) => {
    if (!dragging() && s.board.floor.stroke && (e.code === 'Space' || e.key === 'Enter')) {
      e.preventDefault()
      finish(true)
    }
  })
  canvas.addEventListener('blur', () => {
    if (s.board.floor.stroke) finish(false)
  })
  return repaint
}
