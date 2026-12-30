/** @file 可见页变化与菜单树的改动分开报告。单页内移动光标由 menu:focus 处理。 */
import type { Encounter } from '../encounter.ts'
import type { MenuContext } from './menu.ts'

/** @brief 菜单当前可见的稳定入口。页码从 0 开始，total 是总页数，size 是整页容量。 */
export interface MenuPage {
  readonly actor: number
  readonly stage: MenuContext['stage']
  readonly path: readonly string[]
  readonly page: number
  readonly total: number
  readonly size: 3 | 6
  readonly keys: readonly string[]
}

/** @brief 只读查询。没有菜单、暂时隐藏或当前无可见项时返回 undefined。 */
export function menuPage(battle: Encounter): MenuPage | undefined {
  const { stage } = battle
  if (stage !== 'command' && stage !== 'branch' && stage !== 'target' && stage !== 'detail') return
  const options = battle.options
  if (!options.length) return
  const size = battle.pageSize
  const page = Math.floor(battle.cursor / size)
  const keys = options.slice(page * size, page * size + size).map((row) => battle.optionKey(row))
  if (!keys.length) return
  return Object.freeze({
    actor: battle.combat.actor,
    stage,
    path: Object.freeze([...battle.menuPath]),
    page,
    total: Math.ceil(options.length / size),
    size,
    keys: Object.freeze(keys),
  })
}
function matches(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((v, i) => v === b[i])
}
function same(a?: MenuPage, b?: MenuPage) {
  if (!a || !b) return a === b
  return (
    a.actor === b.actor &&
    a.stage === b.stage &&
    a.page === b.page &&
    a.size === b.size &&
    a.total === b.total &&
    matches(a.keys, b.keys) &&
    matches(a.path, b.path)
  )
}

/** @internal 只在输入与结算边界发布。在事件回调里切换页时，新的一次变化以当前页为起点。 */
export class MenuPages {
  private last?: MenuPage
  publish(battle: Encounter) {
    if (!battle.events.listening('menu:page')) {
      this.last = undefined
      return
    }
    const previous = this.last,
      current = menuPage(battle)
    if (same(previous, current)) return
    this.last = current
    battle.events.emit('menu:page', { battle, previous, current }, battle.id)
  }
}
