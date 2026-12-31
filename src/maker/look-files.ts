/** @file 可直接读回的纯数据和供受信任的宿主安装的 ES 模块分开发行。 */
import { readBattleLook, type BattleLook } from '../player/index.ts'
import { isPersonalLook } from './project/members.ts'
import type { Draft } from './project/draft.ts'

const format = 'ultra.look/1'

/** @brief 外观文件不携带剧本、名称、标识、插件代码或回放。 */
export function lookFile(look: BattleLook) {
  return JSON.stringify({ format, look: readBattleLook(look) }, null, 2) + '\n'
}

/** @brief 只识别本页生成的 JSON 格式。即使扩展名是 JSON，也不求值脚本。 */
export function importLook(source: string) {
  if (source.length > 32768) throw new RangeError('look.size')
  const file = JSON.parse(source)
  if (file?.format !== format || Object.keys(file).some((k) => k !== 'format' && k !== 'look'))
    throw new Error('look.format')
  return readBattleLook(file.look)
}

/** @brief 仅拼接经过格式验证的 ID 与外观数据。零依赖，绘制与作用域由目标游戏提供。 */
export function lookModule({ id, look }: Pick<Draft, 'id' | 'look'>, subject?: string, rule?: number) {
  if (typeof id !== 'string' || !/^pier-[a-f0-9]{16}$/.test(id)) throw Error('id')
  if (
    subject !== undefined &&
    (typeof subject !== 'string' || !/^enemy-(0|[1-9][0-9]{0,5})$/.test(subject))
  )
    throw Error('look.subject')
  if (rule !== undefined && (!subject || !Number.isSafeInteger(rule) || rule < 1 || rule > 9999))
    throw Error('look.rule')
  const style = readBattleLook(look)
  if (subject && !rule && !Object.keys(style).every(isPersonalLook)) throw Error('look.subject')
  if (!Object.keys(style).length) throw Error('look.empty')
  return [
    '/** @file ProjectUltra · Battle appearance · ultra.look/1 */',
    'const look = ' + JSON.stringify(style, null, 2),
    '',
    '/** @param {import("project-ultra/player").PluginKit} kit */',
    'export default function appearance(kit) {',
    '  if (!kit.applyBattleLook) throw Error("ProjectUltra · applyBattleLook missing")',
    '  return {',
    '    id: "look/' + id + (subject ? '/' + subject : '') + (rule ? '/rule-' + rule : '') + '",',
    '    api: 1,',
    '    setup(api) {',
    '      const stack = kit.BattleLookStack?.forGame?.(api.game)',
    '      const add = (scope, options) => stack',
    '        ? stack.add(scope, look, options)',
    '        : kit.applyBattleLook(scope, look, options)',
    ...(subject
      ? [
          '      const id = ' + JSON.stringify(subject),
          '      const matches = row => {',
          '        if (row.part === "list") return row.owner === id',
          '        if (row.part === "target" || row.part === "aim") return row.target.side === "enemy" && row.target.id === id',
          '        if (row.part === "bubble") return row.battle.combat.agents[row.line.source]?.id === id',
          '        return true',
          '      }',
        ]
      : []),
    ...(rule
      ? [
          '      if (!api.forMoves) throw Error("ProjectUltra · forMoves missing")',
          '      return api.forMoves(({agent, intents, scope, battle}) => {',
          '        if (agent.id !== id || !intents.some(i => i.move === "rule-' + rule + '")) return',
          '        const when = row => row.battle === battle && matches(row)',
          '        return add(scope, { when, priority: 100 })',
          '      })',
        ]
      : subject
        ? ['      return add(api, { when: matches, priority: 1 })']
        : ['      return add(api, {})']),
    '    },',
    '  }',
    '}',
    '',
  ].join('\n')
}
