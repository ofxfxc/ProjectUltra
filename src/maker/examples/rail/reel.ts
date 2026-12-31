/** @file 鸟还记得哪一扇窗。分镜里没有脚本，飞行、灯镜、声效、字幕均可在创作页修改。 */
import type { Reel, Strip } from '../../project/reel.ts'
import type { Translation } from '../../project/schema.ts'
import type { Sheet } from './art.ts'
import { title } from './language.ts'
import { routes, type Route } from './titles.ts'

const night = '#080918'
const duration = 8140
type Sprite = Extract<Strip, { kind: 'sprite' }>
const layer = (
  source: Sheet,
  clip: string,
  x: number,
  y: number,
  zoom: number,
  options: Partial<Sprite> = {},
): Sprite => ({
  kind: 'sprite',
  at: 0,
  duration,
  source,
  clip,
  x,
  y,
  zoom,
  ...options,
})
/** @brief 同一只燕子的起点、弧顶、方向和着陆时刻彼此独立。 */
function migration(index: number) {
  const west = index % 2 === 0
  const at = 2860 + index * 426
  return layer('migrant', 'idle', west ? -50 : 830, [196, 121, 204, 148][index], west ? 207 : 158, {
    toX: [294, 624, 359, 559][index],
    toY: 278,
    at,
    duration: 5160 + index * 100 - at,
    bendX: west ? 50 : -62,
    bendY: [-135, -76, -153, -92][index],
    tangent: true,
    flip: !west,
    endZoom: 100,
    ease: 'out',
    fadeOut: 38,
    cue: 'swoop' + index,
    sound: index % 2 ? 'step' : 'graze',
  })
}
function caption(at: number, time: number, text: Translation): Strip {
  return {
    kind: 'caption',
    at,
    duration: time,
    text,
    y: 380,
    width: 716,
    size: 22,
    fadeIn: 260,
    fadeOut: 276,
    color: '#ffecbc',
  }
}
/** @brief 同一座站房上切出三种结局。 */
export function reel(key: Route): Reel {
  const lines = routes[key]
  const lit = key !== 'ring'
  const group: Strip[] = [
    layer('skies', 'night', 384, 216, 200),
    layer('cirrus', 'night', 396, 106, 230, { toX: 330 }),
    layer('ironworks', 'night', 384, 162, 204),
    layer('path', 'terminus', 384, 408, 202),
    layer('halt', 'idle', 459, 181, 240),
  ]
  if (lit)
    group.push(
      layer('halt', 'on', 459, 181, 240, {
        at: 2480,
        duration: duration - 2480,
        fadeIn: 295,
        cue: 'light',
        sound: 'magic',
      }),
    )
  const work = key === 'wick'
  group.push(
    layer('pip', 'idle.up', 61, 286, 275, { toX: 67 }),
    layer('awl', 'idle.up', 142, 285, 272),
    layer(
      work ? 'mole' : 'lumen',
      'idle.right',
      221,
      278,
      263,
      key === 'share'
        ? {
            toX: 430,
            toY: 169,
            bendY: -62,
            bendX: -34,
            endZoom: 153,
            ease: 'out',
            duration: 2570,
            fadeOut: 360,
          }
        : {},
    ),
    { kind: 'cue', at: 1630, duration: 1, cue: 'handle', sound: lit ? 'shutter' : 'bellLow' },
    {
      kind: 'plate',
      color: lit ? '#fff7bb' : '#8dfeff',
      at: 2360,
      duration: 720,
      alpha: lit ? 81 : 20,
      fadeIn: 147,
      fadeOut: 573,
      ...(lit ? {} : { cue: 'echo', sound: 'bellHigh' }),
    },
    ...[0, 1, 2, 3].map(migration),
    layer('roost', 'land', 459, 282, 240, {
      at: 5160,
      duration: duration - 5160,
      cue: 'home',
      sound: 'spare',
    }),
    { kind: 'plate', at: 0, duration, y: 0, h: 62, color: night },
    { kind: 'plate', at: 0, duration, y: 432, h: 160, color: night },
    caption(450, 2620, lines.signal),
    caption(4910, 2620, lines.answer),
    { kind: 'plate', at: 0, duration: 400, color: night, fadeOut: 400 },
    { kind: 'plate', at: 7410, duration: 3290, color: night, fadeIn: 650 },
    {
      kind: 'caption',
      text: title,
      at: 8140,
      duration: 2530,
      y: 190,
      size: 39,
      color: '#fff7c5',
      fadeIn: 340,
      fadeOut: 420,
      cue: 'nine',
      sound: 'bellHigh',
    },
    {
      kind: 'caption',
      text: lines.name,
      at: 8610,
      duration: 2050,
      y: 250,
      size: 23,
      color: '#8bf8ff',
      fadeIn: 360,
      fadeOut: 400,
    },
  )
  return { background: night, tracks: group }
}
