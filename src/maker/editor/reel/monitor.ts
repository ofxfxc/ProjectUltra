/** @file 使用正式发行页的绘图路径。脱离游戏实例，禁止预览影响剧情。 */
import { I18n, type Cutscene } from '../../../engine/index.ts'
import { createStoryboard, sfx, unlock, pauseAudio } from '../../../player/index.ts'
import type { ArtSource } from '../../../author/index.ts'
import type { Locale } from '../../project/schema.ts'
import { resolveReel } from '../../project/reel.ts'
import type { Desk } from './desk.ts'

/** @brief 从当前刻度试听，重新定位时不补发跳过的声音。 */
export class Monitor {
  private canvas: HTMLCanvasElement
  private sources: readonly ArtSource[]
  private scene?: Cutscene<CanvasRenderingContext2D>
  private raf = 0
  private at = 0
  private last = 0
  private changed: () => void
  private duration = 0
  private create: () => Cutscene<CanvasRenderingContext2D> | undefined = () => undefined
  private readonly paused: () => void
  constructor(
    c: HTMLCanvasElement,
    sources: readonly ArtSource[],
    changed: () => void,
    paused: () => void,
  ) {
    this.paused = paused
    this.canvas = c
    this.sources = sources
    this.changed = changed
  }
  get running() {
    return !!this.raf
  }
  get time() {
    return this.at
  }
  load(d: Desk, locale: Locale, at = this.at) {
    this.stop()
    const data = d.result()
    const board =
      data && resolveReel(data, (t) => (t[locale].startsWith('@') ? '@' + t[locale] : t[locale] || '…'))
    const i18n = new I18n(locale)
    this.create = () =>
      board
        ? createStoryboard('preview', board, {
            i18n,
            lookup: (id) => this.sources.find((s) => s.id === id)?.asset,
            play: sfx,
          })
        : undefined
    this.scene = this.create()
    this.duration = d.duration
    this.seek(at)
  }
  private draw() {
    const c = this.canvas.getContext('2d')!
    c.imageSmoothingEnabled = false
    c.clearRect(0, 0, 768, 432)
    this.scene?.draw(c)
    if (!this.raf) this.paused()
    this.changed()
  }
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    pauseAudio(true)
  }
  seek(ms: number) {
    this.stop()
    this.at = Math.max(0, Math.min(Math.round(ms), this.duration))
    this.scene?.seek(Math.max(0, Math.min(this.at, this.duration - 0.01)) / 1000)
    this.draw()
  }
  play() {
    if (!this.scene) return
    if (this.raf) {
      this.stop()
      this.draw()
      return
    }
    unlock()
    pauseAudio(false)
    if (this.at >= this.duration) this.at = 0
    const scene = this.create()!
    this.scene = scene
    if (this.at) scene.seek(this.at / 1000)
    else scene.update(0)
    this.last = performance.now()
    const run = (now: number) => {
      if (document.hidden) {
        this.seek(this.at)
        return
      }
      scene.update(Math.max(0, now - this.last) / 1000)
      this.last = now
      this.at = Math.min(this.duration, Math.round(scene.elapsed * 1000))
      if (scene.done) {
        this.seek(this.duration)
        return
      }
      this.raf = requestAnimationFrame(run)
      this.draw()
    }
    this.raf = requestAnimationFrame(run)
    this.draw()
  }
}
