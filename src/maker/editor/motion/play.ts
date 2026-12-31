/** @file 试走、逐帧和全场排练。仅在播放中申请浏览器帧，后台标签页不积累时间。 */
import { drawMap } from '../../project/map.ts'
import { button, el, input, select, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import type { RouteBook } from './book.ts'
import { guides } from './ink.ts'
import { inspectRoute } from './paths.ts'
import { WalkTrial } from './trial.ts'
import { actorName } from '../actor-name.ts'
const directions: Record<string, string> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Shift: 'back',
}

/** @brief 静态取景只在演员变化时重建。插入与拖动路点不重新装载图集。 */
export function stage(s: Session, b: RouteBook, signal: AbortSignal, fail: (error: unknown) => void) {
  const { tr } = s
  const canvas = el<HTMLCanvasElement>('move-stage')
  const c = canvas.getContext('2d')!
  const play = button('move-play'),
    step = button('move-step'),
    reset = button('move-reset')
  const mode = select('move-mode'),
    ink = input('move-ink'),
    snap = input('move-snap'),
    lens = input('move-lens')
  const trace = el('move-trace'),
    stats = el('move-distance')
  const still = document.createElement('canvas')
  still.width = 768
  still.height = 432
  let preview: WalkTrial | undefined
  let live: WalkTrial | undefined
  let cast = ''
  let path: ReturnType<typeof inspectRoute> | undefined
  let last = 0,
    time = 0,
    handle = 0
  let playing = false
  const scene = () => !!(live && lens.checked && s.page.lens)
  function labels() {
    play.disabled = step.disabled = mode.value === 'solo' && !b.actor?.motion && (!b.actor || !b.path)
    reset.disabled = !live
    lens.disabled = !s.page.lens
    snap.disabled = !!live
    ink.disabled = scene()
    canvas.dataset.play = String(!!live)
    play.setAttribute('aria-pressed', String(playing))
    setText(play, tr(playing ? 'move.paused' : 'chart.play'))
    setText(el('move-note'), tr(live ? 'move.playing' : b.path ? 'move.canvas' : 'move.init'))
  }
  function frame() {
    const trial = live ?? preview
    if (!trial || signal.aborted) return
    const w = trial.game.world
    const id = b.actor?.id
    const person = id ? w.agent(id) : undefined
    const missing = id && !w.npcs.some((n) => n.id === id)
    const status = id ? w.npcStatus(id) : undefined
    const blocked = (path?.blocked.length ?? 0) > 0
    const text = missing
      ? tr('move.hidden')
      : live
        ? [
            (trial.frame / 60).toFixed(2) + ' s',
            status && tr(`logic.journey.${status}`),
            person && person.state !== 'patrol' && tr(`logic.state.${person.state}`),
          ]
            .filter(Boolean)
            .join(' · ')
        : path
          ? blocked
            ? tr('move.blocked') + ' · ' + path.blocked.map((n) => n + 1).join(', ')
            : tr('move.firstTrip') +
              ' · ' +
              Math.round(path.pixels) +
              ' px · ≈ ' +
              path.seconds.toFixed(2) +
              ' s'
          : ''
    stats.dataset.blocked = String(!!missing || (!live && blocked) || status === 'blocked')
    setText(stats, text)
    if (live) {
      const mark = live.log.at(-1)
      trace.hidden = !mark || live.frame - mark.at > 100
      if (mark && !trace.hidden)
        setText(
          trace,
          actorName(s, mark.id, { ...b.page, pieces: b.pieces }) +
            ' → ' +
            (mark.index + 1) +
            (mark.cue ? ' · ' + mark.cue : ''),
        )
    } else trace.hidden = true
    canvas.dataset.frame = String(live?.frame ?? 0)
    canvas.dataset.status = status ?? ''
    c.save()
    try {
      c.imageSmoothingEnabled = false
      if (live) drawMap(c, trial.game, trial.frame / 60, true, !scene())
      else c.drawImage(still, 0, 0)
      if (!scene() && (ink.checked || !live))
        guides(c, b, w, path?.legs ?? [], !!live, snap.checked, ink.checked)
    } finally {
      c.restore()
    }
  }
  function pause() {
    cancelAnimationFrame(handle)
    playing = false
    live?.held.clear()
    labels()
  }
  function release() {
    if (live) {
      pause()
      live.dispose()
      live = undefined
    }
    labels()
  }
  function edit() {
    release()
    // 只有演员名单、能否移动和朝向影响静态站姿。速度、警戒参数、路线名不重建世界。
    const key = b.pieces.map((p) => p.id + ':' + (p.motion?.dir ?? '')).join('|')
    if (cast !== key || !preview) {
      const fresh = new WalkTrial(s, b, false)
      preview?.dispose()
      preview = fresh
      cast = key
      const ctx = still.getContext('2d')!
      ctx.save()
      try {
        ctx.imageSmoothingEnabled = false
        drawMap(ctx, fresh.game, 0.6, true, true)
      } finally {
        ctx.restore()
      }
    }
    path = b.path ? inspectRoute(preview.game.world, b.path, b.actor, b.actor?.motion?.speed) : undefined
    frame()
    return path?.blocked ?? []
  }
  function advance(now: number) {
    if (!live || !playing || signal.aborted) return
    if (!last) last = now
    time += Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    const count = Math.floor(time * 60)
    if (count) {
      time -= count / 60
      try {
        live.step(count)
        frame()
      } catch (e) {
        pause()
        fail(e)
        return
      }
    }
    handle = requestAnimationFrame(advance)
  }
  function run(single: boolean) {
    if (play.disabled) return
    if (playing) {
      pause()
      if (!single) return
    }
    try {
      live ??= new WalkTrial(s, b, mode.value === 'solo')
      if (single) {
        live.step()
        frame()
      } else {
        time = last = 0
        playing = true
        canvas.focus({ preventScroll: true })
        frame()
        handle = requestAnimationFrame(advance)
      }
      labels()
    } catch (e) {
      pause()
      fail(e)
    }
  }
  play.onclick = () => run(false)
  step.onclick = () => run(true)
  reset.onclick = mode.onchange = () => {
    release()
    frame()
  }
  ink.onchange =
    snap.onchange =
    lens.onchange =
      () => {
        labels()
        frame()
      }
  window.addEventListener('blur', pause, { signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    { signal },
  )
  canvas.addEventListener('blur', () => live?.held.clear(), { signal })
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) run(false)
        return
      }
      const key = directions[e.key]
      if (live && key) {
        if (key !== 'back') e.preventDefault()
        if (playing) live.held.add(key)
      }
    },
    { signal },
  )
  window.addEventListener(
    'keyup',
    (e) => {
      const k = directions[e.key]
      if (k) live?.held.delete(k)
    },
    { signal },
  )
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(handle)
      preview?.dispose()
      live?.dispose()
      play.onclick = step.onclick = reset.onclick = null
      mode.onchange = ink.onchange = snap.onchange = lens.onchange = null
    },
    { once: true },
  )
  return { canvas, edit, live: () => !!live }
}
