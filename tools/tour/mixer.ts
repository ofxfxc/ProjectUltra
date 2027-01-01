/** @file 可选的验收录音设备。使用 Chromium 原生离线图，播放器仍通过 Web Audio 合成。 */
export interface TourMixer {
  advance(frame: number): Promise<void>
  finish(): Promise<void>
  sample(start: number, count: number): string
}

/** @brief 在独立验收窗口安装一台 48 kHz 立体声设备，随画面按帧推进。 */
export function installMixer(frames: number) {
  const rate = 48000,
    block = rate / 60
  const device = new OfflineAudioContext(2, (frames + 2) * block, rate)
  let output: AudioBuffer | undefined
  let result: Promise<AudioBuffer> | undefined
  let spent = false,
    opened = false
  // 游戏持有的设备应看到连续的播放状态。每帧的内部挂起仅供离线渲染调度。
  Object.defineProperties(device, {
    state: { get: () => (spent ? 'closed' : 'running') },
    onstatechange: { value: null, writable: true },
    close: {
      value: async () => {
        spent = true
      },
    },
  })
  Object.defineProperty(window, 'AudioContext', {
    value: function () {
      if (opened) throw new Error('一次录像只支持一个共享音频设备')
      opened = true
      return device
    },
  })

  // 驱动游戏的短期声音调度器，不让机器的编码速度影响节拍。
  let now = 0,
    nextId = 0
  const timers = new Map<number, { at: number; gap: number; fire: () => void }>()
  const original = window.setInterval.bind(window)
  const clear = window.clearInterval.bind(window)
  window.setInterval = (handler: TimerHandler, ms?: number, ...args: unknown[]) => {
    if (typeof handler !== 'function') return original(handler, ms, ...args)
    const gap = Math.max(Number(ms) || 0, 1)
    const id = --nextId
    timers.set(id, { at: now + gap, gap, fire: () => handler.apply(window, args) })
    return id
  }
  window.clearInterval = (id) => {
    if (id !== undefined && !timers.delete(id)) clear(id)
  }
  const mixer: TourMixer = {
    async advance(frame) {
      if (frame > frames) throw new RangeError('超出录像预算')
      const wait = device.suspend(frame / 60)
      if (!result) result = device.startRendering()
      else await device.resume()
      await wait
      now = (frame * 1000) / 60
      for (const [id, task] of [...timers])
        while (timers.has(id) && task.at <= now) {
          task.at += task.gap
          task.fire()
        }
    },
    async finish() {
      if (!result) throw new Error('没有录制画面')
      await device.resume()
      output = await result
    },
    sample(start, count) {
      if (!output) throw new Error('尚未渲染音频')
      const left = output.getChannelData(0),
        right = output.getChannelData(1)
      const pcm = new DataView(new ArrayBuffer(count * block * 4))
      const clamp = (f: number) => Math.round(Math.min(1, Math.max(-1, f)) * 32767)
      for (let i = 0; i < count * block; i++) {
        const j = start * block + i
        pcm.setInt16(4 * i, clamp(left[j]), true)
        pcm.setInt16(4 * i + 2, clamp(right[j]), true)
      }
      let bytes = ''
      const data = new Uint8Array(pcm.buffer)
      for (let i = 0; i < data.length; i += 16384)
        bytes += String.fromCharCode(...data.subarray(i, i + 16384))
      return btoa(bytes)
    },
  }
  window.tourMixer = mixer
}
