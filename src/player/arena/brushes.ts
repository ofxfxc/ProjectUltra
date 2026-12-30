/** @file 按弹体外观名分派的画笔。普通弹体和指定外观分开处理，批绘保留插入顺序。 */
import type { Bullet, GameBus, GameScope, Cancel } from '../../engine/index.ts'
import { PaintLayer, type BoardView, type Painter } from '../layers.ts'

/** @brief 某一颗弹体和它所在战场的绘制上下文。 */
export type ProjectileView = BoardView & { bullet: Bullet }
type Registry = Map<string, PaintLayer<ProjectileView>>
const library = new WeakMap<GameBus, Registry>()

/** @brief 只为指定 kind 的弹体包一层画笔。该作用域结束或调用返回函数后自动撤销。
 * @param scope 当前游戏、战斗或插件的作用域。
 * @param kind 精确匹配 Shot.brush，缺省时匹配 Shot.kind。
 * @param paint 在战斗框局部坐标中绘制，调用 next() 继续下一层或默认图形。
 * @param priority 同类画笔中数值高者先执行。全局 layers.projectile 在最外层。
 * @return 解除本次绑定的函数，可反复调用。
 */
export function wrapProjectile(
  scope: GameScope,
  kind: string,
  paint: Painter<ProjectileView>,
  priority = 0,
): Cancel {
  if (!kind || typeof kind !== 'string') throw new TypeError('弹体样式名不能为空')
  if (scope.disposed) return () => {}
  const bus = scope.events
  const store = library.get(bus) ?? new Map<string, PaintLayer<ProjectileView>>()
  const layer = store.get(kind) ?? new PaintLayer<ProjectileView>('projectile/' + kind)
  const remove = layer.wrap(scope, paint, priority)
  store.set(kind, layer)
  library.set(bus, store)
  return scope.own(() => {
    remove()
    if (!layer.active(bus) && store.get(kind) === layer) store.delete(kind)
    if (!store.size && library.get(bus) === store) library.delete(bus)
  })
}

/** @internal 每张画面读取一次，不把可写的登记表交给插件。 */
export function brushes(bus: GameBus): ReadonlyMap<string, PaintLayer<ProjectileView>> | undefined {
  return library.get(bus)
}
