/** @file 仅在工作台中执行的分帧定位。移动滑块时静默模拟，不跳过任何碰撞或闭包。 */
import { WaveRun } from '../engine/index.ts'
import type { Player } from '../player/index.ts'

interface Target {
  source: WaveRun
  position: number
  tick: number
  next?: WaveRun
}

/** @brief 每次绘制分配一小段时间重演。用户切换波次、继续、单步或再次拖动时丢弃过期的目标。 */
export function scrubber(p: Player, replace: (next: WaveRun) => void, toast: (line: string) => void) {
  const view = document.getElementById('tape-seek')!
  const slider = document.getElementById('tape-frame') as HTMLInputElement
  const take = document.getElementById('tape-take') as HTMLButtonElement
  let pending: Target | undefined
  function cancel() {
    pending?.next?.dispose()
    pending = undefined
  }
  p.signal.addEventListener('abort', cancel, { once: true })
  slider.oninput = () => {
    const run = p.waveRun
    if (p.mode !== 'practice' || !run?.replaying) return
    p.pause(true)
    const position = slider.valueAsNumber
    const next =
      pending?.source === run && pending.next && pending.next.frames <= position
        ? pending.next
        : undefined
    if (!next) cancel()
    pending = { source: run, position, tick: p.frames, next }
    take.disabled = true
  }
  slider.onpointerdown = () => {
    if (p.waveRun?.replaying && p.mode === 'practice') p.pause(true)
  }
  slider.onpointerup = () => slider.blur()
  slider.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing) return
    if (e.code === 'KeyP' || e.code === 'KeyN') {
      e.preventDefault()
      e.stopPropagation()
      slider.blur()
      if (e.code === 'KeyN') p.stepFrame()
      else p.pause(!p.paused)
    }
  }
  take.onclick = () => {
    const run = p.waveRun
    if (pending || p.mode !== 'practice' || !run?.takeOver()) return
    p.pause(p.paused)
    if (p.paused) toast(p.i18n.t('tape.armed'))
  }
  function advance(target: Target) {
    const run = (target.next ??= WaveRun.replay(
      p.project,
      target.source.tape(),
      0,
      target.source.extensions,
    ))
    const deadline = performance.now() + 4
    while (run.frames < target.position && !run.done) {
      run.step()
      if (performance.now() >= deadline) return false
    }
    p.runWave(run, true)
    replace(run)
    return true
  }
  return (run: WaveRun | undefined) => {
    const active = p.mode === 'practice' && run && p.waveRun === run && run.replaying
    view.toggleAttribute('hidden', !active)
    if (!active || !run) {
      cancel()
      return
    }
    if (pending && (!p.paused || p.frames !== pending.tick || run !== pending.source)) cancel()
    if (pending) {
      if (!advance(pending)) return pending.position
      pending = undefined
      run = p.waveRun!
    }
    if (Number(slider.max) !== run.total) slider.max = String(run.total)
    if (slider.valueAsNumber !== run.frames) slider.valueAsNumber = run.frames
    take.toggleAttribute('disabled', !run.canTakeOver)
  }
}
