/** @file 从另一张地图开始的短篇入口。与主篇共用内容，不覆盖主篇的三个存档槽。 */
import type { Project } from '../../engine/index.ts'

import { edition } from '../edition.ts'

/** @brief 通话结束后仍能从码头继续原有故事。 */
export function nightEdition(source: Project): Project {
  return edition(source, 'ultra-nightline-1', 'relay', 'relay')
}
