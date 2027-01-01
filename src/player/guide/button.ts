/** @file 放在当前返回和翻页控件旁的辅助键。只响应本帧排版实际容纳的按钮。 */
import type { Encounter, MenuButton, Point, Rect, GameScope, Text } from '../../engine/index.ts'
interface Dock {
  title: Text
  slot?: Rect & { y0: number; x0: number; w0: number; page: number }
}
const docks = new WeakMap<Encounter, Dock[]>()
/** @brief 占位随安装作用域释放，临时覆盖结束后恢复前一个标题。 */
export function addDock(b: Encounter, owner: GameScope, title: Text) {
  const stack = docks.get(b) ?? []
  const dock: Dock = { title }
  stack.push(dock)
  docks.set(b, stack)
  owner.own(() => {
    const i = stack.indexOf(dock)
    if (i !== -1) stack.splice(i, 1)
    if (!stack.length) docks.delete(b)
  })
  return () => docks.get(b)?.at(-1) === dock
}
export function placeDock(b: Encounter, row: MenuButton, x: number, right: number) {
  const dock = docks.get(b)?.at(-1)
  if (!dock) return
  dock.slot = undefined
  const label = b.i18n.resolve(dock.title)
  if (!label || right - x < 76) return
  const rect = { x, y: row.y - 17, w: Math.min(right - x - 2, 102), h: 17 }
  if (rect.y < 0) return
  dock.slot = { ...rect, x0: row.x, y0: row.y, w0: row.w, page: b.page }
  return { rect, label }
}
export function dockHit(b: Encounter, row: MenuButton, p: Point) {
  const s = docks.get(b)?.at(-1)?.slot
  return (
    !!s &&
    s.x0 === row.x &&
    s.y0 === row.y &&
    s.w0 === row.w &&
    s.page === b.page &&
    p.x >= s.x &&
    p.x < s.x + s.w &&
    p.y >= s.y &&
    p.y < s.y + s.h
  )
}
