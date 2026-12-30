/** @file 独立于剧本的地图物件画笔。绘制使用整数像素，开闭动画可由逻辑时钟或编辑器采样。 */
import type { Ink } from '../player/paint.ts'
import { glint } from '../player/paint.ts'
import { Pixel } from './art/pixel.ts'
import { beacon } from './sprites.ts'
import { chest, lever, fence } from './objects/machines.ts'
import { notice, flower } from './objects/signs.ts'
import { lantern, well, bowl, frog } from './objects/market.ts'
import { arch } from './objects/door.ts'
import { coin, tea, fruit } from './objects/tokens.ts'

/** @brief 内置的原创地图物件图案。任一图案都能配合自定义交互使用。 */
export const fixtureIcons = Object.freeze([
  'lamp',
  'chest',
  'coin',
  'tea',
  'heart',
  'notice',
  'lever',
  'fence',
  'flower',
  'lantern',
  'well',
  'bowl',
  'frog',
  'arch',
] as const)
/** @brief 内置画笔名称。可搭配任意 NPC、装饰层或自定义碰撞。 */
export type FixtureIcon = (typeof fixtureIcons)[number]

/** @brief active 是当前状态，changed 是距离上次切换的秒数。略去 changed 直接显示稳定姿势。 */
export interface FixturePose {
  active?: boolean
  changed?: number
}

/**
 * @brief 在指定的脚底位置画一帧物件，时间相同则像素相同。
 * @param time 当前动画时间，单位为秒。空闲动作和状态切换各自计时。
 */
export function drawFixture(
  c: Ink,
  icon: FixtureIcon,
  x: number,
  y: number,
  time: number,
  pose: FixturePose = {},
) {
  if (![x, y, time, pose.changed ?? 0].every(Number.isFinite)) throw RangeError('无效物件坐标或时间')
  const active = !!pose.active
  if (icon === 'lamp') {
    beacon(c, x, y, time, active)
    const tick = Math.sin(time * Math.PI * 1.5)
    if (tick > -0.25) glint(c, x + 7, y - 36, Math.round(3 + tick * 4), active ? '#ffdf74' : '#95fbff')
    return
  }
  const u = Math.min(
    1,
    Math.max(0, (pose.changed ?? 1) / (icon === 'arch' || icon === 'chest' ? 0.32 : 0.19)),
  )
  const eased = u * u * (3 - 2 * u)
  const lift = active ? eased : 1 - eased
  c.save()
  try {
    c.translate(Math.round(x), Math.round(y))
    c.scale(2, 2)
    const p = new Pixel(c)
    switch (icon) {
      case 'arch':
        return arch(p, lift, time)
      case 'chest':
        return chest(p, lift, time)
      case 'lever':
        return lever(p, lift, time)
      case 'fence':
        return fence(p, active, time)
      case 'coin':
        return coin(p, time)
      case 'tea':
        return tea(p, time)
      case 'heart':
        return fruit(p, time)
      case 'notice':
        return notice(p, time)
      case 'flower':
        return flower(p, active, time)
      case 'lantern':
        return lantern(p, active, time)
      case 'well':
        return well(p, active, time)
      case 'bowl':
        return bowl(p, active, time)
      case 'frog':
        return frog(p, active, time)
      default:
        throw RangeError('未知的地图物件 ' + icon)
    }
  } finally {
    c.restore()
  }
}
