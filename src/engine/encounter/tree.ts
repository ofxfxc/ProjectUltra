/** @file 按当前战况求值的指令树。查询只读，执行与打开页面时才发送事件。 */
import type { Encounter } from '../encounter.ts'
import { synchronous } from '../events/diagnostics.ts'
import { Pipeline } from '../events/pipeline.ts'
import type { Text } from '../i18n.ts'
import type { Cancel, Lifetime } from '../events/lifetime.ts'
import type { Option } from './model.ts'
import { actions } from './options.ts'

/** @brief 内置指令可以原样插入任意子菜单。 */
export type NativeAction = (typeof actions)[number]
/** @brief 当前菜单上下文。path 是从根节点进入当前菜单走过的键列表。 */
export interface CommandContext {
  battle: Encounter
  path: readonly string[]
  actor: number
}
/** @brief 开放的选项类型。command 复用内置行为，children 打开子菜单，run 执行任意同步动作。 */
export interface CommandNode {
  key: string
  text?: Text
  hint?: Text
  icon?: string | readonly string[]
  command?: NativeAction
  children?: CommandSource
  visible?: (ctx: CommandContext) => boolean
  /** @brief 入口暂不可用时告知原因，可随命令树变化。 */
  lockHint?: Text
  disabled?: boolean | ((ctx: CommandContext) => boolean)
  /** @brief 返回 true 让图标与提示高亮。省略时继承内置行为，false 关闭。 */
  highlight?: boolean | ((ctx: CommandContext) => boolean)
  run?: (ctx: CommandContext) => void
}
/** @brief 列表项保留稳定的作者键，翻译、移动和隐藏时不会依赖屏幕编号。 */
export type CommandEntry = NativeAction | CommandNode
/** @brief 动态列表是纯函数，绘制、触摸和键盘使用相同的求值接口。 */
export type CommandSource = readonly CommandEntry[] | ((ctx: CommandContext) => readonly CommandEntry[])
/** @brief 插件可追加、过滤、替换或调整任意层的指令。 */
export type CommandTransform = (
  entries: readonly CommandNode[],
  ctx: CommandContext,
) => readonly CommandEntry[]
export interface Row {
  node: CommandNode
  option: Option
}
const normalize = (entry: CommandEntry): CommandNode =>
  typeof entry === 'string' ? { key: entry, command: entry } : entry

/** @brief 每场战斗独占的指令层集合。对某个选项的修改只在该层作用域内有效。 */
export class CommandTree {
  private readonly battle: Encounter
  private readonly layers: Pipeline<readonly CommandNode[], CommandContext>
  private reading = false
  constructor(battle: Encounter) {
    this.battle = battle
    this.layers = new Pipeline(battle.scope, 'commands')
  }

  /** @brief 在已有指令之后应用一道变换。注销后即时恢复原菜单。 */
  patch(apply: CommandTransform, owner: Lifetime = this.battle.scope, priority = 0): Cancel {
    return this.layers.patch((entries, ctx) => apply(entries, ctx).map(normalize), owner, priority)
  }
  private fail(site: string, error: unknown, owner?: string) {
    const { id, events } = this.battle
    events.diagnostics.fault('command-tree', site, error, owner ?? id, events.current)
  }

  private items(source: CommandSource, ctx: CommandContext) {
    const initial = (typeof source === 'function' ? source(ctx) : source).map(normalize)
    const entries = this.layers.sample(initial, ctx)
    const seen = new Set<string>()
    return entries.filter((item) => {
      if (!item?.key || seen.has(item.key) || (item.command && !actions.includes(item.command))) {
        this.fail('key', '无效或重复的指令 ' + item?.key)
        return false
      }
      seen.add(item.key)
      if (!item.visible) return true
      try {
        return item.visible(ctx) === true
      } catch (error) {
        this.fail(item.key, error)
        return false
      }
    })
  }

  /** @internal 由 Encounter 在根菜单和作者子菜单调用。 */
  sample(raw: Option[], path: readonly string[]): Row[] {
    const b = this.battle
    if (this.reading) throw new Error('指令生成器不能递归读取当前选项')
    this.reading = true
    try {
      let source = b.spec.commands ?? raw.map((o) => actions[o.id])
      let ctx: CommandContext = { battle: b, path: [], actor: b.combat.actor }
      for (let i = 0; i < path.length; i++) {
        const node = this.items(source, ctx).find((n) => n.key === path[i])
        if (!node?.children) return []
        source = node.children
        ctx = { ...ctx, path: path.slice(0, i + 1) }
      }
      const nodes = this.items(source, ctx)
      if (!nodes.length && !path.length) throw new Error('根菜单为空，恢复默认操作')
      return nodes.map((node, i) => {
        const native = node.command ? raw.find((o) => actions[o.id] === node.command) : undefined
        const id = native?.id ?? -i - 1
        const tr = b.i18n
        const option: Option = {
          id,
          key: node.key,
          text: node.text !== undefined ? tr.resolve(node.text) : (native?.text ?? node.key),
          hint: node.hint !== undefined ? tr.resolve(node.hint) : (native?.hint ?? ''),
          icon: node.icon ?? node.command,
        }
        const disabled = typeof node.disabled === 'function' ? node.disabled(ctx) : node.disabled
        if (disabled ?? native?.disabled ?? (!node.command && !node.children && !node.run))
          option.disabled = true
        if (option.disabled) {
          const message = node.lockHint ?? native?.lockHint
          if (message !== undefined) option.lockHint = message
        } else {
          try {
            const hint = typeof node.highlight === 'function' ? node.highlight(ctx) : node.highlight
            synchronous(hint)
            if (hint !== undefined && typeof hint !== 'boolean') throw TypeError('highlight')
            if (hint ?? native?.highlight) option.highlight = true
          } catch (error) {
            this.fail(node.key + '.highlight', error)
          }
        }
        return { node, option }
      })
    } catch (error) {
      this.fail(path.join('/') || 'root', error)
      if (path.length) return []
      return raw.map((option) => ({ node: normalize(actions[option.id]), option }))
    } finally {
      this.reading = false
    }
  }
}
