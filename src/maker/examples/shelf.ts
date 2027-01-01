/** @file 示例目录只提供新副本的来源和入口，场景与行为全部在各自的剧本内。 */
import { stitch } from './stitch/index.ts'
import { words as tailorLines } from './stitch/words.ts'
import { further } from './rail/index.ts'
import { words as railLines } from './rail/language.ts'
import { whalelight } from './market.ts'
import { marketLines } from './market-lines.ts'
import { dayOff } from './holiday.ts'
import { holidayLines } from './holiday-lines.ts'
import { oneMoreFrame } from './film.ts'
import { filmLines } from './film-lines.ts'
import { weatherBelow } from './depth.ts'
import { weatherLines } from './depth-lines.ts'
import { applauseForTwo } from './duet.ts'
import { duetLines } from './duet-lines.ts'
import { returnPost } from './post.ts'
import { postLines } from './post-lines.ts'
import { eighthBell } from './bell.ts'
import { bellLines } from './bell-lines.ts'
import { bowlOfMoonlight } from './moon.ts'
import { moonLines } from './moon-lines.ts'

/** @brief 增加一项即可在剧本页生成新入口。每个副本保留各自的历史、附件和试玩记录。 */
export const shelf = [
  { id: 'stitch', art: 'roan', lines: tailorLines, create: stitch },
  { id: 'station', art: 'pip', lines: railLines, create: further },
  { id: 'market', art: 'whale', lines: marketLines, create: whalelight },
  { id: 'holiday', art: 'tang', lines: holidayLines, create: dayOff },
  { id: 'film', art: 'film', lines: filmLines, create: oneMoreFrame },
  { id: 'weather', art: 'phone', lines: weatherLines, create: weatherBelow },
  { id: 'duet', art: 'ticket', lines: duetLines, create: applauseForTwo },
  { id: 'post', art: 'mail', lines: postLines, create: returnPost },
  { id: 'sample', art: 'flower', lines: bellLines, create: eighthBell },
  { id: 'moon', art: 'bowl', lines: moonLines, create: bowlOfMoonlight },
] as const
export type Example = (typeof shelf)[number]
