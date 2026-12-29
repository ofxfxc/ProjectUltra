/** @file 离线图集浏览器。使用引擎自己的 JSON 读取器和帧坐标绘制。 */
import { importAseprite } from '../../src/author/aseprite.ts'
import { label as translated, spriteLabel } from './names.ts'
import { drawSprite } from '../../src/player/sheet.ts'
import type { Point, SpriteClips } from '../../src/engine/index.ts'

/** @brief 目录中的一份图集。 */
export interface SpriteFile {
  name: string
  src: string
  path: string
  anchor: Point
  tags: string[]
}

const select = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!

/** @brief 单一画布只重绘当前帧。切图时忽略已经过期的解码结果。 */
export function viewer(sheets: Record<string, unknown>, label: (running: boolean) => string) {
  const canvas = select<HTMLCanvasElement>('canvas')
  const c = canvas.getContext('2d')!
  const tag = select<HTMLSelectElement>('#tag')
  const bar = select<HTMLInputElement>('#at')
  const play = select<HTMLButtonElement>('#play')
  const info = select('#stats'),
    counter = select('#frame')
  let sprite: SpriteFile, clips: SpriteClips
  let image: HTMLImageElement | undefined
  let slot = 0,
    timer = 0,
    revision = 0
  let visible = true,
    running = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const clip = () => clips[tag.value]
  function schedule() {
    clearTimeout(timer)
    const frames = clip().frames
    if (!running || !visible || frames.length < 2) return
    timer = window.setTimeout(() => show((slot + 1) % frames.length), frames[slot].duration * 1000)
  }
  function show(index: number) {
    if (!image) return
    const frames = clip().frames
    const { value: f, duration } = frames[index]
    slot = index
    bar.value = String(slot)
    bar.max = String(frames.length - 1)
    play.disabled = bar.disabled = frames.length === 1
    counter.textContent = slot + 1 + ' / ' + frames.length
    const { x, y } = sprite.anchor
    const scale = Math.max(1, Math.floor(Math.min(canvas.width / f.w, canvas.height / f.h)))
    c.clearRect(0, 0, canvas.width, canvas.height)
    drawSprite(
      c,
      image,
      f,
      canvas.width / 2 + (x - 0.5) * scale * f.w,
      canvas.height / 2 + (y - 0.5) * scale * f.h,
      { scale, anchor: sprite.anchor },
    )
    info.textContent =
      sprite.name +
      ' / ' +
      tag.value +
      ' · ' +
      f.w +
      ' × ' +
      f.h +
      ' px  ·  ' +
      Math.round(duration * 1000) +
      ' ms  ·  ' +
      scale +
      '×'
    play.textContent = label(running && frames.length > 1)
    schedule()
  }
  play.onclick = () => {
    running = !running
    show(slot)
  }
  bar.oninput = () => {
    running = false
    show(bar.valueAsNumber)
  }
  tag.onchange = () => show(0)
  function titles() {
    if (!sprite || !image) return
    select('#actor').textContent = spriteLabel(sprite.name)
    for (const option of tag.options) option.text = option.value.split('-').map(translated).join(' · ')
  }
  return {
    async open(file: SpriteFile) {
      clearTimeout(timer)
      const request = ++revision
      image = undefined
      c.clearRect(0, 0, canvas.width, canvas.height)
      tag.disabled = play.disabled = bar.disabled = true
      select('#actor').textContent = spriteLabel(file.name)
      select<HTMLAnchorElement>('#png').href = file.src
      select<HTMLAnchorElement>('#json').href = file.path
      const next = new Image()
      next.src = file.src
      try {
        await next.decode()
      } catch {
        if (request === revision) info.textContent = '✕ ' + file.src
        return
      }
      if (request !== revision) return
      image = next
      sprite = file
      clips = importAseprite(sheets[file.name])
      const prior = tag.value
      tag.replaceChildren(...file.tags.map((value) => new Option(value, value)))
      if (file.tags.includes(prior)) tag.value = prior
      else if (file.tags.includes('walk-right')) tag.value = 'walk-right'
      tag.disabled = false
      titles()
      show(0)
    },
    active(on: boolean) {
      titles()
      visible = on
      if (image) show(slot)
    },
  }
}
