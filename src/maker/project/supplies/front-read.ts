/** @file 店面输入只接收数据，编号和剧情消息不执行为脚本。 */
import { object, valid, translated, integer } from '../schema.ts'
import { ranges } from '../limits.ts'
import { parcels } from '../logic/cargo.ts'
import { messageName } from '../logic/topics.ts'
import { frontLimits as limits, type OfferText, type Shopfront } from './model.ts'

function name(v: unknown, p: string) {
  const id = messageName(v)
  valid(!!id, p)
  return id
}
function flag(v: unknown, p: string) {
  valid(typeof v === 'boolean', p)
  return v
}
function clip(v: unknown, p: string) {
  valid(typeof v === 'string' && !!v.trim() && v.length <= 160 && !/[\0\n\r]/.test(v), p)
  return v
}
/** @brief 校验所有分支，包括跨行前置、空配方和环形解锁链。 */
export function readFront(raw: unknown, p: string): Shopfront {
  const v = object(raw, p),
    ids = new Set<string>()
  function title(r: Record<string, unknown>, k: string): OfferText {
    const id = name(r.id, k + '.id')
    valid(!ids.has(id), k + '.id')
    ids.add(id)
    return {
      id,
      name: translated(r.name, limits.name, k + '.name'),
      ...(r.after !== undefined ? { after: name(r.after, k + '.after') } : {}),
      ...(r.signal !== undefined ? { signal: name(r.signal, k + '.signal') } : {}),
    }
  }
  valid(Array.isArray(v.tales) && v.tales.length <= limits.tales, p + '.tales')
  valid(Array.isArray(v.formulas) && v.formulas.length <= limits.formulas, p + '.formulas')
  const front: Shopfront = {
    ...(v.paused !== undefined ? { paused: flag(v.paused, p + '.paused') } : {}),
    hello: translated(v.hello, limits.hello, p + '.hello'),
    voice: integer(v.voice, ranges.voice, p + '.voice'),
    rate: integer(v.rate, ranges.rate, p + '.rate'),
    storage: flag(v.storage, p + '.storage'),
    tales: Array.from(v.tales, (item, i) => {
      const k = p + '.tales.' + i,
        r = object(item, k)
      return {
        ...title(r, k),
        text: translated(r.text, limits.body, k + '.text'),
        ...(r.once !== undefined ? { once: flag(r.once, k + '.once') } : {}),
      }
    }),
    formulas: Array.from(v.formulas, (item, i) => {
      const k = p + '.formulas.' + i,
        r = object(item, k)
      const pay = parcels(r.pay, k + '.pay'),
        receive = parcels(r.receive, k + '.receive')
      valid(pay.length + receive.length > 0, k + '.trade')
      return { ...title(r, k), pay, receive, defer: flag(r.defer, k + '.defer') }
    }),
  }
  if (v.nextId !== undefined) front.nextId = integer(v.nextId, [1, 1000000000], p + '.nextId')
  if (v.art !== undefined) {
    const art = object(v.art, p + '.art')
    front.art = {
      source: clip(art.source, p + '.art.source'),
      clip: clip(art.clip, p + '.art.clip'),
      ...(art.talk !== undefined ? { talk: clip(art.talk, p + '.art.talk') } : {}),
    }
  }
  const tales = new Map(front.tales.map((t) => [t.id, t]))
  for (const rule of [...front.tales, ...front.formulas]) {
    const seen = new Set([rule.id])
    let key = rule.after
    while (key) {
      valid(tales.has(key) && !seen.has(key), p + '.' + rule.id + '.after')
      seen.add(key)
      key = tales.get(key)?.after
    }
  }
  return front
}
