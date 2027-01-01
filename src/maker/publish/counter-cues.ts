/** @file 定位公共物品目录、店主话题和加工选项。暂存的未公开柜台不参与审读。 */
import type { Draft } from '../project/draft.ts'
import { frontPrefix } from '../project/supplies/front.ts'
import { join, type Cue } from './cue.ts'

/** @brief 话题和配方共用到店进度，同名话题以商店编号区分。 */
export function* counterCues(d: Draft): Generator<Cue> {
  const s = d.supplies
  if (!s) return
  for (const item of [...s.items, ...s.gear]) {
    const key = 'stock.' + item.id
    yield { key, actor: item.id, kind: 'slot' in item ? 'gear' : 'item' }
    yield { key: key + '.hint', actor: item.id, kind: 'hint', parent: key }
  }
  for (const { id: actor, front } of s.shops) {
    const shop = 'stock.' + actor
    yield { actor, kind: 'counter', key: shop }
    if (!front || front.paused) continue
    const root = frontPrefix(actor)
    yield { actor, kind: 'greeting', key: root + 'hello', parent: shop }
    for (const item of [...front.tales, ...front.formulas]) {
      const key = root + item.id + '.name'
      const when = join(
        item.after && 'read ' + item.after,
        'once' in item && item.once && '!read ' + item.id,
      )
      const effects = join(
        'text' in item && 'read ← ' + item.id,
        item.signal && 'message → ' + item.signal,
      )
      yield {
        actor,
        key,
        kind: 'text' in item ? 'topic' : 'recipe',
        parent: shop,
        trigger: item.id,
        when,
        effects,
      }
      if ('text' in item) yield { actor, key: root + item.id + '.text', parent: key, kind: 'line' }
    }
  }
}
