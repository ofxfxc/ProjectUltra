/** @file 与绘图、按键来源和存档介质无关的探索数据。 */

/** @brief 脚底中心，使用画布逻辑像素。 */
export interface Point {
  x: number
  y: number
}

/** @brief 左上角坐标与宽高，边界算作区域内。 */
export interface Rect extends Point {
  w: number
  h: number
}

/** @brief 角色朝向。 */
export type Direction = 'left' | 'up' | 'right' | 'down'

/** @brief walk 是连续行走秒数，静止时为 -1。 */
export interface Actor extends Point {
  dir: Direction
  walk: number
}

/** @brief 选项可插入子对话，结束后接回主线。遭遇获胜才写入 set。 */
export interface Choice {
  text: string
  set?: string
  encounter?: string
  lines?: readonly Line[]
}

/** @brief requires 需要已有标记，unless 跳过已有标记的台词。 */
export interface Line {
  text: string
  speaker?: string
  requires?: string
  unless?: string
  set?: string
  encounter?: string
  choices?: readonly Choice[]
}

/** @brief 交互对象，满足 requires 后出现，获得 hiddenBy 标记后消失。 */
export interface NPC extends Point {
  id: string
  name: string
  lines: readonly Line[]
  requires?: string
  hiddenBy?: string
}

/** @brief 跨入触发区切换房间，可覆盖目标房间的默认出生点。 */
export interface Exit extends Rect {
  to: string
  spawn?: Point
  requires?: string
}

/** @brief bounds 限制脚底中心，默认为 768 × 432。 */
export interface Room {
  id: string
  spawn: Point
  bounds?: Rect
  solids?: readonly Rect[]
  exits?: readonly Exit[]
  npcs?: readonly NPC[]
}

/** @brief 渲染层可读的当前台词，selected 为从零开始的选项序号。 */
export interface Dialogue {
  speaker: string
  text: string
  choices: readonly Choice[]
  selected: number
}
