/** @file 可暂停、逐帧和往返的展示时钟。关闭面板立即停止调度并释放画布引用。 */
import { spritePixels, type SpriteAsset } from '../../../author/index.ts'
import { button, el, hint, input, setText } from '../dom.ts'
import { translator, type Label } from '../labels.ts'
import { stage, sheet, pick, type Model, type Cells } from './paper.ts'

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
function canvas(asset: SpriteAsset) {
  const frame = document.createElement('canvas')
  frame.width = asset.width
  frame.height = asset.height
  const context = frame.getContext('2d')!
  const buffer = context.createImageData(asset.width, asset.height)
  buffer.data.set(spritePixels(asset).data)
  context.putImageData(buffer, 0, 0)
  return frame
}

/** @brief 预览一轮动作。即使动作只播放一次，也可以在这里循环检查每个细节。 */
export class Monitor {
  private c = el<HTMLCanvasElement>('art-canvas').getContext('2d')!
  private slider = input('art-frame')
  private model?: Model
  private timeline?: ReturnType<typeof track>
  private frame = 0
  private time = 0
  private ticket = 0
  private last = 0
  private delta = 0
  private paused = false
  private zoom = true
  private grid?: Cells
  private whole = false
  private paper?: HTMLCanvasElement
  private tr: ReturnType<typeof translator>
  constructor(tr: ReturnType<typeof translator>) {
    this.tr = tr
    button('art-prev').onclick = () => this.seek(this.frame - 1)
    button('art-next').onclick = () => this.seek(this.frame + 1)
    this.slider.oninput = () => this.seek(this.slider.valueAsNumber - 1)
    button('art-play').onclick = () => this.toggle(!this.paused)
    button('art-actual').onclick = () => {
      this.zoom = !this.zoom
      this.draw()
    }
    button('art-sheet').onclick = () => this.viewSheet(!this.whole)
  }
  viewSheet(on: boolean) {
    this.whole = on && !!this.model?.source
    this.draw()
  }
  cells(grid?: Cells) {
    this.grid = grid
    if (this.whole) this.draw()
  }

  show(model: Model, tr: ReturnType<typeof translator>) {
    this.tr = tr
    const before = this.model
    const { target, source, action } = model
    this.model = model
    if (!before) {
      this.zoom = true
      this.paused = matchMedia('(prefers-reduced-motion: reduce)').matches
    }
    const clip = (this.timeline = track(model))
    if (before?.source?.asset !== source?.asset) this.paper = undefined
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
    setText(el('art-current'), clip.name ? action + ' → ' + clip.name : action)
    el('art-current').title = el('art-current').textContent!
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
  private seek(i: number) {
    if (!this.timeline) return
    const ends = this.timeline.ends
    this.frame = (i + ends.length) % ends.length
    this.time = ((ends[this.frame - 1] ?? 0) + ends[this.frame]) / 2
    this.toggle(true)
  }
  private update = (now: number) => {
    if (!this.model || this.paused || !this.timeline) return
    const { ends, duration } = this.timeline
    const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000))
    this.last = now
    this.time = (this.time + (dt * (this.model.source?.binding.rate ?? 100)) / 100) % duration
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
    actual.disabled = this.whole || this.model.target.place === 'enemy'
    setText(actual, title(this.zoom ? 'art.actual' : 'art.zoom'))
    this.paint()
  }
  private paint() {
    const model = this.model
    if (!model) return
    if (this.whole && model.source)
      sheet(this.c, (this.paper ??= canvas(model.source.asset)), model, this.time, this.grid)
    else stage(this.c, model, this.time, this.zoom)
    this.slider.value = String(this.frame + 1)
    setText(el('art-count'), this.slider.value + ' / ' + this.slider.max)
  }
  stop() {
    cancelAnimationFrame(this.ticket)
    this.model = undefined
    this.timeline = undefined
    this.paper = undefined
    this.whole = false
  }
}
