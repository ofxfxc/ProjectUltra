/** @file 弹幕的公开数据契约。距离以逻辑像素计，角度用弧度，时长用秒。 */
import type { BounceRules } from './bounce.ts'
import type { Transform } from '../events/pipeline.ts'
import type { SoulMotion, ArenaInput } from './motion.ts'
import type { Arena } from '../arena.ts'

/** @brief 灵魂中心、弹心或指针的坐标。 */
export type Point = { x: number; y: number }

/** @brief 旋转前的战斗框内边界。 */
export type Box = Readonly<{ left: number; right: number; top: number; bottom: number }>

/** @brief 物理步开始时执行。首次调用时 arena.time 为零。 */
export type Pattern = (arena: Arena, dt: number) => void

/** @brief 发射来源。子弹脚本与分裂弹默认继承原始索引和目标。 */
export interface Emitter {
  source?: number
  target?: number | 'all'
  /** @brief 作者的来源标记，例如谱面格子或发射器 ID。分裂弹与接触记录继承此值，可显式覆盖。 */
  trace?: string
}

/** @brief 判定规则。moving 只伤害正在移动的灵魂，still 只伤害静止灵魂。 */
export type HitRule = 'always' | 'moving' | 'still' | 'heal' | 'tp' | 'decoration'

/** @brief 不指定形状时使用半径为 radius 的圆。胶囊 length 是两端圆心距离。 */
export type HitShape =
  | { type: 'capsule'; length: number }
  | { type: 'rect'; width: number; height: number }

/** @brief 波次发射参数。运动、碰撞、绘制键与事件互相独立。 */
export type Shot = Point &
  Emitter & {
    /** @brief 可被射击破坏的耐久。普通子弹消耗 1，蓄力弹消耗 4。 */
    durability?: number
    /** @brief 冲刺时可以击碎或弹反的障碍。 */
    dash?: 'break' | 'parry' | 'bounce'
    /** @brief 仅在离地高度属于闭区间时触发。未配置则在所有高度生效。 */
    altitude?: readonly [min: number, max: number]
    /** @brief 举盾所需连续抵挡次数，false 表示不可格挡。 */
    blocks?: number | false
    /** @brief 使用光圈持续照射多少秒可以净化。 */
    exposure?: number
    dx: number
    dy: number
    ax?: number
    ay?: number
    radius?: number
    damage?: number
    /** @brief 拾取或主动防御成功时的固定 TP，可设为 0 让玩家另行拾取。省略时按机制结算。 */
    reward?: number
    kind?: string
    /** @brief 可选的画笔名。只覆盖定向画笔的查询键，保留原 kind 对应的默认图形与颜色。 */
    brush?: string
    shape?: HitShape
    /** @brief 形状初始朝向。局部 x 轴从向右开始，正值顺时针。 */
    angle?: number
    spin?: number
    /** @brief 飞行转向角速度，与外观自转相互独立。 */
    turn?: number
    /** @brief 预警期内可见且移动，不触发碰撞。lifetime 从发射时开始计。 */
    warning?: number
    lifetime?: number
    rule?: HitRule
    /** @brief 接触后是否保留，例如贯穿激光。 */
    persistent?: boolean
    /** @brief 离场后继续运动，适用于从战场外折返的弹体。 */
    keepOutside?: boolean
    invincibility?: number
    /** @brief 不可擦弹设为 false。数值为该弹初次擦过的 TP。 */
    graze?: number | false
    /** @brief 初次擦过缩短的秒数。 */
    bonus?: number
    /** @brief 每个物理步的移动前回调。设 b.alive=false 可移除。 */
    tick?: (bullet: Bullet, arena: Arena, dt: number) => void
    /** @brief 首擦、命中、破坏等一次性事件。新发射的弹从下个物理步开始更新。 */
    onEvent?: (event: Contact, bullet: Bullet, arena: Arena) => void
  }

/** @brief 活动弹体。id 在本轮内单调递增，活动列表压缩不改变它。 */
export type Bullet = Shot &
  Required<
    Pick<
      Shot,
      | 'ax'
      | 'ay'
      | 'angle'
      | 'spin'
      | 'turn'
      | 'warning'
      | 'lifetime'
      | 'rule'
      | 'radius'
      | 'damage'
      | 'kind'
    >
  > & {
    id: number
    age: number
    grazed: boolean
    alive: boolean
    /** @brief 包围圆半径，仅用于快速剔除。 */
    extent: number
    lit: number
    rebound: number
  }

/** @brief 一次碰撞信号，x、y 是弹体所在的局部位置。 */
export type Contact = Point &
  Emitter & {
    kind:
      | 'graze'
      | 'hit'
      | 'heal'
      | 'break'
      | 'guard'
      | 'perfect'
      | 'parry'
      | 'bounce'
      | 'purify'
      | 'pickup'
    id: number
    /** @brief 接触发生时的灵魂位置，与弹心一起用于定位特效。 */
    soulX: number
    soulY: number
    time: number
    amount: number
  }

/** @brief 初次擦过之外的奖励。持续收益按实际接触时长累积到整点后再交给战斗。 */
export interface GrazeRules {
  /** @brief 持续擦过每秒所得为初次 TP 的多少倍。默认 0。 */
  sustain?: number
  /** @brief 初次擦过缩短的波次秒数，持续近擦按 sustain 比例结算。 */
  bonus?: number
  /** @brief 保留的收尾秒数，不允许擦弹跳过这一段。默认三分之一秒。 */
  protectTail?: number
  /** @brief 是否允许受击后的无敌期继续擦弹。 */
  whileImmune?: boolean
}

/** @brief 经典持续擦弹规则。示例关卡使用，旧版单次奖励只需省略 grazeRules。 */
export const continuousGraze: Readonly<GrazeRules> = Object.freeze({
  sustain: 1,
  bonus: 1 / 30,
  protectTail: 1 / 3,
  whileImmune: false,
})

/** @brief 自由移动、重力、射击、盾牌、轨道、冲刺和净化。 */
export type SoulMode = 'free' | 'gravity' | 'shot' | 'guard' | 'rail' | 'dash' | 'light'

/** @brief 重力指向。 */
export type Pull = 'up' | 'down' | 'left' | 'right'

/** @brief 紫色轨道路网。点位为战斗框内归一化坐标，边为双向节点下标对。 */
export interface RailMap {
  nodes: readonly Point[]
  edges: readonly (readonly [number, number])[]
  start?: number
}

/** @brief 单向平台的表面中心，长度沿与重力垂直的方向计算。 */
export interface Platform extends Point {
  id: string
  length: number
  /** @brief 仅在重力指向这一侧时提供支撑。默认向下。 */
  pull?: Pull
  /** @brief 相对初始中心的位置偏移。返回 undefined 时平台暂时消失。 */
  offset?: (time: number, box: Box) => Point | undefined
  /** @brief 默认可以按重力方向穿过平台。 */
  drop?: boolean
}

/** @brief 单轮配置。速度以像素每秒计，重力以像素每二次方秒计。 */
export interface ArenaOptions {
  /** @brief 独立验证默认抛出脚本异常；游戏场景默认隔离失败弹体并记录诊断。 */
  faults?: 'strict' | 'isolate'
  box: Box
  duration: number
  rotation?: number
  /** @brief 归一化凸轮廓。未指定时使用矩形。旋转、指针、画面、碰撞共用此边界。 */
  outline?: import('./outline.ts').Outline
  pattern?: Pattern
  /** @brief 先变换输入，可颠倒方向或重新映射按键。合击时由主框提供。 */
  controls?: Transform<ArenaInput, Arena>
  /** @brief 在每个碰撞步中修正或替换内置灵魂运动的结果。合击时由主框提供。 */
  motion?: Transform<Point, SoulMotion>
  mode?: SoulMode
  /** @brief 未配置路网时使用若干条可自由切换的横向轨道。 */
  rails?: RailMap
  lanes?: number
  pull?: Pull
  guardSides?: 4 | 8
  /** @brief repeat 按住重复冲刺，release 松开时按蓄力持续时间决定冲刺距离。 */
  dashControl?: 'repeat' | 'release'
  /** @brief 冲刺触发踏板后，使用独立的垂直高度绕开低障碍。 */
  bounce?: BounceRules
  start?: Point
  speed?: number
  radius?: number
  invincibility?: number
  /** @brief 加在受击圆外的额外擦弹距离，默认 10。 */
  grazeRadius?: number
  /** @brief 设置本波的增减量，与队员加成相加。 */
  grazeBonus?: import('./bonuses.ts').GrazeBonus
  grazeTP?: number
  grazeRules?: GrazeRules
  gravity?: number
  jumpSpeed?: number
  platforms?: readonly Platform[]
  /** @brief 允许提前输入跳跃、离开平台后补跳的秒数。默认不启用。 */
  jumpWindow?: number
  /** @brief 松开跳跃键时提早收势。 */
  shortHop?: boolean
  /** @brief 活动弹体上限。超出会报告脚本错误，默认 16384。 */
  capacity?: number
  /** @brief 可复现的局部随机数种子。 */
  seed?: number
}
