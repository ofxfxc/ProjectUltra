/** @file 预演传输控制。时间刻度按 60 Hz 输入帧推进，长谱的定位在浏览器绘制间隙执行。 */
import { pauseAudio, unlock, sfx } from '../../../player/index.ts'
import type { WaveTape } from '../../../engine/index.ts'
import { button, el, input, select, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import { guides, type Guides } from './handles.ts'
import { paint } from './canvas.ts'
import { Simulator } from './sim.ts'
import { steering, zoom } from './steering.ts'
import type { ChartBook } from './book.ts'
import { millis, bound, type ChartUI } from './ui.ts'

/** @brief 只在播放当前实时时刻时发声。定位与参数调整可以保留原试躲路径。 */
export function preview(
  s: Session,
  b: ChartBook,
  ui: ChartUI,
  signal: AbortSignal,
  clock: (sim: Simulator, playhead: number) => void,
  tape?: WaveTape,
) {
  const canvas = el<HTMLCanvasElement>('chart-preview')
  const playButton = button('chart-play')
  const seekBar = input('chart-time')
  const sim = new Simulator(
    ui.palette.preview,
    s.index,
    b.chart,
    (m) => {
      if (m.sound !== 'none') sfx(m.sound)
    },
    tape,
  )
  let pending = false,
    playing = false,
    clear = false,
    raf = 0,
    goal = 0,
    last = 0,
    debt = 0
  let overlay: Guides | undefined
  const controls = steering(canvas, b, ui, signal, () => overlay, pause)
  const schedule = () => {
    if (!raf && !signal.aborted) raf = requestAnimationFrame(pump)
  }
  function draw() {
    const { arena: a, hits } = sim.run
    const c = b.row
    const dodge = input('chart-control').checked
    const guide = input('chart-guides').checked && !dodge
    const event = c && sim.events.get(c.id)
    overlay = guide ? guides(c, a, event?.impact) : undefined
    const height = Math.max(
      320,
      Math.min(576, Math.ceil((204 * canvas.width) / Math.max(canvas.clientWidth, 320))),
    )
    if (height !== canvas.height) canvas.height = height
    paint(canvas, a, zoom(canvas), input('chart-debug').checked, overlay)
    const waiting = goal !== sim.frame && !sim.done
    const shown = waiting ? Math.min(sim.length, (goal * 1000) / 60) : sim.time
    seekBar.max = String(Math.ceil(sim.length * 0.06))
    seekBar.value = String(goal)
    seekBar.setAttribute('aria-valuetext', millis(shown) + ' s')
    setText(el('chart-timecode'), millis(shown) + ' / ' + millis(sim.length))
    button('chart-back').disabled = goal <= 0
    button('chart-next').disabled = sim.done && !waiting
    button('chart-forget').disabled = !sim.recorded
    setText(
      el('chart-live'),
      s.tr(a.mode) +
        '   ·   ' +
        ui.tr('stat') +
        ' ' +
        a.bullets.length +
        '   ·   ' +
        ui.tr('hits') +
        ' ' +
        hits,
    )
    setText(
      el('chart-playing'),
      waiting
        ? ui.tr('waiting')
        : event
          ? ui.tr('plays') + ' ' + event.count + '   ·   ' + millis(event.last) + ' s'
          : '',
    )
    const contact = c?.kind === 'fire' && (c.anchor === 'contact' || c.aim === 'heading')
    const hint = el('chart-gesture')
    const message = dodge
      ? 'controlHint'
      : !guide
        ? 'seekHint'
        : contact && !event
          ? 'pending'
          : c?.kind === 'fire'
            ? 'slide'
            : c?.kind === 'frame'
              ? 'frameHint'
              : 'seekHint'
    setText(hint, ui.tr(message))
    el('chart-view').dataset.frame = String(sim.frame)
    el('chart-view').setAttribute('aria-busy', String(waiting))
    clock(sim, shown)
  }
  function pause() {
    if (playing) pauseAudio(true)
    playing = false
    last = debt = 0
    playButton.setAttribute('aria-pressed', 'false')
    setText(playButton, '▶ ' + ui.tr('play'))
  }
  function pump(timestamp: number) {
    raf = 0
    if (signal.aborted) return
    const deadline = performance.now() + 8
    if (pending) {
      pending = false
      sim.reset(b.chart, clear)
      clear = false
      goal = bound(goal, 0, Math.ceil(sim.length * 0.06))
    }
    if (!sim.seek(goal, () => performance.now() >= deadline)) {
      draw()
      schedule()
      return
    }
    goal = sim.frame
    if (playing) {
      if (sim.done) sim.reset()
      const rate = Number(select('chart-rate').value)
      if (last) debt += bound(timestamp - last, 0, 100) * 0.06 * rate
      last = timestamp
      while (debt >= 1 && !sim.done) {
        sim.next(true, controls.current())
        debt--
        if (performance.now() >= deadline) break
      }
      goal = sim.frame
      debt = Math.min(debt, 6)
      if (sim.done && !input('chart-loop').checked) pause()
    }
    draw()
    if (playing) schedule()
  }
  function toggle() {
    if (playing) {
      pause()
      return
    }
    unlock()
    pauseAudio(false)
    playing = true
    playButton.setAttribute('aria-pressed', 'true')
    setText(playButton, 'Ⅱ ' + s.tr('pause'))
    schedule()
  }
  function jump(frame: number) {
    pause()
    goal = Math.max(0, Math.round(frame))
    schedule()
  }
  function restart(ms?: number, forget = false) {
    pending = true
    clear = clear || forget
    jump(ms === undefined ? goal : ms * 0.06)
  }
  function seek(ms: number) {
    jump(ms * 0.06)
  }
  button('chart-begin').onclick = () => jump(0)
  button('chart-back').onclick = () => jump(goal - 1)
  button('chart-next').onclick = () => jump(goal + 1)
  playButton.onclick = toggle
  seekBar.oninput = () => jump(seekBar.valueAsNumber)
  button('chart-forget').onclick = () => {
    controls.reset()
    restart(0, true)
  }
  input('chart-control').checked = false
  for (const key of ['debug', 'guides', 'control']) input('chart-' + key).onchange = schedule
  select('chart-zoom').onchange = schedule
  window.addEventListener('resize', schedule, { signal })
  window.addEventListener('blur', pause, { signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    { signal },
  )
  signal.addEventListener(
    'abort',
    () => {
      pause()
      cancelAnimationFrame(raf)
      sim.dispose()
    },
    { once: true },
  )
  pause()
  return {
    seek,
    restart,
    pause,
    toggle,
    paint: schedule,
    get ms() {
      return Math.round((goal * 1000) / 60)
    },
    get length() {
      return sim.length
    },
  }
}
