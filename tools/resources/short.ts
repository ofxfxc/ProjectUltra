/** @file 用短篇实际使用的画笔导出地图角色、可交互物件和战后形态。 */
import { Pixel } from '../../src/kit/art/pixel.ts'
import { courier } from '../../src/example/relay/courier.ts'
import { logbook, phone, switchboard } from '../../src/example/relay/props.ts'
import { stamped, star, ferry } from '../../src/example/tide/cast.ts'
import { gull } from '../../src/example/tide/figures.ts'
import { attendant, impression } from '../../src/example/tide/remnants.ts'
import { Atlas } from './atlas.ts'

type Draw = (p: Pixel, t: number, i: number) => void
type Clip = readonly [string, number, number, Draw]

function object(key: string, w: number, h: number, y: number, ...clips: Clip[]) {
  const a = new Atlas(key, w, h, y)
  for (const [name, frames, dt, paint] of clips)
    a.clip(name, frames, dt, (c, t, i) => {
      c.scale(2, 2)
      paint(new Pixel(c), t, i)
    })
  return a
}
const glint = [0, 1, 3, 5, 3, 1]
const phases = ['idle', 'pacified', 'frozen', 'defeated']
function outcome(key: string, stamp: boolean) {
  return object(
    key,
    112,
    144,
    120,
    ...phases.map(
      (action): Clip => [
        action,
        18,
        125,
        (p, _t, i) => {
          const k = glint[i % 6]
          const blink = i === 7
          if (stamp) impression(p, action, k, blink)
          else attendant(p, action, k, blink, Math.round(Math.sin((Math.PI * i) / 9)))
        },
      ],
    ),
  )
}

function walker(key: string) {
  const actions: Clip[] = []
  for (const state of ['night', 'seen', 'day']) {
    const seen = state !== 'night'
    const day = state === 'day'
    actions.push(['idle-' + state, 24, 100, (p, t) => courier(p, t, -1, seen, day)])
    for (const dir of ['left', 'right']) {
      actions.push([
        'walk-' + dir + '-' + state,
        8,
        66,
        (p, t, i) => {
          if (dir === 'right') p.c.scale(-1, 1)
          courier(p, t, (i * Math.PI) / 48, seen, day)
        },
      ])
    }
  }
  return object(key, 96, 112, 96, ...actions)
}

/** @brief 每次只实例化选中的图集。角色与物件都以逻辑坐标放置，纸鸥的锚点是飞行中心。 */
export const shortField: Record<string, (key: string) => Atlas> = {
  courier: walker,
  paper: (key) =>
    object(
      key,
      88,
      88,
      44,
      ['idle', 16, 110, (p, _t, i) => gull(p, 0.4 + Math.sin((i * Math.PI) / 8) / 12, false, i === 7)],
      ['fly-right', 12, 60, (p, _t, i) => gull(p, Math.sin((i * Math.PI) / 6))],
      [
        'fly-left',
        12,
        60,
        (p, _t, i) => {
          p.c.scale(-1, 1)
          gull(p, Math.sin((i * Math.PI) / 6))
        },
      ],
    ),
  tock: (key) => outcome(key, false),
  stamp: (key) => outcome(key, true),
  phone: (key) =>
    object(
      key,
      88,
      144,
      126,
      ['idle', 1, 500, (p, t) => phone(p, t, true)],
      ['call', 40, 50, (p, t) => phone(p, t, false)],
    ),
  ledger: (key) =>
    object(
      key,
      104,
      120,
      100,
      ['idle', 24, 80, (p, t) => logbook(p, t, false)],
      ['read', 12, 80, (p, t) => logbook(p, t, true)],
    ),
  exchange: (key) =>
    object(
      key,
      160,
      156,
      136,
      ['night', 36, 84, (p, t) => switchboard(p, t, false)],
      ['day', 1, 500, (p, t) => switchboard(p, t, true)],
    ),
  letter: (key) => object(key, 80, 52, 42, ['idle', 6, 125, (p, _t, i) => stamped(p, glint[i] > 1)]),
  star: (key) => object(key, 88, 104, 88, ['idle', 6, 125, (p, _t, i) => star(p, glint[i])]),
  boat: (key) => object(key, 80, 86, 74, ['idle', 1, 500, (p) => ferry(p)]),
}
