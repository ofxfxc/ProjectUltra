import { Input, Lifetime } from '../../src/engine/index.ts'

export function pad(ids = [], x = 0, y = 0, mapping = 'standard') {
  return {
    mapping,
    connected: true,
    axes: [x, y],
    buttons: Array.from({ length: 20 }, (_, n) => ({ pressed: ids.includes(n) })),
  }
}
export function host(t) {
  const view = new EventTarget()
  const doc = Object.assign(new EventTarget(), { hasFocus: () => true, hidden: false })
  let players = []
  const controller = { getGamepads: () => players }
  class Element {
    matches() {
      return false
    }
  }
  for (const [k, v] of Object.entries({
    window: view,
    document: doc,
    HTMLElement: Element,
    navigator: controller,
  })) {
    const prev = Object.getOwnPropertyDescriptor(globalThis, k)
    Object.defineProperty(globalThis, k, { configurable: true, value: v })
    t.after(() =>
      prev ? Object.defineProperty(globalThis, k, prev) : Reflect.deleteProperty(globalThis, k),
    )
  }
  const input = new Input(() => {})
  const scope = new Lifetime('scene')
  t.after(() => {
    scope.dispose()
    input.dispose()
  })
  function send(type, code, props = {}) {
    const { target, ...rest } = props
    const e = Object.assign(new Event(type, { cancelable: true }), { code, ...rest })
    if (target) Object.defineProperty(e, 'target', { value: target })
    view.dispatchEvent(e)
    return e.defaultPrevented
  }
  return {
    input,
    scope,
    doc,
    controller,
    down: (code, p) => send('keydown', code, p),
    up: (code) => send('keyup', code),
    poll: (...p) => {
      players = p
      input.poll(1 / 60)
      return input.pressed
    },
  }
}
