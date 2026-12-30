/** @file 角色指示、伤害字、节拍轨道和菜单共用队员颜色。 */
import type { Skin } from '../battle.ts'

/** @brief 未单独指定的队员可使用循环调色板。 */
export function memberInk({ colors, extraColors }: Pick<Skin, 'colors' | 'extraColors'>, index: number) {
  return (
    colors[index] ??
    (extraColors?.length && index >= colors.length
      ? extraColors[(index - colors.length) % extraColors.length]
      : undefined)
  )
}
