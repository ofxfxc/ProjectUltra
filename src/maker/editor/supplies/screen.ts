/** @file 编辑窗口的临时游戏控制。切换界面保留购买与装备，只在编辑、改语言或重置时换队伍。 */
import { topActivity } from '../../../engine/index.ts'
import { button, el, input, options, select } from '../dom.ts'
import { part } from '../inputs.ts'
import type { ProductId } from '../../project/supplies/model.ts'
import type { Form } from './fields.ts'
import { SupplyTrial, type Desk } from './trial.ts'

/** @brief 生命周期绑定到当前窗口。指针先按画布尺寸还原，键盘仅在画布聚焦时生效。 */
export function supplyScreen(ui: Form, signal: AbortSignal) {
  const { book: b, tr } = ui,
    canvas = el<HTMLCanvasElement>('goods-canvas'),
    ctx = canvas.getContext('2d')!
  const view = select('goods-view'),
    grant = select('goods-grant'),
    units = input('goods-units')
  const info = el('goods-stats')
  let trial: SupplyTrial | undefined
  const track = (title: string, value: string) => {
    const hint = part('div')
    hint.append(part('small', '', title), part('b', '', value))
    return hint
  }
  function paint() {
    info.replaceChildren()
    if (!trial) {
      ctx.clearRect(0, 0, 768, 432)
      return
    }
    const { game: g } = trial
    const p = g.stock.pocket,
      s = g.stock.storage
    const pending = g.bag.reduce((n, _, i) => n + g.stock.pending(i), 0)
    view.value = topActivity(g.events)?.id.startsWith('storage/')
      ? 'storage'
      : g.shop
        ? trial.desk
        : trial.menu.active === 'gear' || trial.menu.active === 'slot'
          ? 'gear'
          : 'bag'
    trial.draw(ctx)
    info.append(
      track(tr('goods.bag'), p.used + ' / ' + (p.capacity ?? '∞')),
      track(tr('goods.storage'), s.used + ' / ' + s.capacity),
      track(tr('goods.due'), String(pending)),
      track(tr('goods.pay'), String(trial.count)),
    )
  }
  function start(choose = false) {
    const book = b.data
    const desk =
      choose && b.entry && 'stock' in b.entry
        ? b.entry.id
        : choose
          ? b.sheet === 'gear'
            ? 'gear'
            : 'bag'
          : view.value
    const product = choose ? b.entry?.id : grant.value
    trial?.dispose()
    trial = undefined
    const goods = [...book.items, ...book.gear]
    const screens = ['bag', 'gear', 'storage', ...book.shops.map((r) => r.id)]
    options(view, screens, (v, i) =>
      i < 3
        ? tr(i === 0 ? 'goods.bag' : i === 1 ? 'goods.gear' : 'goods.storage')
        : book.shops[i - 3].name[ui.locale].trim() || v,
    )
    options(
      grant,
      goods.map((r) => r.id),
      (v, i) => goods[i].name[ui.locale].trim() || v,
    )
    if (product && goods.some((r) => r.id === product)) grant.value = product
    el('goods-parcel').hidden = !goods.length
    canvas.hidden = !!b.problem
    for (const btn of el('goods-controls').querySelectorAll('button')) btn.disabled = canvas.hidden
    button('goods-give').disabled = button('goods-reset').disabled = view.disabled = canvas.hidden
    if (canvas.hidden) {
      paint()
      return
    }
    trial = new SupplyTrial(ui.source, book, ui.locale)
    if (screens.includes(desk) && desk !== 'bag') trial.open(desk as Desk)
    paint()
  }
  const send = (action: string) => {
    trial?.send(action)
    paint()
  }
  view.onchange = () => {
    trial?.open(view.value as Desk)
    paint()
  }
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    trial?.send('ok', {
      x: ((e.clientX - r.left) * 768) / r.width,
      y: ((e.clientY - r.top) * 432) / r.height,
    })
    paint()
  }
  const keys: Record<string, string> = {
    ArrowUp: 'up',
    ArrowRight: 'right',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    KeyZ: 'ok',
    KeyX: 'back',
    KeyC: 'menu',
    Enter: 'ok',
    Space: 'ok',
    PageUp: 'previous',
    PageDown: 'next',
  }
  canvas.onkeydown = (e) => {
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
    if (keys[e.code]) {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat || e.code.startsWith('Arrow')) send(keys[e.code])
    }
  }
  for (const node of el('goods-controls').querySelectorAll('button'))
    node.onclick = () => send(node.dataset.go!)
  button('goods-reset').onclick = () => start()
  units.value = '1'
  button('goods-give').onclick = () => {
    if (!units.value || !units.checkValidity()) {
      units.reportValidity()
      return
    }
    if (grant.value && trial && !trial.receive(grant.value as ProductId, Number(units.value))) return
    paint()
  }
  let last = 0
  const animate = (time: number) => {
    if (signal.aborted) return
    if (trial && time - last >= 1000 / 30) {
      const g = trial.game
      if (topActivity(g.events)?.id.startsWith('store/')) {
        g.step(Math.min((time - last) / 1000, 1 / 15), empty, empty)
        trial.draw(ctx)
      }
      last = time
    }
    frame = requestAnimationFrame(animate)
  }
  const empty = new Set<string>()
  let frame = requestAnimationFrame(animate)
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      trial?.dispose()
      trial = undefined
      canvas.onkeydown = canvas.onclick = null
      ctx.clearRect(0, 0, 768, 432)
    },
    { once: true },
  )
  return { start }
}
