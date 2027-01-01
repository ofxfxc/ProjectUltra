/** @file 只在临时玩家页内使用。全程采用内存进度，第三方插件仍必须由用户信任。 */
function storage(): Storage {
  const rows = new Map<string, string>()
  return {
    get length() {
      return rows.size
    },
    clear: () => rows.clear(),
    key: (i) => [...rows.keys()][i] ?? null,
    getItem: (k) => rows.get(String(k)) ?? null,
    setItem: (k, v) => {
      rows.set(String(k), String(v))
    },
    removeItem: (k) => {
      rows.delete(String(k))
    },
  }
}

/** @brief 勿让浏览器已有的存档、手柄或标签页切换改变已记录的输入。 */
export function isolate() {
  for (const key of ['localStorage', 'sessionStorage'])
    Object.defineProperty(window, key, { value: storage() })
  Object.defineProperty(navigator, 'getGamepads', { value: () => [] })
  document.addEventListener('visibilitychange', (e) => e.stopImmediatePropagation(), true)
  window.addEventListener('blur', (e) => e.stopImmediatePropagation())
  for (const key of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'pointermove', 'click'] as const)
    window.addEventListener(
      key,
      (e) => {
        if (e.isTrusted) {
          e.preventDefault()
          e.stopImmediatePropagation()
        }
      },
      true,
    )
}

/** @brief 控制播放器创建的音频设备。用户切到别处时，音乐也停下来。 */
export function speakers() {
  const devices = new Set<AudioContext>()
  if (typeof AudioContext === 'function') {
    const Original = AudioContext
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options)
        devices.add(this)
        if (stopped) void this.suspend().catch(() => {})
      }
      override resume() {
        return stopped ? Promise.resolve() : super.resume()
      }
    }
  }
  let stopped = false
  const toggle = () => {
    for (const device of devices) {
      if (device.state === 'closed') devices.delete(device)
      else void (stopped ? device.suspend() : device.resume()).catch(() => {})
    }
  }
  // 某些浏览器要求先点击画面，才允许子页面发声。只把焦点交回上层。
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isTrusted) return
      toggle()
      window.parent.postMessage('ultra.take.focus', '*')
    },
    true,
  )
  return (pause: boolean) => {
    stopped = pause
    toggle()
  }
}
