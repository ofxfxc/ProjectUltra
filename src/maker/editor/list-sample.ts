/** @file 子菜单预览。选择在真实战斗中打开行动、法术或物品页，自动处理专属行动和状态前置。 */
import type { Encounter } from '../../engine/index.ts'
import { layers, styles } from '../../player/index.ts'
import type { Draft } from '../project/draft.ts'
import { findRole } from '../project/members.ts'
import { showAct } from './act-sample.ts'

export const listKinds = ['act', 'magic', 'item'] as const
export type ListKind = (typeof listKinds)[number]

/** @brief 取景点保留选择，名称总是从这次短命战斗的本地化词典读取。 */
export class ListSample {
  kind: ListKind = 'act'
  index = 0
  page = 1
  pages = 1
  names: string[] = []
  caster = -1
  reset(kind: ListKind = 'act') {
    this.kind = kind
    this.index = 0
    this.page = 1
  }
  open(b: Encounter, d: Draft, who: string, enemy: number) {
    const acts = b.combat.enemies[enemy].acts
    const candidates = b.combat.living.filter((i) => b.combat.party[i].skills.length)
    if (!candidates.includes(this.caster)) this.caster = candidates[0] ?? -1
    const collection =
      this.kind === 'act'
        ? acts
        : this.kind === 'magic'
          ? (b.combat.party[this.caster]?.skills ?? [])
          : b.combat.items
    this.names = collection.map((x) => b.i18n.resolve(x.name))
    this.index = Math.max(0, Math.min(this.index, this.names.length - 1))
    this.pages = 1
    const choice = findRole(d, who)?.actSet?.actions[this.index]
    if (this.kind === 'act' && choice) showAct(b, d, who, { list: 'actions', id: choice.id, meet: true })
    else {
      if (this.kind === 'magic') {
        if (this.caster < 0) return
        for (const i of b.combat.living) {
          if (i === this.caster || !b.submit({ kind: 'defend', target: 0 })) break
        }
      }
      const id = 1 + listKinds.indexOf(this.kind)
      b.choose(b.options.findIndex((o) => o.id === id))
      if (this.kind === 'act') b.choose(b.options.findIndex((o) => o.side === 'enemy' && o.id === enemy))
      if (b.stage === 'detail') b.focus(b.options.findIndex((o) => o.id === this.index))
    }
    styles.list.patch(b.scope, (s) => ({ ...s, hintPage: this.page - 1 }))
    layers.description.wrap(b.scope, (v, next) => {
      this.pages = v.pages
      this.page = Math.min(this.page, v.pages)
      next()
    })
  }
}
