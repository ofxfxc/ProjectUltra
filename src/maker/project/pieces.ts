/** @file 可摆放的物件。外形、碰撞、可见条件、交互、奖励和信号独立编排。 */
import { shopId, readGift } from './supplies/refs.ts'
import type { ShopId, Gift } from './supplies/model.ts'
import { channels, pulses, type Channel } from './signals.ts'
export { channels, writes, pulses, type Channel } from './signals.ts'
import type { Point, Rect } from '../../engine/index.ts'
import { fixtureIcons as portraits, type FixtureIcon as Icon } from '../../kit/index.ts'
import { readScroll, type Scroll } from './lens/panorama.ts'
import { readFold, liftLimits, type Fold } from './lens/mount.ts'
import { readPin, type Pin } from './pin.ts'
import { readSpeech, type Speech } from './speech.ts'
import { readFilter, type FlagFilter } from './flags.ts'
import { readRoute, type Route } from './route.ts'
import { readMotion, type Movement } from './movement.ts'
import { readLanding, type Landing } from './landing.ts'
import { travelLimits, type Placement } from './placement.ts'
import { integer, object, pick, translated, valid, type Translation } from './schema.ts'

export const maxPieces = 20
export const pieceTests = 8
export const messageLength = 220
export const promptLength = 24
export { portraits, type Icon }
export const acts = [
  'save',
  'take',
  'drop',
  'talk',
  'switch',
  'idle',
  'door',
  'shop',
  'storage',
] as const
export const sensors = ['key', 'touch', 'event'] as const
export const showWhen = ['always', 'before', 'done', 'safe', 'quiet', 'on', 'off'] as const
export const planes = ['floor', 'feet', 'front'] as const
export const paintRange = { offset: [-1536, 1536], opacity: [0, 100] } as const
export const grants = ['gold', 'tea', 'heal'] as const
export const limits = {
  capacity: [0, 9999],
  amount: [1, 99],
  chance: [0, 100],
  reach: [24, 320],
  priority: [-9999, 9999],
} as const
export type Operation = (typeof acts)[number]

/** @brief id 存在读档记录中。移动、删除相邻对象和改外观都不会改变 id。 */
export interface Piece extends Point, FlagFilter {
  id: string
  icon: Icon
  /** @brief 指定控制外形的通道。不指定时跟随自身行为。 */
  pose?: Channel
  /** @brief 相对脚底的矩形。省略时跟随图标，换装不改变占地。 */
  body?: Rect
  /** @brief 视觉排序独立于碰撞、交互和存档位置。同层按脚底加偏移的结果排列。 */
  plane?: (typeof planes)[number]
  /** @brief 投影时抬高或绕轴展开。地图坐标与占地保持不变。 */
  /** @brief 非阻挡的独立布景可以改为在屏幕前或远景按比例移动。 */
  scroll?: Scroll
  fold?: Fold
  lift?: number
  offset?: number
  opacity?: number
  /** @brief 挡住主角时是否淡化。地面与前景默认不淡化。 */
  dim?: boolean
  pin?: Pin
  /** @brief 安装独立的移动代理，和图标、交互、奖励没有绑定关系。 */
  motion?: Movement
  solid: boolean
  show: (typeof showWhen)[number]
  watch: Channel
  act: Operation
  /** @brief 对话行为可选的事件序列，省略时继续播放旧版单句。 */
  speech?: Speech[]
  sensor: (typeof sensors)[number]
  reach: number
  /** @brief 以脚底为原点的交互偏移，独立于占地和图像。 */
  useOffset?: Point
  /** @brief 按键范围重叠时先比优先级，再比实际距离。省略为零。 */
  priority?: number
  /** @brief 可选提示框屏幕偏移。省略时根据画面中的角色、贴图和边界避让。 */
  prompt?: Point
  gift: Gift
  /** @brief 绑定资料库中的商店，改名不会改变分店。 */
  shop?: ShopId
  amount: number
  /** @brief 此次领取后允许的道具持有总量。0 或省略沿用不限制，不改变其他来源的上限。 */
  capacity?: number
  landing?: Landing
  /** @brief 门的连接。未连接时仍可显示锁上的提示。 */
  route?: Route
  chance: number
  write: (typeof pulses)[number]
  channel: Channel
  /** @brief 交互提示和物件列表共用的短名。单种语言留空时按用途显示。 */
  label?: Translation
  text: Translation
}

export const footprintLimits = { w: [1, 768], h: [1, 432], x: [-768, 768], y: [-432, 432] } as const
function offset(value: unknown, label: string): Point {
  const row = object(value, label)
  return {
    x: integer(row.x, footprintLimits.x, label + '.x'),
    y: integer(row.y, footprintLimits.y, label + '.y'),
  }
}
function readBox(value: unknown, name: string): Rect {
  const b = object(value, name)
  const num = (k: keyof Rect) => integer(b[k], footprintLimits[k], name + '.' + k)
  return { x: num('x'), y: num('y'), w: num('w'), h: num('h') }
}

/** @brief 物件占地是脚下的矩形，栅栏比普通物件宽。 */
export function footprint(p: Pick<Piece, 'icon' | 'body'>) {
  if (p.body) return { ...p.body }
  const half = p.icon === 'fence' ? 29 : p.icon === 'well' ? 23 : 12
  return { x: -half, y: -6, w: half * 2, h: 12 }
}

/** @brief 出生点和向导周围保留可落脚的空间。其余物件可以重叠，例如把开门前后两种外形放在同一位置。 */
export function clearStart(map: Placement, p: Piece) {
  if (!p.solid) return true
  const { x, y, w, h } = footprint(p)
  return (map.guide === false ? [map.spawn] : [map.spawn, map.post]).every(
    (at) =>
      at.x <= p.x + x - 8 || at.x >= p.x + x + w + 8 || at.y <= p.y + y - 6 || at.y >= p.y + y + h + 6,
  )
}

/** @brief 模板只设初始值。交互、碰撞、外形与通道都能再改。 */
export function newPiece(id: string, at: Point, act: Operation): Piece {
  const icons: Record<Operation, Icon> = {
    save: 'lamp',
    take: 'coin',
    drop: 'chest',
    talk: 'notice',
    switch: 'lever',
    idle: 'fence',
    door: 'arch',
    shop: 'notice',
    storage: 'chest',
  }
  const pickup = act === 'take'
  return {
    id,
    x: at.x,
    y: at.y,
    icon: icons[act],
    act,
    solid: !pickup,
    show: act === 'idle' ? 'off' : 'always',
    watch: 'A',
    sensor: pickup ? 'touch' : 'key',
    reach: pickup ? 24 : 58,
    gift: 'gold',
    amount: 7,
    chance: 100,
    write: act === 'switch' ? 'toggle' : 'none',
    channel: 'A',
    text: { 'zh-CN': '', en: '', ja: '' },
  }
}

/** @brief 导入时校验位置、身份、数值与通道，拒绝重复身份及越界引用。 */
export function readPieces(value: unknown, map: Placement) {
  valid(Array.isArray(value) && value.length <= maxPieces, 'pieces')
  const mapLimits = travelLimits(map)
  const ids = new Set<string>()
  return value.map((raw, index): Piece => {
    const name = 'pieces.' + index
    const p = object(raw, name)
    const id = p.id
    valid(typeof id === 'string' && /^prop-[a-z0-9]{1,24}$/.test(id) && !ids.has(id), name + '.id')
    ids.add(id)
    valid(p.dim === undefined || typeof p.dim === 'boolean', name + '.dim')
    valid(typeof p.solid === 'boolean', name + '.solid')
    if (p.pin !== undefined) valid(!p.solid && p.act === 'idle', name + '.pin')
    const piece: Piece = {
      id,
      x: integer(p.x, mapLimits.x, name + '.x'),
      y: integer(p.y, mapLimits.y, name + '.y'),
      ...(p.plane === undefined ? {} : { plane: pick(planes, p.plane, name + '.plane') }),
      ...(p.scroll === undefined ? {} : { scroll: readScroll(p.scroll, name + '.scroll') }),
      ...(p.fold === undefined ? {} : { fold: readFold(p.fold, name + '.fold') }),
      ...(p.lift === undefined ? {} : { lift: integer(p.lift, liftLimits, name + '.lift') }),
      ...(p.dim === undefined ? {} : { dim: p.dim }),
      ...(p.offset === undefined
        ? {}
        : { offset: integer(p.offset, paintRange.offset, name + '.offset') }),
      ...(p.opacity === undefined
        ? {}
        : { opacity: integer(p.opacity, paintRange.opacity, name + '.opacity') }),
      icon: pick(portraits, p.icon, name + '.icon'),
      ...(p.pose === undefined ? {} : { pose: pick(channels, p.pose, name + '.pose') }),
      solid: p.solid,
      ...(p.pin === undefined ? {} : { pin: readPin(p.pin, name + '.pin') }),
      ...(p.motion === undefined ? {} : { motion: readMotion(p.motion, name + '.motion') }),
      ...(p.body === undefined ? {} : { body: readBox(p.body, name + '.body') }),
      ...(p.speech === undefined ? {} : { speech: readSpeech(p.speech, name + '.speech') }),
      act: pick(acts, p.act, name + '.act'),
      ...(p.useOffset === undefined ? {} : { useOffset: offset(p.useOffset, name + '.useOffset') }),
      ...(p.priority === undefined
        ? {}
        : { priority: integer(p.priority, limits.priority, name + '.priority') }),
      ...(p.prompt === undefined ? {} : { prompt: offset(p.prompt, name + '.prompt') }),
      sensor: pick(sensors, p.sensor, name + '.sensor'),
      show: pick(showWhen, p.show, name + '.show'),
      ...readFilter(p, name, pieceTests),
      watch: pick(channels, p.watch, name + '.watch'),
      gift: readGift(p.gift, name + '.gift'),
      ...(p.shop === undefined ? {} : { shop: shopId(p.shop, name + '.shop') }),
      amount: integer(p.amount, limits.amount, name + '.amount'),
      ...(p.capacity === undefined
        ? {}
        : { capacity: integer(p.capacity, limits.capacity, name + '.capacity') }),
      ...(p.landing === undefined ? {} : { landing: readLanding(p.landing, name + '.landing') }),
      ...(p.route === undefined ? {} : { route: readRoute(p.route, name + '.route') }),
      chance: integer(p.chance, limits.chance, name + '.chance'),
      reach: integer(p.reach, limits.reach, name + '.reach'),
      write: pick(pulses, p.write, name + '.write'),
      channel: pick(channels, p.channel, name + '.channel'),
      ...(p.label === undefined ? {} : { label: translated(p.label, promptLength, name + '.label') }),
      text: translated(p.text, messageLength, name + '.text'),
    }
    if (piece.label)
      valid(!Object.values(piece.label).some((text) => text.includes('\n')), name + '.label')
    valid(clearStart(map, piece), name + '.position')
    return piece
  })
}
