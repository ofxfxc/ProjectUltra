/** @file 让可逆的临时规则在决定排版之前合并。 */
import { Pipeline, type Game, type GameScope } from '../../engine/index.ts'
import { bindLooks, selectedLook, type LookContext, type LookOptions } from './bind.ts'
import { readBattleLook, type BattleLook } from './model.ts'

/** @brief 共用一次排版的外观栈。按优先级逐字段合并，较高层可以重新开放被下层隐藏的列或读数。 */
export class BattleLookStack {
  private static readonly shared = new WeakMap<Game, BattleLookStack>()
  /** @brief 首次访问时为游戏创建公共栈。剧情、训练和试战各自拥有一份，外部插件从宿主提供的 PluginKit 取类。
   * @details 组优先级为 -10，常规脚本还能继续调整。插件只撤下自己通过 add 装入的层，不要销毁公共栈。
   */
  static forGame(game: Game): BattleLookStack {
    if (game.scope.disposed) throw new Error('look.disposed')
    const found = BattleLookStack.shared.get(game)
    if (found && !found.scope.disposed) return found
    const stack = new BattleLookStack(game.scope, -10)
    BattleLookStack.shared.set(game, stack)
    return stack
  }
  private readonly scope: GameScope
  private readonly layers: Pipeline<BattleLook, LookContext>
  /** @brief priority 是整组相对于其他画笔样式的优先级。owner 释放时移除全部层。 */
  constructor(owner: GameScope, priority = 0) {
    if (!Number.isFinite(priority)) throw new TypeError('look.priority')
    this.scope = owner.fork()
    this.layers = new Pipeline(this.scope, 'battle.look')
    bindLooks(this.scope, priority, (row) => this.layers.sample({}, row))
  }
  /** @brief 安装一层。条件只在指定组件取值时检查。owner 必须与栈共享事件总线。
   * @return 提前移除本层的函数，不影响其他层。
   */
  add(owner: GameScope, look: BattleLook, options: LookOptions = {}) {
    if (owner.events !== this.scope.events) throw new TypeError('look.owner')
    const { priority, matches } = selectedLook(options)
    const style = readBattleLook(look)
    return this.layers.patch(
      (parent, row) => {
        const key = row.part
        const patch = style[key]
        if (!patch || !matches(row)) return parent
        return { [key]: { ...parent[key], ...patch } }
      },
      owner,
      priority,
    )
  }
  /** @brief 当前持有的外观层数。 */
  get size() {
    return this.layers.size
  }
  /** @brief 退出当前机制时提前移除整组。 */
  dispose() {
    this.scope.dispose()
  }
}
