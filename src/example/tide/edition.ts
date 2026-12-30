import type { Project } from '../../engine/index.ts'
import { edition } from '../edition.ts'

/** @brief 折潮岬独立入口。各短篇使用自己的存档槽。 */
export function tideEdition(source: Project): Project {
  return edition(source, 'ultra-tidefold-1', 'tidefold', 'tide')
}
