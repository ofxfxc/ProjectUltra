/** @file 可组合的表现层。逻辑事件推进状态，绘制装饰器只读取状态，重绘不会派发游戏事件。 */
import type {
  Projection,
  WorldCamera,
  Actor,
  Arena,
  Bullet,
  Dialogue,
  Encounter,
  EnemyPose,
  Game,
  GameBus,
  GameScope,
  MenuButton,
  NPC,
  Particle,
  Point,
  Cancel,
} from '../engine/index.ts'
import type { TitleView, TitleRowView } from './title/layout.ts'
import type { BackdropView } from './battle/backdrop.ts'
import type { PixelStage } from './space/stage.ts'
import type { PixelTexture } from './space/billboard.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import type { InventoryCardView } from './inventory-cards.ts'
import type { ActorMarkView } from './effects/marks.ts'
import type { ActionPose } from './effects/windup.ts'
import type { PartyPose } from './battle.ts'
import type { SceneTrackView } from './storyboard.ts'
import type { StrikeView } from './battle/timing.ts'
import type { DescriptionView } from './battle/description.ts'
import type { ListView, HelperView } from './battle/entries.ts'
import type { ViewSwitchPanel } from './space/switch.ts'
import type { TargetCaptionView } from './battle/target-caption.ts'
import type { GuideView } from './guide/paint.ts'
import type { TargetBadgeView } from './battle/badges.ts'
import type { PartyCardView } from './battle/cards.ts'
import type { AimView } from './battle/aim.ts'
import type { TargetView, TargetStatView } from './battle/targets.ts'
import type { HealthNumberView } from './battle/numbers.ts'
import type { TensionMarkView } from './battle/gauge-marks.ts'
import type { TensionView, TensionPart } from './battle/gauge.ts'
import type { BubbleView } from './bubbles.ts'
import type { Ink } from './paint.ts'

/** @brief 调用 next() 绘制下一层。可以在前后绘制、设置变换，或省略 next 完全接管。 */
export type Painter<T> = (view: Readonly<T>, next: () => void) => void
type Pass<T> = { paint: Painter<T>; priority: number; scope: GameScope; remove: Cancel; active: boolean }

/** @brief 一类可装饰的绘图组件。注册按事件总线实例隔离，作用域释放时撤销。 */
export class PaintLayer<T extends { c: Ink }> {
  private readonly stacks = new WeakMap<GameBus, Pass<T>[]>()
  readonly name: string
  constructor(name: string) {
    this.name = name
  }
  /** @brief 高优先级在最外层，同优先级先注册的在外层。 */
  wrap(scope: GameScope, paint: Painter<T>, priority = 0): Cancel {
    if (!Number.isFinite(priority) || typeof paint !== 'function') throw new TypeError('无效绘制装饰器')
    if (scope.disposed) return () => {}
    const events = scope.events
    const pass: Pass<T> = { scope, paint, priority, active: true, remove: () => {} }
    const list = [...(this.stacks.get(events) ?? []), pass].sort((a, b) => b.priority - a.priority)
    this.stacks.set(events, list)
    pass.remove = scope.own(() => {
      pass.active = false
      const rest = this.stacks.get(events)?.filter((p) => p !== pass)
      if (rest?.length) this.stacks.set(events, rest)
      else this.stacks.delete(events)
    })
    return pass.remove
  }

  /** @brief 大量弹体走批绘时可据此避免构造每个视图。 */
  active(events: GameBus) {
    return this.stacks.has(events)
  }

  /** @brief 指定作用域是此画层的唯一画笔。叠加插件或轨道时会立刻失效。 */
  sole(scope: GameScope) {
    const list = this.stacks.get(scope.events)
    return !!list && list.length === 1 && list[0].scope === scope && list[0].active
  }

  /** @brief 在当前画布栈上绘制。失效的自定义层自动注销，默认内容最多补画一次。 */
  draw(events: GameBus, view: T, base: () => void) {
    const passes = this.stacks.get(events)
    if (!passes) return base()
    const c = view.c
    const render = (index: number): void => {
      const pass = passes[index]
      if (!pass) return base()
      if (!pass.active) return render(index + 1)
      let entered = false,
        closed = false,
        failed = false,
        downstream = false
      const next = () => {
        if (closed) throw new Error('绘图回调只能同步使用')
        entered = true
        try {
          render(index + 1)
        } catch (error) {
          downstream = true
          throw error
        }
      }
      c.save()
      try {
        synchronous(pass.paint(view, next))
      } catch (error) {
        if (downstream) throw error
        pass.remove()
        events.diagnostics.fault('paint', this.name, error, pass.scope.owner, events.current)
        failed = true
      } finally {
        closed = true
        c.restore()
      }
      if (failed && !entered) render(index + 1)
    }
    render(0)
  }
}

/** @brief 宿主地图视图。底图、过场、对白、物品栏和角色使用同一个游戏实例。 */
export type WorldView = { c: Ink; game: Game; time: number }
/** @brief 同一帧的地图投影。地板使用地图坐标，远景使用屏幕坐标。 */
export type ProjectedView = WorldView & { camera: Projection; view: WorldCamera }
/** @brief 在墙体和几何阶段用 stage 画三维对象。floor 是已捕获的地面纹理。 */
export type ReliefView = ProjectedView & { stage: PixelStage; floor: PixelTexture }
/** @brief 战斗视图。time 只供表现使用，逻辑时刻请读 battle.elapsed 或 arena.time。 */
export type BattleView = { c: Ink; battle: Encounter; time: number }
/** @brief 弹幕局部空间。frame 在旋转之前，其余层已应用当前旋转。 */
export type BoardView = { c: Ink; arena: Arena; time: number }

/**
 * @brief 原画层。替换贴图时保留受击位移、阴影、护盾、命中闪光和文字。
 * @details 队员 x/y 为脚底，portrait 和 enemy 的原点在图形中心。trail 是出招残影。
 * card 和 bag 已裁切到各自面板的安全区域，适合单独指定头像。
 */
export type SpriteView = Point &
  (
    | (BattleView & {
        place: 'party' | 'trail' | 'card'
        index: number
        pose: PartyPose
        action?: ActionPose
      })
    | (BattleView & { place: 'enemy'; index: number; pose: EnemyPose })
    | (WorldView & { place: 'bag'; index: number; pose: PartyPose })
    | (WorldView & {
        place: 'portrait'
        key: string
        line: Dialogue
        speaking: boolean
        expression?: string
      })
  )

/** @brief 默认渲染器的可替换组件。world 和 battle 包住完整画面，npc、walker 位于地图相机内，enemy 位于局部原点。 */
export const layers = {
  title: new PaintLayer<TitleView>('title'),
  titleArt: new PaintLayer<TitleView>('titleArt'),
  titleRow: new PaintLayer<TitleRowView>('titleRow'),
  actorMark: new PaintLayer<ActorMarkView>('actorMark'),
  sceneTrack: new PaintLayer<SceneTrackView>('sceneTrack'),
  world: new PaintLayer<WorldView>('world'),
  map: new PaintLayer<WorldView>('map'),
  horizon: new PaintLayer<ProjectedView>('horizon'),
  terrain: new PaintLayer<ProjectedView>('terrain'),
  relief: new PaintLayer<ReliefView>('relief'),
  viewSwitch: new PaintLayer<ViewSwitchPanel>('viewSwitch'),
  sprite: new PaintLayer<SpriteView>('sprite'),
  npc: new PaintLayer<WorldView & { npc: NPC }>('npc'),
  walker: new PaintLayer<WorldView & { actor: Actor; index: number }>('walker'),
  scene: new PaintLayer<WorldView>('scene'),
  dialogue: new PaintLayer<WorldView & { line: Dialogue }>('dialogue'),
  inventory: new PaintLayer<WorldView>('inventory'),
  bagCard: new PaintLayer<InventoryCardView>('bagCard'),
  battle: new PaintLayer<BattleView>('battle'),
  background: new PaintLayer<BattleView>('background'),
  backdrop: new PaintLayer<BackdropView>('backdrop'),
  strike: new PaintLayer<StrikeView>('strike'),
  target: new PaintLayer<TargetView>('target'),
  guide: new PaintLayer<GuideView>('guide'),
  targetCaption: new PaintLayer<TargetCaptionView>('targetCaption'),
  badge: new PaintLayer<TargetBadgeView>('badge'),
  stat: new PaintLayer<TargetStatView>('stat'),
  gauge: new PaintLayer<TensionView>('gauge'),
  gaugeFill: new PaintLayer<TensionPart>('gaugeFill'),
  gaugeMark: new PaintLayer<TensionMarkView>('gaugeMark'),
  gaugeLabel: new PaintLayer<TensionPart>('gaugeLabel'),
  party: new PaintLayer<
    BattleView & Point & { index: number; scale: number; pose: PartyPose; action?: ActionPose }
  >('party'),
  enemy: new PaintLayer<BattleView & Point & { index: number; pose: EnemyPose; scale: number }>('enemy'),
  aim: new PaintLayer<AimView>('aim'),
  label: new PaintLayer<BattleView & Point & { index: number; pose: EnemyPose; visible: boolean }>(
    'label',
  ),
  number: new PaintLayer<HealthNumberView>('number'),
  impact: new PaintLayer<BattleView & { heroes: readonly Point[]; foes: readonly Point[] }>('impact'),
  bubble: new PaintLayer<BubbleView & { c: Ink }>('bubble'),
  card: new PaintLayer<PartyCardView>('card'),
  life: new PaintLayer<PartyCardView>('life'),
  commands: new PaintLayer<BattleView>('commands'),
  entry: new PaintLayer<ListView>('entry'),
  helper: new PaintLayer<HelperView>('helper'),
  description: new PaintLayer<DescriptionView>('description'),
  button: new PaintLayer<BattleView & { button: MenuButton }>('button'),
  cursor: new PaintLayer<BattleView & { button: MenuButton }>('cursor'),
  arena: new PaintLayer<BoardView>('arena'),
  border: new PaintLayer<BoardView & { edge: string }>('border'),
  field: new PaintLayer<BoardView>('field'),
  particle: new PaintLayer<{ c: Ink; particle: Particle; progress: number }>('particle'),
  projectile: new PaintLayer<BoardView & { bullet: Bullet }>('projectile'),
  graze: new PaintLayer<BoardView>('graze'),
  soul: new PaintLayer<BoardView>('soul'),
}
