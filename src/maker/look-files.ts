/** @file 可直接读回的纯数据和供受信任的宿主安装的 ES 模块分开发行。 */
import { readBattleLook, type BattleLook } from '../player/index.ts'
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
export function lookModule({ id, look }: Pick<Draft, 'id' | 'look'>) {
  if (!/^pier-[a-f0-9]{16}$/.test(id)) throw Error('id')
  const style = readBattleLook(look)
  if (!Object.keys(style).length) throw Error('look.empty')
  return [
    '/** @file ProjectUltra · Battle appearance · ultra.look/1 */',
    'const look = ' + JSON.stringify(style, null, 2),
    '',
    '/** @param {import("project-ultra/player").PluginKit} kit */',
    'export default function appearance(kit) {',
    '  if (!kit.applyBattleLook) throw Error("ProjectUltra · applyBattleLook missing")',
    '  return {',
    '    id: "look/' + id + '",',
    '    api: 1,',
    '    setup: scope => kit.applyBattleLook(scope, look),',
    '  }',
    '}',
    '',
  ].join('\n')
}
