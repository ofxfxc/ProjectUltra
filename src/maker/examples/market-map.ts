/** @file 夜市、回声桥和祭台。天空随镜头滚动，木板下的同一套格子承担通行和导航。 */
import type { Locale } from '../project/schema.ts'
import type { Atlas, District } from '../project/atlas.ts'
import { newPiece, type Piece, type Operation } from '../project/pieces.ts'
import { frontWall } from '../project/lens/mount.ts'
import { freshScroll } from '../project/lens/panorama.ts'
import { freshStem } from '../project/mix.ts'
import { freshClimate } from '../project/climate.ts'
import { background } from './market-art.ts'
import { floor, cameras, type DockName } from './market-camera.ts'
import { label, t } from './market-lines.ts'
import { schedule } from './market-logic.ts'
import { kitchen, ticket, meet, echo, is } from './market-story.ts'
import { show, after, neighbor } from './market-end.ts'

const prop = (id: string, x: number, y: number, act: Operation, extra: Partial<Piece>): Piece => ({
  ...newPiece('prop-' + id, { x, y }, act),
  ...extra,
})
const low = { solid: false, dim: false, plane: 'floor', show: 'always' } as const
const wall = (width: number) => ({
  fold: frontWall(),
  body: { x: -Math.floor(width / 2), y: -18, w: width, h: 21 },
})
const save = (i: number, x: number, y: number) =>
  prop('save' + i, x, y, 'save', { ...wall(58), reach: 70, label: label.save })
const back = (i: number) =>
  prop('west' + i, 76, 363, 'door', {
    ...wall(49),
    reach: 67,
    label: i === 1 ? label.back : label.forth,
    route:
      i === 1
        ? { to: 'pier', anchor: 'prop-east0', stride: 86, facing: 'down', effect: 'iris' }
        : { to: 'room-echo', anchor: 'prop-east1', stride: 107, facing: 'left', effect: 'curtain' },
  })

function dock(locale: Locale, key: DockName, pieces: Piece[]): District {
  const i = key === 'market' ? 0 : key === 'gap' ? 1 : 2
  const night = i === 2
  const layers: Piece[] = []
  for (const [n, name] of background.entries()) {
    if (night && name === 'veils') continue
    layers.push(
      prop(name + i, 384, [392, 166, 392, night ? 236 : 216][n], 'idle', {
        ...low,
        label: label[name],
        offset: -1500 + n * 240,
        scroll: {
          ...freshScroll(),
          x: [0, 5, 0, 17][n],
          y: 0,
          driftX: n === 1 ? -9 : 0,
          width: n ? 768 : 0,
          turn: [0, 768, 0, 1536][n],
        },
      }),
    )
  }
  return {
    place: [label.entry, label.crossing, label.theater][i],
    lens: cameras(key),
    map: floor(key),
    logic: schedule(locale, key),
    climate: night
      ? [
          { ...freshClimate(), song: 'quiet', fade: 950 },
          { ...freshClimate(), when: 'I', song: 'fair', fade: 1400 },
        ]
      : i === 1
        ? [
            {
              ...freshClimate(),
              song: 'fair',
              mix: {
                lead: { ...freshStem(), level: 28 },
                answer: { ...freshStem(), level: 0 },
                pulse: { ...freshStem(), level: 0 },
              },
            },
            {
              ...freshClimate(),
              when: 'C',
              song: 'fair',
              mix: { answer: { ...freshStem(), level: 0 }, pulse: { ...freshStem(), level: 42 } },
            },
            { ...freshClimate(), when: 'E', song: 'fair' },
          ]
        : [{ ...freshClimate(), song: 'fair' }],
    pieces: [
      ...layers,
      prop('boards' + i, 384, 392, 'idle', {
        ...low,
        offset: -280,
        label: label.boards,
        ...(i === 1 ? { pose: 'E' as const } : {}),
      }),
      prop('rail' + i, 384, 246, 'idle', { ...low, fold: frontWall(), label: label.posts }),
      ...pieces,
    ],
  }
}

function stalls(locale: Locale): District {
  const vendor = { ...wall(43), reach: 77, show: 'before' } as const
  return dock(locale, 'market', [
    prop('garlands', 384, 84, 'idle', {
      ...low,
      label: label.garlands,
      scroll: { ...freshScroll(), x: 10, y: 0, width: 768 },
    }),
    prop('kitchen', 144, 268, 'talk', {
      ...wall(219),
      label: label.kitchen,
      speech: kitchen(),
      reach: 100,
    }),
    prop('counter', 626, 268, 'talk', {
      ...wall(217),
      label: label.ticket,
      speech: ticket(),
      reach: 119,
    }),
    prop('tea', 96, 366, 'drop', {
      ...wall(48),
      label: label.vending,
      reach: 70,
      gift: 'tea',
      amount: 1,
      capacity: 6,
      channel: 'M',
      write: 'on',
      landing: { dx: 68, dy: -6, radius: 34, route: true, clear: true },
    }),
    prop('cook', 173, 304, 'talk', { ...vendor, label: label.cook, speech: meet(false) }),
    prop('drummer', 270, 298, 'talk', { ...vendor, label: label.drummer, speech: meet(true) }),
    prop('east0', 420, 254, 'door', {
      ...wall(45),
      reach: 83,
      label: label.forth,
      route: { to: 'room-echo', facing: 'right', effect: 'iris', require: 'done' },
      text: t(
        '先去右边蓝棚子取票，再找左边的摊主盖章。',
        'Pick up a ticket at the blue booth on the right. Get it stamped by the vendors on the left.',
        '右の青い屋台で切符を取って、左の店の二人に判子をもらおう。',
      ),
    }),
    save(0, 683, 363),
  ])
}

function bridge(locale: Locale) {
  return dock(locale, 'gap', [
    prop('boot', 242, 318, 'idle', { ...low, label: label.boot, pose: 'C', offset: -45 }),
    prop('paw', 156, 318, 'idle', { ...low, label: label.paw, pose: 'D', offset: -45 }),
    prop('drum', 168, 258, 'talk', { ...wall(66), reach: 80, label: label.drum, speech: echo() }),
    back(1),
    save(1, 534, 269),
    prop('east1', 678, 333, 'door', {
      ...wall(49),
      reach: 70,
      label: label.stage,
      route: { to: 'room-lights', facing: 'right', effect: 'curtain' },
    }),
  ])
}

function stage(locale: Locale) {
  const seat = { ...low, fold: frontWall(), label: label.seat }
  const friend = { ...wall(73), reach: 89, show: 'on' } as const
  const light = { ...wall(74), reach: 96, label: label.whale, show: 'on', watch: 'I' } as const
  const blooms = ['west', 'east'].map((side, i) =>
    prop('burst' + side, i ? 614 : 130, i ? 238 : 236, 'idle', {
      ...low,
      label: label.fireworks,
      show: 'on',
      watch: 'I',
      offset: -932,
      scroll: { ...freshScroll(), x: 3, y: 0, width: 768, turn: 620 },
    }),
  )
  return dock(locale, 'stage', [
    ...blooms,
    back(2),
    save(2, 686, 364),
    prop('left', 200, 308, 'idle', seat),
    prop('right', 556, 308, 'idle', seat),
    prop('front', 384, 266, 'idle', { ...seat, tests: [is('I'), is('B')] }),
    prop('drummerseat', 200, 279, 'talk', {
      ...friend,
      label: label.drummer,
      watch: 'K',
      speech: neighbor(true),
    }),
    prop('cookseat', 556, 279, 'talk', {
      ...friend,
      label: label.cook,
      watch: 'J',
      speech: neighbor(false),
    }),
    prop('whale', 384, 244, 'talk', {
      ...wall(160),
      show: 'off',
      watch: 'I',
      reach: 111,
      label: label.whale,
      speech: show(),
    }),
    prop('guest', 384, 242, 'talk', { ...light, tests: [is('H'), is('B')], speech: after('seat') }),
    prop('boat', 384, 232, 'talk', { ...light, tests: [is('H'), is('B', true)], speech: after('boat') }),
    prop('wick', 384, 242, 'talk', { ...light, tests: [is('H', true)], speech: after('dark') }),
  ])
}

export function piers(locale: Locale): Atlas {
  return {
    ...stalls(locale),
    rooms: [
      { id: 'room-echo', ...bridge(locale) },
      { id: 'room-lights', ...stage(locale) },
    ],
  }
}
