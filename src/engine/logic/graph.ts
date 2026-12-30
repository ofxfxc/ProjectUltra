/** @file 编译并校验父子关系，每个可达状态预先求出从根到默认叶节点的完整路径。 */
import type { StateNode, StateOptions } from './model.ts'

/** @internal 配置只在构造时读取，错误包含机器和状态名。 */
export class StateGraph<S extends string> {
  readonly nodes = new Map<S, StateNode<S>>()
  readonly paths = new Map<S, S[]>()
  constructor({ id, initial, states }: StateOptions<S>) {
    const fail = (msg: string, name: string) => new RangeError(id + '/' + name + ' ' + msg)
    if (typeof id !== 'string' || !id) throw RangeError('状态机缺少 ID')
    for (const name of Object.keys(states) as S[]) {
      if (!name) throw fail('状态名称为空', name)
      const node = states[name]
      if (!node || typeof node !== 'object') throw fail('缺少状态定义', name)
      for (const fn of [node.bind, node.enter, node.exit, node.update])
        if (fn !== undefined && typeof fn !== 'function') throw fail('状态回调无效', name)
      this.nodes.set(name, { ...node, rules: node.rules?.map((r) => ({ ...r })) })
    }
    if (!this.nodes.has(initial)) throw fail('初始状态不存在', initial)
    for (const [name, node] of this.nodes) {
      if (node.parent !== undefined && !this.nodes.has(node.parent)) throw fail('未知的父节点', name)
      if (node.initial !== undefined && this.nodes.get(node.initial)?.parent !== name)
        throw fail('初始分支必须是直接子节点', name)
      if (node.parent !== undefined && this.nodes.get(node.parent)!.initial === undefined)
        throw fail('父节点没有指定初始分支', node.parent)
      for (const rule of node.rules ?? []) {
        if (
          !this.nodes.has(rule.to) ||
          (rule.on !== undefined && (typeof rule.on !== 'string' || !rule.on)) ||
          (rule.after !== undefined && (!Number.isFinite(rule.after) || rule.after < 0)) ||
          (rule.when !== undefined && typeof rule.when !== 'function')
        )
          throw fail('无效的转换规则', name)
      }
    }
    for (const name of this.nodes.keys()) {
      const path: S[] = []
      let current: S | undefined = name
      while (current !== undefined) {
        if (path.includes(current) || path.length >= 128) throw fail('父节点成环或嵌套过深', name)
        path.unshift(current)
        current = this.nodes.get(current)!.parent
      }
      while ((current = this.nodes.get(path.at(-1)!)!.initial) !== undefined) {
        if (path.includes(current) || path.length >= 128) throw fail('初始分支成环或嵌套过深', name)
        path.push(current)
      }
      this.paths.set(name, path)
    }
  }
}
