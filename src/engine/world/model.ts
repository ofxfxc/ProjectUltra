/** @file 与绘图、按键来源和存档介质无关的探索数据。 */
import type { StoryAction, StoryFacts } from './events.ts'
import type { SaveValue } from '../events/memory.ts'
import type { Resolution } from '../combat.ts'
import type { Reward } from '../campaign.ts'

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
  /** @brief 自上次停步起实际步行的逻辑像素。未提供时按秒播放动画。 */
  walkPixels?: number
  /** @brief 自上次停步起实际奔跑的逻辑像素。切换走跑不会重置。 */
  runPixels?: number
  /** @brief 由该角色当前所在的历史路段决定。 */
  running?: boolean
}

/** @brief 行走历史中的一个拐点，朝向和速度随队伍逐一传递。 */
export interface Footprint extends Point {
  dir?: Direction
  running?: boolean
}

/** @brief 队形配置。提供 delay 时按移动时间采样，否则使用固定距离。 */
export interface FollowRules {
  /** @brief 出生时尝试在队长身后排队，空间不足时沿墙折返。 */
  formation?: 'line' | 'stack'
  spacing?: number
  delay?: number
}

/** @brief 剧情变量区间，包含两端，未设置的变量视为零。 */
export type Condition =
  | { variable: string; min?: number; max?: number }
  | { flag: string }
  | { test: (facts: StoryFacts) => boolean }
  | { all: readonly Condition[] }
  | { any: readonly Condition[] }
  | { not: Condition }

/** @brief 选项、剧本和地图共用的可见性条件，按与关系计算。 */
export interface Gate {
  requires?: string
  unless?: string
  when?: Condition
}

/** @brief 遭遇结局。混合队伍可以同时有冻结与安抚，spared 只在全体和平离场时成立。 */
export interface Verdict {
  spared: boolean
  /** @brief 按出场顺序列出有明确结局的实例。替补和召唤者沿用各自的 id，不含单纯退场的实例。 */
  readonly members?: readonly Readonly<{ id: string; index: number; outcome: Resolution }>[]
  frozen?: boolean
  pacified?: boolean
}

/** @brief 台词和选项共用的事件，遭遇获胜或关闭商店后才提交。 */
export interface Event {
  /** @brief 提交时触发的开放事件，data 只携带可序列化的参数。 */
  emit?: `user:${string}`
  data?: SaveValue
  /** @brief TypeScript 剧本可直接编写同步动作。 */
  run?: (action: StoryAction) => void
  set?: string
  clear?: string
  encounter?: string
  shop?: string
  reward?: Reward
  add?: Readonly<Record<string, number>>
  onSpare?: string
  onDefeat?: string
  onFreeze?: string
  onPacify?: string
}

/** @brief 选项可插入子对话，结束后接回主线。 */
export interface Choice extends Event, Gate {
  text: string
  lines?: readonly Line[]
}

/** @brief 交给宿主渲染的头像键、语音与打字速度。 */
export interface Presentation {
  voice?: number
  portrait?: string
  /** @brief 台词前的可跳过演出，交给播放器主题解析。 */
  scene?: string
  /** @brief 由宿主或插件解释的排版标识。不需要渲染器即可保存或继续对话。 */
  layout?: string
  speed?: number
}

/** @brief requires 需要已有标记，unless 跳过已有标记的台词。 */
export interface Line extends Event, Presentation, Gate {
  text: string
  /** @brief 自动执行无选项的事件或直接进入遭遇，text 可置空。 */
  auto?: boolean
  speaker?: string
  choices?: readonly Choice[]
}

/** @brief 发现、追击、搜索与脱离参数。时间为秒，速度为像素/秒。 */
export interface Pursuit {
  /** @brief 没有设置 NPC.touch 时是否使用默认的 22 像素接触。关掉后可以只追随、按键交谈。 */
  contact?: boolean
  /** @brief 警戒半径，墙体会遮挡视线。 */
  radius: number
  /** @brief 视野的总角度，以朝向为中心，默认 360。 */
  fov?: number
  /** @brief 发现目标后的感叹号停顿，默认 0.36 秒。 */
  alert?: number
  /** @brief 奔跑时的目标速度，默认 160。 */
  speed?: number
  /** @brief 从巡逻速度起步的加速度，省略时立即全速。 */
  acceleration?: number
  /** @brief 失去视线后去最后看见的位置寻找多久。 */
  memory?: number
  /** @brief 退回地图后不再次发起追逐的时间。 */
  grace?: number
}

/** @brief NPC 移动路线。首尾自动连接到出生点。仅配置 chase 时原地守望。 */
export interface Patrol {
  facing?: Direction
  /** @brief 交谈时角色的外观朝向。默认保持当前方向，不改变警戒视野和行程。 */
  talk?: 'hero' | 'keep' | Direction
  waypoints?: readonly Point[]
  speed?: number
  pause?: number
  chase?: Pursuit
}

/** @brief 手动交互规则。优先级高的对象优先，同级选最近；提示偏移从脚底起算，向右、向下为正。 */
export interface Interaction {
  /** @brief 默认 68 像素。设为 0 时只接受脚底重合。 */
  reach?: number
  priority?: number
  /** @brief 显式设为 true 时，没有台词的物件也可通过按键触发交互。 */
  enabled?: boolean
  promptX?: number
  promptY?: number
}

/** @brief 交互对象。touch 为进入时自动触发的半径，passable 表示可穿过。 */
export interface NPC extends Point, Gate {
  id: string
  /** @brief 实例的模板、分类标签与自定义数据。动态对象通过 World.place 更新。 */
  prefab?: string
  tags?: readonly string[]
  data?: SaveValue
  name: string
  lines: readonly Line[]
  hiddenBy?: string
  /** @brief 仅在跨入矩形时执行的事件。此类对象不占据碰撞格，也不响应手动交互。 */
  zone?: Rect
  patrol?: Patrol
  interaction?: Interaction
  /** @brief 相对脚底的交互中心。按键、接触和视线检测共享，不移动图像和实体占地。 */
  useOffset?: Point
  touch?: number
  passable?: boolean
  /** @brief 相对脚底原点的实体占地。默认左上角 (-9,-6)，宽 18 高 12。触发区和可穿过物件不挡路。 */
  body?: Rect
}

/** @brief 跨入触发区切换房间，可覆盖目标房间的默认出生点。 */
export interface Exit extends Rect, Gate {
  to: string
  facing?: Direction
  spawn?: Point
}

/** @brief bounds 限制脚底中心，默认为 768 × 432。 */
export interface Room {
  /** @brief 可修改、随存档持久化的逻辑格子层。 */
  tiles?: readonly import('../tiles/surface.ts').TilePlane[]
  id: string
  facing?: Direction
  follow?: FollowRules
  spawn: Point
  bounds?: Rect
  /** @brief 条件为真时才阻挡移动和视线，可实现门、开关和穿梭机关。 */
  solids?: readonly (Rect & Gate & { id?: string })[]
  exits?: readonly Exit[]
  npcs?: readonly NPC[]
}

/** @brief 渲染层可读的当前台词，selected 为从零开始的选项序号。 */
export interface Dialogue extends Presentation {
  speaker: string
  text: string
  choices: readonly Choice[]
  selected: number
}
