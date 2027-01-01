/** @file 从店铺数据生成可替换的店主活动。只用公开的引擎和播放器 API。 */
import type { Game, Plugin } from '../../../engine/index.ts'
import type { ArtBook } from '../../../author/index.ts'
import {
  drawAssetRegion,
  sampleSpriteFrame,
  shopkeepers,
  type StorefrontOptions,
} from '../../../player/index.ts'
import type { OfferText, Shopfront, Supplies } from './model.ts'
import { resource } from '../logic/stock.ts'

export const frontPrefix = (id: string) => 'stock.' + id + '.front.'
/** @brief 单店内的词条使用完整编号，中文或日文编号也通过 Message.key 读取。 */
export function* frontPhrases(book: Supplies) {
  for (const { id, front } of book.shops) {
    if (!front || front.paused) continue
    const prefix = frontPrefix(id)
    yield { id, key: prefix + 'hello', field: 'greeting' as const, words: front.hello, required: true }
    for (const t of [...front.tales, ...front.formulas])
      yield { id, key: prefix + t.id + '.name', field: 'offer' as const, words: t.name, required: true }
    for (const t of front.tales)
      yield { id, key: prefix + t.id + '.text', field: 'line' as const, words: t.text, required: true }
  }
}
function shopArt(art: Shopfront['art'], book?: ArtBook): StorefrontOptions['scene'] {
  if (!art) return
  const asset = book?.sources.find((r) => r.id === art.source)?.asset
  if (!asset) return
  return (c, v) => {
    const box = v.layout.scene,
      frame = sampleSpriteFrame(asset, v.speaking && art.talk ? art.talk : art.clip, v.time)
    const { x, y, w, h } = frame.trim ?? { x: 0, y: 0, w: frame.w, h: frame.h }
    const fit = Math.min(box.w / w, box.h / h)
    const scale = fit >= 1 ? Math.floor(fit) : fit
    drawAssetRegion(c, asset, frame, {
      x: Math.round(box.x + (box.w - w * scale) / 2 + x * scale),
      y: Math.round(box.y + (box.h - h * scale) / 2 + y * scale),
      w: Math.round(frame.w * scale),
      h: Math.round(frame.h * scale),
    })
  }
}
/** @brief 读完状态由店铺和话题共同标识，不随语言、复制或货架排序串到其他店。 */
function desk(id: string, f: Shopfront, book?: ArtBook): StorefrontOptions {
  const flag = (key: string) => 'store/' + id + '/' + key
  const seen = (g: Game, key: string) => g.world.has(flag(key))
  const label = (r: OfferText) => ({ key: frontPrefix(id) + r.id + '.name' })
  const visible = (r: OfferText, g: Game) => !r.after || seen(g, r.after)
  function notify(g: Game, r: OfferText) {
    if (r.signal) g.events.emit('user:pier.message', r.signal, '$hero')
  }
  return {
    voice: f.voice,
    speed: f.rate,
    greeting: { key: frontPrefix(id) + 'hello' },
    storage: f.storage,
    scene: shopArt(f.art, book),
    topics: f.tales.map((t) => ({
      id: t.id,
      label: label(t),
      lines: [{ key: frontPrefix(id) + t.id + '.text' }],
      visible: (g) => visible(t, g) && (!t.once || !seen(g, t.id)),
      read: (g) => seen(g, t.id),
      heard(g) {
        const start = g.world.scene
        if (!seen(g, t.id)) g.world.record({ set: flag(t.id) })
        if (!start.disposed && seen(g, t.id)) notify(g, t)
      },
    })),
    recipes: f.formulas.map((r) => ({
      id: r.id,
      label: label(r),
      visible: (g) => visible(r, g),
      trade: (g) => ({
        pay: r.pay.map((p) => resource(g, p)),
        receive: r.receive.map((p) => resource(g, p)),
        defer: r.defer,
      }),
      done: (g) => notify(g, r),
    })),
  }
}
/** @brief 未启用的商店继续使用原有紧凑选单。 */
export function counterPlugin(s: Supplies | undefined, art?: ArtBook): Plugin | undefined {
  const fronts: Record<string, StorefrontOptions> = {}
  for (const shop of s?.shops ?? [])
    if (shop.front && !shop.front.paused) fronts[shop.id] = desk(shop.id, shop.front, art)
  if (Object.keys(fronts).length) return shopkeepers(fronts, 'pier.shopkeepers')
}
