/** @file 店内话题与加工的编号、依赖和编辑操作。所有变更只作用于物资窗口的副本。 */
import type { Draft } from '../../project/draft.ts'
import {
  frontLimits,
  type Shopfront,
  type OfferText,
  type ProductId,
} from '../../project/supplies/model.ts'

export const pages = ['stock', 'keeper', 'tales', 'formulas'] as const
export type OfferList = 'tales' | 'formulas'
export interface DeskCursor {
  page: (typeof pages)[number]
  tales?: string
  formulas?: string
}
export function openCounter(d: Draft): Shopfront {
  return {
    hello: { 'zh-CN': '欢迎光临。', en: 'Come on in.', ja: 'いらっしゃいませ。' },
    voice: d.voice,
    rate: d.rate,
    storage: false,
    tales: [],
    formulas: [],
    nextId: 1,
  }
}
const all = (desk: Shopfront) => [...desk.tales, ...desk.formulas]
/** @brief 从导入的数据中恢复编号上界，删除后不回收编号，以免旧存档解锁无关剧情。 */
function next(desk: Shopfront) {
  let n = desk.nextId ?? 1
  for (const r of all(desk)) {
    const suffix = /^(?:topic|recipe)-(\d{1,9})$/.exec(r.id)?.[1]
    if (suffix) n = Math.max(n, Number(suffix) + 1)
  }
  return n
}
export function roomFor(desk: Shopfront, kind: OfferList) {
  return desk[kind].length < frontLimits[kind] && next(desk) < 1000000000
}
/** @brief 新建和复制均使用新编号。保持原有前置条件，但不继承其他话题对它的引用。 */
export function addOffer(desk: Shopfront, kind: OfferList, first?: ProductId, copy?: number) {
  if (!roomFor(desk, kind)) return
  if (copy !== undefined && !desk[kind][copy]) return
  const n = next(desk)
  desk.nextId = n + 1
  if (kind === 'tales') {
    const id = 'topic-' + n
    desk.tales.push(
      copy === undefined
        ? {
            id,
            name: { 'zh-CN': '话题' + n, en: 'Topic ' + n, ja: '話題' + n },
            text: {
              'zh-CN': '听说过这地方吗？',
              en: 'Heard of this place?',
              ja: 'この場所のこと、聞いたことある？',
            },
          }
        : { ...structuredClone(desk.tales[copy]), id },
    )
    return id
  }
  const id = 'recipe-' + n
  desk.formulas.push(
    copy === undefined
      ? {
          id,
          name: { 'zh-CN': '配方' + n, en: 'Recipe ' + n, ja: 'レシピ' + n },
          pay: [{ product: 'gold', units: 1 }],
          receive: first ? [{ product: first, units: 1 }] : [],
          defer: false,
        }
      : { ...structuredClone(desk.formulas[copy]), id },
  )
  return id
}
/** @brief 过滤自身与间接后续，防止作者把一整条解锁链关死。 */
export function parents(desk: Shopfront, item: OfferText) {
  const index = new Map(desk.tales.map((t) => [t.id, t]))
  return desk.tales.filter((t) => {
    const seen = new Set([item.id])
    let p: string | undefined = t.id
    while (p) {
      if (seen.has(p)) return false
      seen.add(p)
      p = index.get(p)?.after
    }
    return true
  })
}
export function dependents(desk: Shopfront, item: OfferText) {
  return all(desk).filter((t) => t.after === item.id)
}
export function removeOffer(desk: Shopfront, kind: OfferList, i: number) {
  const rows = desk[kind],
    current = rows[i]
  if (!current || dependents(desk, current).length) return false
  desk.nextId = next(desk)
  rows.splice(i, 1)
  return true
}
