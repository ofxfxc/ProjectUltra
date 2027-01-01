/** @file 在分页、测量和命中测试之前合并主题与插件。绘制装饰器仍由 layers 管理。 */
import type { VisualArea, VisualEffects } from './visuals.ts'
import {
  Lifetime,
  Pipeline,
  type GameBus,
  type Projection,
  type GameScope,
  type Game,
  type NPC,
  type Actor,
  type Cutscene,
  type Dialogue,
  type Encounter,
  type SpeechFrame,
  type Transform,
} from '../engine/index.ts'
import { validateTitle, type TitleLayout, type TitleContext } from './title/layout.ts'
import type {
  EnemyPlacement,
  FormationContext,
  PartyFormationContext,
  PartyPlacement,
} from './battle/formation.ts'
import type { ViewSwitchStyle, ViewSwitchContext } from './space/switch.ts'
import type { StrikeStyle, StrikeContext } from './battle/timing.ts'
import type { ListStyle, ListRow } from './battle/entries.ts'
import { validateCard, type PartyCardStyle, type PartyCardContext } from './battle/cards.ts'
import { validateAim, type AimContext, type AimStyle } from './battle/aim.ts'
import type { TargetStyle, TargetRow } from './battle/targets.ts'
import type { TensionStyle, TensionView } from './battle/gauge.ts'
import type { Ink } from './paint.ts'
import type { InventoryCardStyle, InventoryCardContext } from './inventory-cards.ts'
import { isScore } from './sound/program.ts'
import { validateTrack, type Score } from './sound/recordings.ts'
import { tempo, type MusicScene } from './sound/music.ts'
import type { DialogueStyle } from './dialogue-layout.ts'
import { validateFieldEffects, type FieldEffects } from './effects/local-pose.ts'
import type { BubbleStyle } from './bubbles.ts'

/** @brief 以游戏实例隔离的排版规则。高优先级后执行，失败时保留前一层结果。 */
export class StyleLayer<S extends object, C extends object> {
  private readonly channels = new WeakMap<GameBus, Pipeline<S, C>>()
  private readonly name: string
  private readonly validate?: (style: S) => void
  constructor(name: string, validate?: (style: S) => void) {
    this.validate = validate
    this.name = name
  }
  /** @brief 注册变换，作用域结束时恢复原规则。传入完整样式对象，返回新对象。 */
  patch(scope: GameScope, transform: Transform<S, C>, priority = 0) {
    const bus = scope.events
    let channel = this.channels.get(bus)
    if (!channel) {
      const name = 'style.' + this.name
      channel = new Pipeline<S, C>(new Lifetime(name, bus.diagnostics), name, (style) => {
        if (!style || typeof style !== 'object' || Array.isArray(style))
          throw new TypeError('样式必须是对象')
        this.validate?.(style)
      })
      this.channels.set(bus, channel)
    }
    return channel.patch(transform, scope, priority)
  }
  /** @brief 当前游戏中是否存在活动规则。无需变换时保留原对象的身份。 */
  active(bus: GameBus) {
    return !!this.channels.get(bus)?.size
  }
  /** @brief 从同一初始样式求值，重绘和翻页不会叠加上一帧的偏移。 */
  resolve(bus: GameBus, style: S, context: C): S {
    return this.channels.get(bus)?.sample(style, context) ?? style
  }
}

function validateTension(style: TensionStyle) {
  for (const value of [
    style.width,
    style.height,
    style.x,
    style.y,
    style.enter,
    style.size,
    style.lineHeight,
  ])
    if (value !== undefined && !Number.isFinite(value)) throw new TypeError('TP 布局必须使用有限数')
  if (
    (style.labelOpacity !== undefined &&
      (!Number.isFinite(style.labelOpacity) || style.labelOpacity < 0 || style.labelOpacity > 100)) ||
    (style.flow !== undefined && !['up', 'down', 'left', 'right'].includes(style.flow)) ||
    (style.skills !== undefined && !['hidden', 'team', 'actor'].includes(style.skills)) ||
    (style.marks !== undefined &&
      (!Array.isArray(style.marks) ||
        style.marks.some(
          (m) =>
            !m ||
            !Number.isFinite(m.at) ||
            m.at < 0 ||
            m.at > 100 ||
            typeof m.id !== 'string' ||
            !m.id.trim(),
        ))) ||
    (style.ticks !== undefined &&
      (!Number.isInteger(style.ticks) || style.ticks < 0 || style.ticks > 10)) ||
    (style.meterOnly !== undefined && typeof style.meterOnly !== 'boolean') ||
    (style.labelSide !== undefined && !['auto', 'left', 'right', 'hidden'].includes(style.labelSide)) ||
    (style.digits !== undefined && !['native', 'printed', 'numeric'].includes(style.digits))
  )
    throw new RangeError('TP 刻度或侧标选项无效')
  if (
    [
      style.title,
      style.labelBack,
      style.font,
      style.fill,
      style.empty,
      style.cost,
      style.full,
      style.dark,
      style.darkFull,
      style.edge,
      style.ink,
      style.income,
      style.reserved,
      style.shortfall,
      style.reached,
      style.unreached,
    ].some((value) => value !== undefined && typeof value !== 'string')
  )
    throw new TypeError('TP 文字或颜色无效')
}

function validateTarget(style: TargetStyle) {
  if (
    (style.forecast !== undefined && !['hidden', 'focused', 'candidates'].includes(style.forecast)) ||
    (style.gainColor !== undefined && typeof style.gainColor !== 'string') ||
    (style.lossColor !== undefined && typeof style.lossColor !== 'string') ||
    (style.caption !== undefined && !['auto', 'always', 'hidden'].includes(style.caption)) ||
    (style.statusInfo !== undefined && !['hidden', 'turns', 'effects'].includes(style.statusInfo)) ||
    (style.phaseInfo !== undefined && !['hidden', 'stage', 'clock'].includes(style.phaseInfo)) ||
    (style.captionPage !== undefined &&
      (!Number.isSafeInteger(style.captionPage) || style.captionPage < 0)) ||
    [style.captionX, style.captionY, style.badgeSize, style.captionSeconds].some(
      (v) => v !== undefined && !Number.isFinite(v),
    ) ||
    (style.headings !== undefined && !['native', 'hidden'].includes(style.headings)) ||
    (style.badgesMode !== undefined &&
      !['native', 'focused', 'symbols', 'hidden'].includes(style.badgesMode))
  )
    throw new RangeError('目标名牌或状态标记的显示方式无效')
  if (style.accent !== undefined && style.accent !== false && typeof style.accent !== 'string')
    throw new TypeError('目标名渐变色无效')
  if (style.name !== undefined && typeof style.name !== 'string') throw new TypeError('目标名必须是文字')
  if (
    style.meters !== undefined &&
    (!Array.isArray(style.meters) ||
      style.meters.some(
        (m) =>
          !m?.id ||
          !Number.isFinite(m.fraction) ||
          (m.next !== undefined && (!Number.isFinite(m.next) || m.next < 0 || m.next > 1)) ||
          (m.previewNote !== undefined && typeof m.previewNote !== 'string') ||
          (m.limit !== undefined && (!Number.isFinite(m.limit) || m.limit < 0 || m.limit > 1)) ||
          (m.locked !== undefined && typeof m.locked !== 'string') ||
          typeof m.text !== 'string' ||
          typeof m.title !== 'string' ||
          typeof m.fill !== 'string' ||
          typeof m.empty !== 'string',
      ))
  )
    throw new TypeError('无效的目标读数')
  if (
    style.badges !== undefined &&
    (!Array.isArray(style.badges) ||
      style.badges.some(
        (m) =>
          !m?.id ||
          typeof m.color !== 'string' ||
          (m.width !== undefined && (!Number.isFinite(m.width) || m.width < 1)) ||
          (m.maxWidth !== undefined && (!Number.isFinite(m.maxWidth) || m.maxWidth < 1)) ||
          (m.text !== undefined && typeof m.text !== 'string') ||
          (m.detail !== undefined && typeof m.detail !== 'string') ||
          (m.duration !== undefined && typeof m.duration !== 'string') ||
          (m.glyph !== undefined &&
            (!Array.isArray(m.glyph) || m.glyph.some((s: unknown) => typeof s !== 'string'))),
      ))
  )
    throw new TypeError('无效的目标标记')
}

/** @brief 大层越大越靠前。同层按 y 升序排列，透明度不改变碰撞与可交互性。 */
export interface DepthStyle extends FieldEffects {
  plane: number
  y: number
  alpha: number
}
/** @brief 排序前的游戏对象。脚底仍使用地图坐标，视觉深度可以独立于脚底。 */
export type DepthContext = { game: Game; time: number } & (
  | { kind: 'npc'; npc: NPC }
  | { kind: 'walker'; index: number; actor: Actor }
  | { kind: 'prop'; id?: string }
)

/** @brief 只调整演员的表现，不修改队伍、足迹和碰撞。camera 在平面图中为空。 */
export interface WalkerContext {
  game: Game
  time: number
  index: number
  camera?: Projection
}

/** @brief 按组件、游戏和作用域组合样式。可在逻辑事件中安装，独立撤下。 */
export const styles = {
  visuals: new StyleLayer<VisualEffects, { area: VisualArea }>('visuals', (v) => {
    if (typeof v.reduceMotion !== 'boolean' || typeof v.reduceFlashes !== 'boolean')
      throw new TypeError('视觉效果需要两个布尔值')
  }),
  title: new StyleLayer<TitleLayout, TitleContext>('title', validateTitle),
  viewSwitch: new StyleLayer<ViewSwitchStyle, ViewSwitchContext>('viewSwitch', (s) => {
    if (![s.x, s.y, s.w, s.h].every(Number.isFinite) || s.w <= 0 || s.h <= 0)
      throw new RangeError('视角按钮需要有效的屏幕矩形')
  }),
  walker: new StyleLayer<Actor, WalkerContext>('walker', (a) => {
    if (
      ![a.x, a.y, a.walk].every(Number.isFinite) ||
      !['up', 'down', 'left', 'right'].includes(a.dir) ||
      (a.running !== undefined && typeof a.running !== 'boolean')
    )
      throw RangeError('队员画面位置、姿势或步态无效')
  }),
  depth: new StyleLayer<DepthStyle, DepthContext>('depth', (s) => {
    if (![s.plane, s.y, s.alpha].every(Number.isFinite) || s.alpha < 0 || s.alpha > 1)
      throw RangeError('地图图层或透明度无效')
    if (s.pose !== undefined || s.marks !== undefined) validateFieldEffects(s)
  }),
  /** @brief 在播放前按场景编号解析过场。每次进入都应返回一个独立时钟。 */
  scene: new StyleLayer<
    { create?: (id: string, game: Game) => Cutscene<Ink> | undefined },
    { id: string; game: Game }
  >('scene', (s) => {
    if (s.create !== undefined && typeof s.create !== 'function') throw new TypeError('无效的场景工厂')
  }),
  /** @brief 在主题选曲之后按玩家实例、场景和战斗修改配乐。避免在每步创建或解码音频。 */
  score: new StyleLayer<{ track: Score }, { game: Game; battle?: Encounter; scene: MusicScene }>(
    'score',
    ({ track }) => {
      if (typeof track === 'string') {
        if (track !== 'off' && !Object.hasOwn(tempo, track)) throw new RangeError('未知曲目')
      } else if (!isScore(track)) validateTrack(track)
    },
  ),
  bagCard: new StyleLayer<InventoryCardStyle, InventoryCardContext>('bagCard', (s) => {
    if (
      ![s.x, s.y, s.w, s.h].every(Number.isFinite) ||
      s.w <= 0 ||
      s.h <= 0 ||
      typeof s.color !== 'string' ||
      typeof s.name !== 'string'
    )
      throw new RangeError('背包队员卡的尺寸、名称或颜色无效')
  }),
  party: new StyleLayer<PartyPlacement, PartyFormationContext>('party', (p) => {
    if (![p.x, p.y, p.scale].every(Number.isFinite) || p.scale <= 0)
      throw new RangeError('队员站位或缩放无效')
  }),
  formation: new StyleLayer<EnemyPlacement, FormationContext>('formation', (p) => {
    if (
      ![p.x, p.y, p.scale, p.clearance ?? 0, p.reflow ?? 0].every(Number.isFinite) ||
      p.scale <= 0 ||
      (p.clearance ?? 0) < 0 ||
      (p.reflow ?? 0) < 0 ||
      (p.extent !== undefined &&
        (!p.extent ||
          ![p.extent.x, p.extent.y, p.extent.w, p.extent.h].every(Number.isFinite) ||
          p.extent.w <= 0 ||
          p.extent.h <= 0))
    )
      throw new RangeError('敌方站位或缩放无效')
  }),
  strike: new StyleLayer<StrikeStyle, StrikeContext>('strike', (s) => {
    if (
      [s.x, s.y, s.width, s.height, s.goal, s.size].some(
        (v) => v !== undefined && !Number.isFinite(v),
      ) ||
      (s.goal ?? 0) < 0 ||
      (s.goal ?? 0) > 1 ||
      (s.height ?? 26) < 12 ||
      (s.width ?? 634) < 40 ||
      (s.size ?? 22) < 1
    )
      throw new RangeError('判定条位置、尺寸或靶心无效')
    if (
      (s.reverse !== undefined && typeof s.reverse !== 'boolean') ||
      [s.color, s.empty, s.muted, s.perfect, s.edge, s.hint, s.font, s.name].some(
        (v) => v !== undefined && typeof v !== 'string',
      )
    )
      throw new TypeError('判定条方向、文字或颜色无效')
  }),
  list: new StyleLayer<ListStyle, ListRow>('list', (s) => {
    if (
      (s.helpers !== undefined && !['faces', 'marks', 'hidden'].includes(s.helpers)) ||
      (s.prices !== undefined && !['line', 'hint', 'both', 'hidden'].includes(s.prices)) ||
      (s.hintPage !== undefined && (!Number.isSafeInteger(s.hintPage) || s.hintPage < 0)) ||
      (s.hintSeconds !== undefined && !(s.hintSeconds > 0 && Number.isFinite(s.hintSeconds))) ||
      [s.size, s.hintSize, s.lineHeight, s.priceSize].some(
        (x) => x !== undefined && !Number.isFinite(x),
      ) ||
      [s.font, s.color, s.selected, s.muted, s.price, s.divider, s.warning].some(
        (x) => x !== undefined && typeof x !== 'string',
      )
    )
      throw new RangeError('无效的子菜单样式')
  }),
  card: new StyleLayer<PartyCardStyle, PartyCardContext>('card', validateCard),
  aim: new StyleLayer<AimStyle, AimContext>('aim', validateAim),
  target: new StyleLayer<TargetStyle, TargetRow>('target', validateTarget),
  gauge: new StyleLayer<TensionStyle, Pick<TensionView, 'battle' | 'time' | 'readout'>>(
    'gauge',
    validateTension,
  ),
  bubble: new StyleLayer<BubbleStyle, { battle: Encounter; line: SpeechFrame }>('bubble'),
  dialogue: new StyleLayer<DialogueStyle, { game: Game; line: Dialogue }>('dialogue'),
}
