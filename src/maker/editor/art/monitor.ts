/** @file 可暂停、逐帧和往返的展示时钟。关闭面板立即停止调度并释放画布引用。 */
import { walking } from '../../../engine/index.ts'
import { spriteSurface } from '../../../player/sprite-art.ts'
import { button, el, hint, input, setText } from '../dom.ts'
import { translator, type Label } from '../labels.ts'
import { stage, sheet, pick, viewpoint, type Model } from './paper.ts'
import { cellAt, validCells, type Cells } from './cells.ts'

const walkSpeed = walking(new Set(['right'])).vx
const runSpeed = walking(new Set(['right', 'back'])).vx

/** @brief 包括倒放段的一个周期，长度按逐帧时长计算。 */
export function track(model: Model) {
  const choice = pick(model)
  if (!choice || !model.source)
    return { name: '', ends: Array.from({ length: 32 }, (_, i) => (i + 1) / 16), duration: 2 }
  const { frames, pingPong } = model.source.asset.clips[choice.name]
  const order = frames.map((f) => f.duration)
  if (pingPong) order.push(...order.slice(1, -1).reverse())
  let duration = 0
  const ends = order.map((t) => (duration += t))
  return { name: choice.name, ends, duration }
}

/** @brief 预览一轮动作。即使动作只播放一次，也可以在这里循环检查每个细节。 */
export class Monitor {
  private c = el<HTMLCanvasElement>('art-canvas').getContext('2d')!
  private slider = input('art-frame')
  private marker = el('art-flag')
  private model?: Model
  private timeline?: ReturnType<typeof track>
  private frame = 0
  private time = 0
  private ticket = 0
  private last = 0
  private delta = 0
  private paused = false
  private zoom = true
  private view?: ReturnType<typeof viewpoint>
  private grid?: Cells
  private whole = false
  private hover?: number
  onPick?: (n: number) => void
  private tr: ReturnType<typeof translator>
  constructor(tr: ReturnType<typeof translator>) {
    this.tr = tr
    button('art-prev').onclick = () => this.seek(this.frame - 1)
    button('art-next').onclick = () => this.seek(this.frame + 1)
    // Home 在首帧或 End 在末帧时，浏览器不一定发 input。焦点到达就先停住。
    this.slider.onfocus = () => this.pauseIfPlaying()
    this.slider.onkeydown = (e) => {
      if (
        [
          'Home',
          'End',
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'PageUp',
          'PageDown',
        ].includes(e.key)
      )
        this.pauseIfPlaying()
    }
    this.slider.oninput = () => this.seek(this.slider.valueAsNumber - 1)
    button('art-play').onclick = () => (this.paused ? this.toggle(false) : this.pause())
    button('art-actual').onclick = () => {
      this.zoom = !this.zoom
      this.draw()
    }
    button('art-sheet').onclick = () => this.viewSheet(!this.whole)
    const { canvas } = this.c
    const locate = (e: MouseEvent) => {
      const art = this.model?.source?.asset
      if (!art || !this.grid || !this.whole) return
      const rect = canvas.getBoundingClientRect()
      return cellAt(
        art,
        this.grid,
        ((e.clientX - rect.left) * canvas.width) / rect.width,
        ((e.clientY - rect.top) * canvas.height) / rect.height,
      )
    }
    const highlight = (n?: number) => {
      if (this.hover === n) return
      this.hover = n
      this.paint()
    }
    canvas.onpointermove = (e) => highlight(locate(e))
    canvas.onpointerleave = () => highlight()
    canvas.onclick = (e) => {
      const n = locate(e)
      if (n) {
        highlight(n)
        this.onPick?.(n)
      }
    }
    button('art-pick-cells').onclick = () => {
      this.viewSheet(true)
      canvas.scrollIntoView({ block: 'nearest' })
    }
  }
  viewSheet(on: boolean) {
    this.hover = undefined
    this.whole = on && !!this.model?.source
    this.draw()
  }
  cells(grid?: Cells) {
    this.hover = undefined
    this.grid = grid
    if (this.whole) this.draw()
  }

  show(model: Model, tr: ReturnType<typeof translator>) {
    this.tr = tr
    const before = this.model
    const { target, source, action } = model
    this.model = model
    if (!before) {
      this.paused = matchMedia('(prefers-reduced-motion: reduce)').matches
    }
    if (!before || before.target.keys[0] !== target.keys[0]) this.zoom = true
    this.view = viewpoint(model)
    const clip = (this.timeline = track(model))
    if (
      !before ||
      before.action !== action ||
      before.target.keys[0] !== target.keys[0] ||
      before.source?.asset !== source?.asset ||
      before.source?.binding.aliases?.[action] !== source?.binding.aliases?.[action]
    ) {
      this.frame = 0
      this.time = 0
      this.whole = false
    }
    this.slider.max = String(clip.ends.length)
    this.slider.disabled = clip.ends.length <= 1
    button('art-next').disabled = button('art-prev').disabled = this.slider.disabled
    button('art-sheet').hidden = !source
    const event = action.startsWith('event/')
    const name = event
      ? (el<HTMLSelectElement>('art-action').selectedOptions[0]?.label ?? action)
      : action
    const tag = event && !source?.binding.aliases?.[action] ? tr('art.off') : clip.name
    setText(el('art-current'), tag ? name + ' → ' + tag : name)
    el('art-current').title = action + ' → ' + tag
    setText(
      el('art-size'),
      source ? source.asset.width + ' × ' + source.asset.height : tr('art.default'),
    )
    this.toggle(this.paused)
  }
  private toggle(pause: boolean) {
    this.paused = pause
    const play = button('art-play')
    setText(play, pause ? '▶' : 'Ⅱ')
    hint(play, this.tr(pause ? 'art.play' : 'pause'))
    play.disabled = !!this.slider.disabled
    cancelAnimationFrame(this.ticket)
    this.last = performance.now()
    this.delta = 0
    this.draw()
    if (!pause && !play.disabled) this.ticket = requestAnimationFrame(this.update)
  }
  /** @brief 反向段对应同一张原画。重复使用同一格的不同关键帧仍分开编辑。 */
  get keyIndex() {
    const timeline = this.timeline
    const clip = timeline && this.model?.source?.asset.clips[timeline.name]
    if (!timeline || !clip) return 0
    return this.frame < clip.frames.length ? this.frame : timeline.ends.length - this.frame
  }
  onSeek?: (index: number) => void
  /** @brief 打开逐帧面板和首次聚焦可能来自同一次操作。已选好帧后迟到的暂停请求不得重填表单。 */
  pauseIfPlaying() {
    if (!this.paused) this.pause()
  }
  pause() {
    this.seek(this.frame)
  }
  seek(i: number) {
    if (!this.timeline) return
    const ends = this.timeline.ends
    this.frame = (i + ends.length) % ends.length
    this.time = ((ends[this.frame - 1] ?? 0) + ends[this.frame]) / 2
    this.toggle(true)
    this.onSeek?.(this.keyIndex)
  }
  private update = (now: number) => {
    if (!this.model || this.paused || !this.timeline) return
    const { ends, duration } = this.timeline
    const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000))
    this.last = now
    const binding = this.model.source?.binding
    let rate = (binding?.rate ?? 100) / 100
    if (binding?.walkCycle) {
      const action = this.model.action.split('.')[0]
      if (action === 'walk' || action === 'run') {
        const run = action === 'run'
        const span = run && binding.runCycle ? binding.runCycle : binding.walkCycle
        rate = (duration * (run ? runSpeed : walkSpeed)) / span
      }
    }
    this.time = (this.time + dt * rate) % duration
    const i = ends.findIndex((end) => end > this.time)
    if (i !== this.frame || (!this.model.source && (this.delta += dt) > 1 / 30)) {
      this.frame = Math.max(0, i)
      this.delta = 0
      this.paint()
    }
    this.ticket = requestAnimationFrame(this.update)
  }
  private draw() {
    if (!this.model) return
    const sheet = button('art-sheet'),
      actual = button('art-actual')
    const title = (key: Label) => this.tr(key)
    setText(sheet, title(this.whole ? 'art.stage' : 'art.sheet'))
    sheet.setAttribute('aria-pressed', String(this.whole))
    actual.disabled = this.whole
    this.c.canvas.toggleAttribute(
      'data-pick',
      !!(this.whole && this.grid && this.model.source && validCells(this.model.source.asset, this.grid)),
    )
    setText(actual, title(this.zoom ? 'art.actual' : 'art.zoom'))
    this.paint()
  }
  private paint() {
    const model = this.model
    if (!model) return
    if (this.whole && model.source)
      sheet(this.c, spriteSurface(model.source.asset), model, this.time, this.grid, this.hover)
    else stage(this.c, model, this.time, this.zoom ? this.view : undefined)
    const cue =
      this.timeline && model.source?.asset.clips[this.timeline.name]?.frames[this.keyIndex]?.cue
    this.marker.hidden = !cue || this.whole
    if (cue) setText(this.marker, '◆ ' + cue)
    this.slider.value = String(this.frame + 1)
    setText(el('art-count'), this.slider.value + ' / ' + this.slider.max)
  }
  stop() {
    cancelAnimationFrame(this.ticket)
    this.model = undefined
    this.timeline = undefined
    this.whole = false
  }
}
