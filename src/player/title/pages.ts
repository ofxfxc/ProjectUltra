/** @file 标题菜单的宿主契约和固定标识。布局与样式检查可独立读取，无需先加载菜单实现。 */
import type { PlayerControls } from '../controls/legend.ts'
import type { StoryProfile } from './profile.ts'

/** @brief 解耦页面和宿主。读档、重开和署名均由游戏外壳决定。 */
export interface TitleActions {
  mode: 'start' | 'menu' | 'load'
  profile?: StoryProfile
  controls?: PlayerControls
  languages?: readonly { id: string; label: string }[]
  language?: (id: string) => void
  credits?: () => void
  transfer?: () => void
  load: (slot: number) => void
  restart: () => void
}

/** @brief 默认导航页的稳定标识。扩展可按页修改命令或插入独立子页。 */
export const titlePages = {
  start: 'user:title',
  menu: 'user:title/menu',
  load: 'user:title/files',
  options: 'user:title/options',
  confirm: 'user:title/confirm',
  controls: 'user:title/controls',
  keyboard: 'user:title/keyboard',
  gamepad: 'user:title/gamepad',
  defaults: 'user:title/defaults',
} as const
export const fileRows = 3
