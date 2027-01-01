/** @file 商店交互由行、货架、话题与外观组成。玩法插件可以独立替换其中任一层。 */
import type { Game, Exchange, StoreSelection, Text, Rect, Letter, Activity } from '../../engine/index.ts'
import type { Cue } from '../audio.ts'
import type { Ink } from '../paint.ts'

/** @brief 可按剧情进度生成台词，正文支持地图对白的速度、颜色、表情和停顿标记。 */
export interface StoreTopic {
  id: string
  label: Text
  lines: readonly Text[] | ((game: Game) => readonly Text[])
  visible?: (game: Game) => boolean
  read?: (game: Game) => boolean
  voice?: number
  /** @brief 在玩家确认读完最后一页之后执行，适合写入进度。 */
  heard?: (game: Game) => void
}
/** @brief 一次可重复使用的加工服务，与地图逻辑和背包共用资源结算。 */
export interface StoreRecipe {
  id: string
  label: Text
  hint?: Text
  trade: Exchange | ((game: Game) => Exchange)
  /** @brief 只有真正完成整笔交换才执行。 */
  done?: (game: Game) => void
  visible?: (game: Game) => boolean
}
/** @brief 自定义行可嵌入新分页、临时活动和带回调的店主对白。 */
export interface StoreActions {
  readonly game: Game
  readonly activity: Activity
  open(page: string): void
  say(lines: readonly Text[], heard?: (game: Game) => void, voice?: number): void
  notice(text: Text): void
  leave(): void
}
/** @brief key 在本页内唯一。confirm 存在时先展示问题，token 标识同一组条件。 */
export interface StoreRow {
  key: string
  label: Text
  meta?: Text
  detail?: Text
  blocked?: Text
  stock?: number
  confirm?: { question: Text; token: string }
  select: (actions: StoreActions) => boolean | void
}
/** @brief 所有页面包括作者添加的页面，都按相同规则检查当前选择。 */
export interface StoreRules {
  greeting?: Text
  topics?: readonly StoreTopic[]
  recipes?: readonly StoreRecipe[]
  storage?: boolean
  voice?: number
  speed?: number
  /** @brief 纯函数。可重排行、调整说明、隐藏原有动作或从头定义新页。 */
  rows?: (game: Game, page: string, rows: readonly StoreRow[]) => readonly StoreRow[]
}
/** @brief 画笔与输入共用命中矩形。scene 是上半部的店铺画面。 */
export interface StoreLayout {
  scene: Rect
  list: Rect
  info: Rect
  back: Rect
  previous: Rect
  next: Rect
  rows: readonly Rect[]
  body: Rect
  yes: Rect
  no: Rect
  more: Rect
}
/** @brief 当前页渲染快照。index 为全局行号，first 为本屏第一行。 */
export interface StoreView {
  game: Game
  id: string
  time: number
  page: string
  title: string
  rows: readonly StoreRow[]
  index: number
  first: number
  layout: StoreLayout
  /** @brief 模式包括列表、检查清单、口头对白和确认。 */
  mode: 'list' | 'detail' | 'talk' | 'confirm'
  selection?: StoreSelection
  yes: boolean
  letters: readonly Letter[]
  shown: number
  speaking: boolean
  face?: string
  complete: boolean
  part: number
  parts: number
  notice?: string
}
/** @brief 默认店面可整幅替换，也可只画场景。分辨率为 768×432。 */
export interface StorefrontOptions extends StoreRules {
  scene?: (c: Ink, view: StoreView) => void
  draw?: (c: Ink, view: StoreView, paint: () => void) => void
  layout?: (game: Game, page: string) => StoreLayout
  font?: string
  size?: number
  /** @brief 默认把空行分隔的短段完整放在同一页，关闭后可以跨页续读。 */
  keepParagraphs?: boolean
  sound?: (cue: Cue, voice?: number) => void
  /** @brief 自定义宿主可提供实际字体测量函数。 */
  measure?: (value: string, font: string) => number
}
