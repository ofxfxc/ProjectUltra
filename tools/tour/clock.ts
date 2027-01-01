/** @file 只装入独立的验收浏览器。让播放器按 60 Hz 推进，保留原网页的输入和绘制路径。 */
import type { Ink } from './words/probe.ts'
import type { TourMixer } from './mixer.ts'
import type { Visible, Expect, Button } from './plan.ts'

type Sample = { frame: number; state: Visible }
interface Batch extends Sample {
  changes: Sample[]
  images: (string | null)[]
  matched: boolean
  /** @brief 开启帧采样才返回，单位为微秒。 */
  timings?: number[]
  /** @brief 浏览器相邻两次 rAF 时间戳之差，与 timings 同一索引。 */
  gapUs?: number[]
  ink?: Ink[][]
}

declare global {
  interface Window {
    ultraTour: {
      pending(): boolean
      start(): Promise<Visible>
      step(n: number, until?: Expect): Promise<Batch>
      snapshot(scale?: number): string
      available(key: Button): boolean
      button(key: Button): void
    }
    tourMixer?: TourMixer
  }
}
/** @brief 由 Playwright 在页面脚本之前装入。所有函数依赖都在闭包中，不注入引擎对象。 */
export function installClock({
  movie,
  profile,
  pace,
  words,
}: {
  movie: boolean
  profile?: boolean
  pace?: boolean
  words?: boolean
}) {
  const queue = new Map<number, FrameRequestCallback>()
  let serial = 0,
    frame = 0
  const request = window.requestAnimationFrame.bind(window)
  const cancel = window.cancelAnimationFrame.bind(window)
  let prior: number | undefined
  // 只用浏览器节奏调度绘制。交给游戏的时间戳仍由固定的逻辑帧号决定。
  function tick(): Promise<number> {
    return new Promise((resolve, reject) => {
      const id = request((time) => {
        clearTimeout(stalled)
        const gap = prior === undefined ? 0 : Math.round(1000 * (time - prior))
        prior = time
        resolve(gap)
      })
      const stalled = setTimeout(() => {
        cancel(id)
        reject(new Error('等待浏览器刷新超时'))
      }, 8000)
    })
  }
  window.requestAnimationFrame = (fn) => {
    queue.set(++serial, fn)
    return serial
  }
  window.cancelAnimationFrame = (id) => {
    queue.delete(id)
  }
  let canvas: HTMLCanvasElement
  let main: HTMLElement
  let last: Visible
  let previous = ''
  function render() {
    const callbacks = Array.from(queue.keys())
    if (!callbacks.length) throw new Error('没有等待绘制的画面。请确认打开的是一幕剧场的玩家单页。')
    for (const id of callbacks) {
      const cb = queue.get(id)
      queue.delete(id)
      // 为逻辑累加器留小于一微秒的余量，避免浮点舍入把本步推迟一帧。
      if (cb) cb(500 + frame * (1000 / 60 + 0.000001))
    }
  }
  function read(): Visible {
    const d = canvas.dataset,
      host = main.dataset
    const pause = main.querySelector('[data-key=pause]')?.getAttribute('aria-pressed')
    return {
      stage: d.stage ?? '',
      state: d.state ?? '',
      room: d.room ?? '',
      line: d.line ?? '',
      shop: d.shop ?? '',
      nearby: d.nearby ?? '',
      camera: d.camera ?? '',
      moving: d.moving !== undefined ? 'true' : 'false',
      activity: d.activity ?? '',
      page: host.page ?? '',
      focus: host.focus ?? '',
      paused: pause ?? 'false',
      language: document.documentElement.lang,
    }
  }
  // 仅在显式选择的大图标记处复用一张离屏画布。不要改变游戏分辨率或 CSS。
  let sheet: HTMLCanvasElement | undefined
  const png = (scale = 1) => {
    let source = canvas
    if (scale !== 1) {
      if (
        !Number.isInteger(scale) ||
        scale < 2 ||
        scale > 4 ||
        canvas.width !== 768 ||
        canvas.height !== 432
      )
        throw new Error('不支持的画面尺寸或倍数')
      sheet ??= document.createElement('canvas')
      if (sheet.width !== canvas.width * scale) {
        sheet.width = canvas.width * scale
        sheet.height = canvas.height * scale
      }
      const ctx = sheet.getContext('2d')
      if (!ctx) throw new Error('无法创建大图画布')
      ctx.globalCompositeOperation = 'copy'
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(canvas, 0, 0, sheet.width, sheet.height)
      source = sheet
    }
    const data = source.toDataURL('image/png')
    if (!data.startsWith('data:image/png;base64,')) throw new Error('画布不可读取')
    return data.slice(22)
  }
  const control = (key: Button) => {
    const b = main.querySelector(key === 'menu' ? '#home' : '[data-store="' + key + '"]')
    if (
      !(b instanceof HTMLButtonElement) ||
      b.disabled ||
      !b.getClientRects().length ||
      getComputedStyle(b).visibility !== 'visible'
    )
      return
    return b
  }
  window.ultraTour = {
    available: (key) => !!control(key),
    pending: () => queue.size > 0,
    async start() {
      await document.fonts.ready
      const c = document.querySelector('main canvas'),
        m = document.querySelector('main')
      if (!(c instanceof HTMLCanvasElement) || !(m instanceof HTMLElement))
        throw new Error('玩家页面没有主画布')
      canvas = c
      main = m
      render()
      last = read()
      if (!last.stage || !last.room) throw new Error('找不到玩家页面的场景标记')
      return last
    },
    button(key) {
      const b = control(key)
      if (!b) throw new Error('当前不能操作 ' + key)
      b.click()
      b.blur()
    },
    snapshot: png,
    async step(n, until) {
      const images: (string | null)[] = [],
        changes: Sample[] = []
      const ink = words ? ([] as Ink[][]) : undefined
      const timings = profile ? ([] as number[]) : undefined
      const gapUs = pace ? ([] as number[]) : undefined
      const target = Object.entries(until ?? {})
      let matched = false
      for (let i = 0; i < n; i++) {
        if (gapUs) gapUs.push(await tick())
        frame++
        if (window.tourMixer) await window.tourMixer.advance(frame)
        // 只计同步帧回调，不计读状态、导出画面、编码或跨进程传输。
        if (timings) {
          const start = performance.now()
          render()
          timings.push(Math.round((performance.now() - start) * 1000))
        } else if (ink) ink.push(window.ultraInk!(canvas, render))
        else render()
        const next = read()
        if (Object.keys(last).some((k) => last[k as keyof Visible] !== next[k as keyof Visible])) {
          last = next
          changes.push({ frame, state: last })
        }
        if (movie) {
          const raw = png()
          images.push(raw === previous ? null : raw)
          previous = raw
        }
        if (until && target.every(([k, v]) => next[k as keyof Visible] === v)) {
          matched = true
          break
        }
      }
      return {
        frame,
        state: last,
        changes,
        images,
        matched,
        ...(timings && { timings }),
        ...(gapUs && { gapUs }),
        ...(ink && { ink }),
      }
    },
  }
}
