/** @file 示例目录只提供新副本的来源和入口，场景与行为全部在各自的剧本内。 */
import { eighthBell } from './bell.ts'
import { bellLines } from './bell-lines.ts'
import { bowlOfMoonlight } from './moon.ts'
import { moonLines } from './moon-lines.ts'

/** @brief 增加一项即可在剧本页生成新入口。每个副本保留各自的历史、附件和试玩记录。 */
export const shelf = [
  { id: 'sample', art: 'flower', lines: bellLines, create: eighthBell },
  { id: 'moon', art: 'lamp', lines: moonLines, create: bowlOfMoonlight },
] as const
export type Example = (typeof shelf)[number]
