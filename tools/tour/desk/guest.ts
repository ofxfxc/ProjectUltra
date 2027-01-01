/** @file 在玩家脚本执行前安装。只通过一次性交付的 MessagePort 收发命令。 */
import { installClock } from '../clock.ts'
import { physicalCode } from '../controls.ts'
import { buttons, type Key } from '../plan.ts'
import { connect, type Request, type Reply } from './protocol.ts'
import { isolate, speakers } from './isolated.ts'

const quiet = speakers()
isolate()
installClock({ movie: false })
let keys: Key[] = []
let failure = ''
window.addEventListener('error', (e) => {
  failure = e.message || 'script'
})
window.addEventListener('unhandledrejection', (e) => {
  failure = String(e.reason)
})
function key(k: Key, down: boolean) {
  window.dispatchEvent(
    new KeyboardEvent(down ? 'keydown' : 'keyup', {
      code: physicalCode(k),
      key: k,
      bubbles: true,
      cancelable: true,
    }),
  )
}
async function start(locale: string): Promise<Reply> {
  const api = window.ultraTour
  for (let i = 0; !api.pending() && i < 400; i++) {
    if (failure || document.documentElement.dataset.boot === 'failed') throw Error(failure || 'boot')
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
  const selector = document.querySelector<HTMLSelectElement>('main select')
  if (selector && locale && selector.value !== locale) {
    selector.value = locale
    if (!selector.value) throw Error('locale')
    selector.dispatchEvent(new Event('change'))
  }
  const state = await api.start()
  if (locale && state.language !== locale) throw Error('locale')
  return {
    op: 'start',
    allowed: buttons.filter(api.available),
    title: document.title,
    result: { frame: 0, state },
  }
}

async function act(msg: Request): Promise<Reply> {
  if (failure) throw Error(failure)
  const api = window.ultraTour
  const op = msg.op
  if (op === 'start') return start(msg.locale)
  if (op === 'picture') return { op, png: api.snapshot() }
  if (op === 'audio') {
    quiet(msg.pause)
    return { op }
  }
  const {
    segment: { keys: next = [], button, carry = [], frames },
    until,
  } = msg
  if (!Number.isInteger(frames) || frames < 1 || frames > 120) throw Error('frames')
  for (const k of keys.slice().reverse()) if (!carry.includes(k)) key(k, false)
  if (button) api.button(button)
  for (const k of next) if (!carry.includes(k)) key(k, true)
  keys = next
  const { state, frame, matched, changes } = await api.step(frames, until)
  if (document.querySelector('dialog[open]')) throw Error('dialog')
  return { op, allowed: buttons.filter(api.available), result: { state, frame }, matched, changes }
}

function accept(event: MessageEvent) {
  const port = event.ports[0]
  if (event.source !== window.parent || event.data !== connect || !port) return
  window.removeEventListener('message', accept)
  port.onmessage = async (e: MessageEvent<Request>) => {
    try {
      port.postMessage(await act(e.data))
    } catch (err) {
      port.postMessage({
        op: 'error',
        reason: String(err instanceof Error ? err.message : err).slice(0, 360),
      } satisfies Reply)
    }
  }
}
window.addEventListener('message', accept)
