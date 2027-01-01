/** @file 店铺编辑的子页签和店景动画。普通商店可随时切回店主模式，继续使用原有剧情。 */
import { voices } from '../../../player/index.ts'
import { ranges } from '../../project/limits.ts'
import { frontLimits, type Counter, type Shopfront } from '../../project/supplies/model.ts'
import { part, keycap } from '../inputs.ts'
import { controls, grid, type Form } from './fields.ts'
import { openCounter, pages, type DeskCursor } from './desk.ts'
import { offerForm } from './offers.ts'
import type { SupplyBook } from './book.ts'

const selection = new WeakMap<SupplyBook, Map<string, DeskCursor>>()
function cursorFor(book: SupplyBook, shop: Counter) {
  const shops = selection.get(book) ?? new Map<string, DeskCursor>()
  const cursor = shops.get(shop.id) ?? { page: 'stock' }
  shops.set(shop.id, cursor)
  selection.set(book, shops)
  return cursor
}

/** @brief 返回 true 时由店主、话题或配方表单接管下半部。 */
export function shopFrontForm(ui: Form, shop: Counter, host: HTMLElement) {
  const { tr, book } = ui
  const { toggle, note } = controls(ui)
  const cursor = cursorFor(book, shop)
  const f = shop.front,
    on = !!f && !f.paused
  host.append(
    toggle('front', tr('goods.front'), on, (s, i, active) => {
      const v = s.shops[i]
      if (active) {
        v.front ??= openCounter(ui.source)
        delete v.front.paused
        cursor.page = 'keeper'
      } else if (v.front) v.front.paused = true
    }),
  )
  if (!on) {
    if (f) host.append(note('goods.paused'))
    return false
  }
  const tabs = part('nav', 'goods-sheets goods-tabs')
  tabs.setAttribute('aria-label', tr('goods.front'))
  for (const k of pages) {
    const n = k === 'formulas' || k === 'tales' ? ' · ' + f[k].length : ''
    const name = tr(('goods.' + k) as 'goods.stock' | 'goods.keeper' | 'goods.tales' | 'goods.formulas')
    const id = 'goods-tab-' + k
    const btn = keycap(name + n, name, () => {
      book.split()
      cursor.page = k
      ui.draw()
      document.getElementById(id)?.focus({ preventScroll: true })
    })
    btn.id = id
    btn.setAttribute('aria-pressed', String(k === cursor.page))
    tabs.append(btn)
  }
  host.append(tabs)
  if (cursor.page === 'stock') return false
  if (cursor.page === 'keeper') keeper(ui, f, host)
  else offerForm(ui, f, host, cursor, cursor.page)
  return true
}

function keeper(ui: Form, f: Shopfront, host: HTMLElement) {
  const { tr, locale, source } = ui
  const { passage, choice, numeric, toggle, note } = controls(ui)
  host.append(
    passage(
      'hello',
      'goods.greeting',
      f.hello[locale],
      frontLimits.hello,
      (s, i, value) => (s.shops[i].front!.hello[locale] = value),
    ),
    grid(
      choice(
        'voice',
        'goods.voice',
        String(f.voice),
        voices.map((_, i) => String(i)),
        (s, i, v) => (s.shops[i].front!.voice = Number(v)),
        (v) => '#' + v + ' · ' + voices[Number(v)].pitch + ' Hz',
      ),
      numeric('rate', 'goods.rate', f.rate, ranges.rate, (s, i, v) => (s.shops[i].front!.rate = v)),
    ),
    toggle('keep', tr('goods.keep'), f.storage, (s, i, v) => (s.shops[i].front!.storage = v), false),
  )
  const sources = source.art?.sources ?? [],
    assets = new Map(sources.map((r) => [r.id, r]))
  host.append(
    choice(
      'art',
      'goods.scene',
      f.art?.source ?? '',
      ['', ...assets.keys()],
      (s, i, v) => {
        const front = s.shops[i].front!,
          file = assets.get(v)
        if (!file) delete front.art
        else front.art = { source: v, clip: Object.keys(file.asset.clips)[0] }
      },
      (id) => assets.get(id)?.name || tr('goods.defaultScene'),
    ),
  )
  if (f.art) {
    const clips = Object.keys(assets.get(f.art.source)?.asset.clips ?? {})
    host.append(
      grid(
        choice(
          'idle',
          'goods.idle',
          f.art.clip,
          clips,
          (s, i, v) => (s.shops[i].front!.art!.clip = v),
          (x) => x,
        ),
        choice(
          'speak',
          'goods.speak',
          f.art.talk ?? '',
          ['', ...clips],
          (s, i, v) => {
            const scene = s.shops[i].front!.art!
            if (v) scene.talk = v
            else delete scene.talk
          },
          (x) => x || tr('goods.same'),
        ),
      ),
    )
  }
  host.append(note('goods.sceneHint'))
}
