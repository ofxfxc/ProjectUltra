import { synchronous } from './events/diagnostics.ts'
/** @file 与 Canvas 和键位无关的列表菜单契约。 */
import type { Game } from './game.ts'
import type { GameScope } from './events/game-events.ts'
import type { Text } from './i18n.ts'
import { Pipeline } from './events/pipeline.ts'

/** @brief 项目与插件的页面使用 user: 前缀，可任意嵌套。 */
export type PanelPage =
  | 'shop'
  | 'bag'
  | 'gear'
  | 'target'
  | 'buy'
  | 'sell'
  | 'recruits'
  | 'slot'
  | `user:${string}`

/** @brief 一次求值的页面状态。item 在目标页表示道具，槽位页表示装备。 */
export interface PanelContext {
  readonly game: Game
  readonly page: PanelPage
  readonly hero: number
  readonly item: number
}

/** @brief 仅在选择回调中生效的页面导航。回到上层时按稳定键找回原位置。 */
export interface PanelControls extends PanelContext {
  /** @brief 调节命令收到 -1 或 1。普通确认不带此字段。 */
  readonly step?: -1 | 1
  /** @brief 可在首次打开时按键定位，避免短暂聚焦错误的行。 */
  open: (page: `user:${string}`, key?: string) => void
  close: () => void
  back: () => void
  notice: (text: Text) => void
}

/** @brief 一条菜单操作。muted 仅改变颜色，disabled 同时阻止按键与点击提交。 */
export interface PanelEntry {
  readonly key: string
  readonly label: Text
  /** @brief 物品数量。独立保留排版宽度，长标题不会把件数挤掉。 */
  readonly quantity?: number
  /** @brief 关联队伍的稳定下标。重排或翻页时，左侧队员卡跟随此人。 */
  readonly member?: number
  /** @brief 允许支持调节的宿主向该行发送增减步长。默认行只处理确认。 */
  readonly adjustable?: boolean
  readonly meta?: Text
  readonly hint?: Text
  readonly muted?: boolean
  readonly disabled?: boolean
  readonly accept: (navigation: PanelControls) => void
}

/** @brief 页面标题与稳定键列表。无操作时仍可用返回键退出。 */
export interface Panel {
  readonly title: Text
  readonly items: readonly PanelEntry[]
}

/** @brief 当前聚焦或确认的操作。key 是事件目标，下标从零开始。 */
export interface PanelSelection extends PanelContext {
  /** @brief 请求或提交时的调节方向。焦点与普通确认均不带方向。 */
  readonly step?: -1 | 1
  readonly index: number
  readonly entry: PanelEntry
}

/** @brief 切换地图菜单页签前的请求。page 和 hero 是出发点，可修改 to 与 member。 */
export interface PanelTab extends PanelContext {
  to: 'bag' | 'gear' | 'recruits'
  member: number
}

/** @brief 寄存界面当前选中项。item 为物品目录下标，side 指出本次从哪一栏取出。 */
export interface StorageSelection {
  readonly game: Game
  readonly id: string
  readonly side: 'pocket' | 'storage' | 'pending'
  readonly item: number
  readonly count: number
}

/** @brief 店主界面的选中项。page 和 key 描述稳定路径，stock 保留原始货架下标。 */
export interface StoreSelection {
  readonly game: Game
  readonly id: string
  readonly page: string
  readonly key: string
  readonly stock?: number
}

/** @brief open / close 以页面为目标。before 可取消。after 表示回调执行完成，具体资源是否支付见 campaign:after。 */
export interface PanelEvents {
  /** @brief 店主选单的焦点变化。target 为行键。 */
  'store:focus': StoreSelection
  /** @brief 点选、打开确认框或正式执行之前。可取消，执行时复查行键与成交条件。 */
  'store:before': StoreSelection & { readonly stage: 'choose' | 'ask' | 'commit' }
  /** @brief 菜单动作完成或被拒绝。stage 为 ask 时只代表确认框是否打开。 */
  'store:result': StoreSelection & {
    readonly stage: 'choose' | 'ask' | 'commit'
    readonly success: boolean
  }
  /** @brief 显示店主的下一句台词前，允许改写文本、速度和声线。 */
  'store:line': StoreSelection & { readonly index: number; text: Text; voice: number; speed: number }
  /** @brief 最后一句话读完。中途退出不触发。 */
  'store:heard': StoreSelection
  /** @brief 光标换到新的物品或来源栏。target 为物品下标的十进制文本。 */
  'storage:focus': StorageSelection
  /** @brief 玩家要求存取或补领，允许取消或更改件数。最终交易仍经 campaign:before。 */
  'storage:before': StorageSelection & { amount: number }
  /** @brief 一次界面操作已结束，success 表示交易已入账。 */
  'storage:result': StorageSelection & { amount: number; success: boolean }

  /** @brief 装备、背包和招募页签切换前。可取消或重定向到另一队员。 */
  'panel:tab': PanelTab
  /** @brief 探索面板或子页已打开。 */
  'panel:open': PanelContext
  /** @brief 离开当前面板，可能即将进入其他页面。 */
  'panel:close': PanelContext
  /** @brief 探索菜单光标选中一行。 */
  'panel:focus': PanelSelection
  /** @brief 选项执行前。可拦截本次按键，修改列表后按键名复查。 */
  'panel:before': PanelSelection
  /** @brief 所选面板动作已经执行。 */
  'panel:after': PanelSelection
}

function validText(t: Text) {
  return typeof t === 'string' || (t && typeof t.key === 'string')
}

/** @internal 拒绝无键、撞键或不可执行的变换结果。失败时保留上一层。 */
export function panelPipeline(owner: GameScope) {
  return new Pipeline<Panel, PanelContext>(owner, 'panel', validatePanel)
}

/** @internal 每层共用相同的验证，避免插件产生重复键或无效的导航。 */
export function validatePanel(panel: Panel) {
  if (!panel || !validText(panel.title) || !Array.isArray(panel.items)) throw new TypeError('无效的页面')
  const seen = new Set<string>()
  for (const entry of panel.items) {
    if (
      !entry ||
      typeof entry.key !== 'string' ||
      !entry.key ||
      seen.has(entry.key) ||
      !validText(entry.label) ||
      (entry.quantity !== undefined && (!Number.isSafeInteger(entry.quantity) || entry.quantity < 0)) ||
      (entry.member !== undefined && (!Number.isSafeInteger(entry.member) || entry.member < 0)) ||
      (entry.adjustable !== undefined && typeof entry.adjustable !== 'boolean') ||
      (entry.meta !== undefined && !validText(entry.meta)) ||
      (entry.hint !== undefined && !validText(entry.hint)) ||
      typeof entry.accept !== 'function'
    )
      throw new TypeError('无效或重复的菜单项 ' + (entry?.key ?? '?'))
    seen.add(entry.key)
  }
}

/** @internal 面板选择只在当前同步回调内持有导航权。异常和异步返回进入所属实例的诊断表。 */
export function invokeEntry(
  selected: PanelSelection,
  active: () => boolean,
  navigation: Pick<PanelControls, 'open' | 'back' | 'close' | 'notice'>,
) {
  const { game, page, hero, item, entry } = selected
  let accepting = true
  const check = () => {
    if (!accepting || !active()) throw new Error('页面导航只在本次确认回调内有效')
  }
  const controls: PanelControls = {
    ...(selected.step && { step: selected.step }),
    game,
    page,
    hero,
    item,
    open(to, key) {
      check()
      if (typeof to !== 'string' || !/^user:.+/.test(to))
        throw new TypeError('自定义页面须以 user: 开头')
      navigation.open(to, key)
    },
    close() {
      check()
      navigation.close()
    },
    back() {
      check()
      navigation.back()
    },
    notice(text) {
      check()
      navigation.notice(text)
    },
  }
  try {
    synchronous(entry.accept(controls))
    accepting = false
    game.events.emit('panel:after', selected, entry.key)
    return true
  } catch (error) {
    game.diagnostics.fault('panel', 'accept', error, entry.key, game.events.current)
    return false
  } finally {
    accepting = false
  }
}
