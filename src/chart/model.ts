/** @file 弹幕时间轴的交换格式。位置按框内百分比，时间按毫秒，角度按顺时针度数。 */
import type { Contact, HitRule, Pull, SoulMode } from '../engine/index.ts'
import type { Picture } from './image.ts'
import type { Channel, Write } from './signals.ts'

export const kinds = ['fire', 'frame', 'heart', 'mark'] as const
/** @brief 内置心形控制模式。轨道可随接触、定时或其他插件改变控制方式。 */
export const controls = [
  'free',
  'gravity',
  'shot',
  'dash',
  'rail',
  'light',
  'guard',
] as const satisfies readonly SoulMode[]
export const pulls = ['down', 'up', 'left', 'right'] as const satisfies readonly Pull[]
export const causes = [
  'age',
  'graze',
  'hit',
  'break',
  'guard',
  'perfect',
  'parry',
  'bounce',
  'purify',
  'heal',
  'pickup',
] as const satisfies readonly ('age' | Contact['kind'])[]
export const anchors = ['field', 'soul', 'contact'] as const
export const aims = ['fixed', 'soul', 'center', 'heading'] as const
export const shapes = ['ball', 'rect', 'capsule'] as const
export const rules = [
  'always',
  'moving',
  'still',
  'heal',
  'tp',
  'decoration',
] as const satisfies readonly HitRule[]
export const paints = ['normal', 'gold', 'ice', 'pulse'] as const
export const cuesLimit = 48
export const spanRange = [500, 60000] as const
/** @brief 另外为八拍格与净化掉落留出容量。六名演员同时使出最大谱面也不会超过内核默认上限。 */
export const projectileLimit = 2048
export const eventLimit = 1024
export const timeKeys = { at: [0, 59999], chance: [0, 100] } as const
export const conditionKeys = { age: [0, 12000], limit: [1, 512] } as const
export const fireKeys = {
  x: [-100, 200],
  y: [-100, 200],
  repeat: [1, 128],
  interval: [10, 60000],
  count: [1, 64],
  angle: [-360, 360],
  spread: [0, 360],
  step: [-360, 360],
  speed: [0, 1200],
  turn: [-1440, 1440],
  ax: [-3000, 3000],
  ay: [-3000, 3000],
  size: [1, 128],
  length: [1, 960],
  face: [-360, 360],
  spin: [-1440, 1440],
  /** @brief 0 表示沿用本波伤害。 */
  damage: [0, 300],
  warning: [0, 11999],
  life: [10, 12000],
} as const
export const focusKeys = { x: fireKeys.x, y: fireKeys.y } as const
export const frameKeys = {
  cx: [96, 672],
  cy: [36, 224],
  w: [48, 576],
  h: [48, 232],
  rotation: [-720, 720],
  duration: [0, 12000],
  sides: [0, 48],
} as const
export const heartKeys = { impulse: [-1500, 1500] } as const
/** @brief 标记轨可传出的音效键。宿主订阅完成事件后自行播放。 */
export const soundKeys = [
  'none',
  'bellHigh',
  'bellLow',
  'magic',
  'freeze',
  'chest',
  'pulse',
  'notice',
  'step',
  'chuckle',
  'projector',
  'shutter',
  'filmBreak',
  'railway',
  'jump',
  'door',
  'evade',
] as const
type Params<T> = Record<keyof T, number>

/** @brief 只监听同一攻击者的一条发射轨。每颗母弹只触发此动作一次，limit 是全波上限。 */
export interface Source extends Params<typeof conditionKeys> {
  from: string
  on: (typeof causes)[number]
  consume: boolean
}
/** @brief 所有轨道的标识、标题和触发计划。at 用毫秒，chance 用整数百分比。 */
export interface Schedule extends Params<typeof timeKeys> {
  id: string
  title: string
  enabled: boolean
  /** @brief 没有来源时 at 从本角色开火前的延迟结束后起算。有来源时 at 表示收到事件后再等多久。 */
  when?: Source
}
/** @brief 每组从固定位置或移动的起点发射。end 在末组抵达，step 是每组额外旋转角。 */
export interface Fire extends Schedule, Params<typeof fireKeys> {
  kind: 'fire'
  anchor: (typeof anchors)[number]
  aim: (typeof aims)[number]
  end?: Params<typeof focusKeys>
  shape: (typeof shapes)[number]
  rule: HitRule
  paint: (typeof paints)[number]
  image?: Picture
  /** @brief 保留穿透的弹体，供激光与旋转障碍物使用。 */
  persistent: boolean
  outside: boolean
  graze: boolean
}
/** @brief 轮廓边数为 0 时恢复矩形。移动、缩放、旋转与轮廓在同一物理场里插值。 */
export interface Frame extends Schedule, Params<typeof frameKeys> {
  kind: 'frame'
}
/** @brief 切换控制方式，进入重力模式时还可以设置方向和初速度。 */
export interface Heart extends Schedule, Params<typeof heartKeys> {
  kind: 'heart'
  mode: SoulMode
  pull: Pull
}
/** @brief 在选定的模拟步触发插件、可选声音和一条战斗信号。 */
export interface Mark extends Schedule {
  kind: 'mark'
  sound: (typeof soundKeys)[number]
  send?: { channel: Channel; write: Write }
}

/** @brief 一次发射、边界变形、切换控制方式或传出剧情标记。 */
export type Cue = Fire | Frame | Heart | Mark
/** @brief newCue 接受的轨道种类。 */
export type CueKind = Cue['kind']
/** @brief 时间轴的可交换表示。duration 用毫秒。多个敌人可以共用一份数据，执行状态相互独立。 */
export interface Chart {
  /** @brief 可选署名或许可。跟随时间轴分享，不参与回放输入的匹配。 */
  credit?: string
  /** @brief 可选的八拍格与时间轴并行。开启时，整波时长取两者较长者。 */
  grid: boolean
  duration: number
  cues: Cue[]
}

/** @brief 创建没有轨道的时间轴，默认六秒。grid 留给宿主决定是否同时演奏节拍轨。 */
export const createChart = (duration = 6000): Chart => ({ grid: true, duration, cues: [] })

export function nextId(rows: readonly Cue[]) {
  let n = 1
  const ids = new Set(rows.map((c) => c.id))
  while (ids.has('cue-' + n)) n++
  return 'cue-' + n
}
/** @brief 用现有列表中尚未使用的标识创建一条轨道。调用方自行修改并插入列表。 */
export function newCue<K extends CueKind>(
  kind: K,
  rows: readonly Cue[],
  at?: number,
): Extract<Cue, { kind: K }>
export function newCue(kind: CueKind, rows: readonly Cue[], at = 0): Cue {
  const common = { id: nextId(rows), title: '', enabled: true, at, chance: 100 }
  switch (kind) {
    case 'fire':
      return {
        ...common,
        kind,
        x: 50,
        y: 0,
        anchor: 'field',
        aim: 'fixed',
        repeat: 3,
        interval: 650,
        count: 5,
        angle: 90,
        spread: 96,
        step: 0,
        speed: 125,
        turn: 0,
        ax: 0,
        ay: 0,
        shape: 'ball',
        size: 11,
        length: 42,
        face: 0,
        spin: 0,
        damage: 0,
        rule: 'always',
        warning: 200,
        life: 2600,
        paint: 'normal',
        persistent: false,
        outside: false,
        graze: true,
      }
    case 'frame':
      return { ...common, kind, cx: 384, cy: 136, w: 236, h: 192, rotation: 0, sides: 0, duration: 600 }
    case 'heart':
      return { ...common, kind, mode: 'free', pull: 'down', impulse: 0 }
    case 'mark':
      return { ...common, kind, sound: 'bellHigh' }
  }
}
