/** @file 每个屋顶使用同样的天空和城市，各自保存地形与事件。 */
import type { Locale } from '../project/draft.ts'
import type { Atlas, District } from '../project/atlas.ts'
import { freshScroll } from '../project/lens/panorama.ts'
import { frontWall } from '../project/lens/mount.ts'
import { newPiece, type Piece, type Operation } from '../project/pieces.ts'
import { sign, t } from './holiday-lines.ts'
import { camera, roofMap } from './holiday-cuts.ts'
import { skies } from './holiday-art.ts'
import { events } from './holiday-logic.ts'
import { ring, manual, shift, offDuty } from './holiday-story.ts'
import { book, aboard } from './holiday-end.ts'

const prop = (id: string, x: number, y: number, act: Operation, details: Partial<Piece>): Piece => ({
  ...newPiece('prop-' + id, { x, y }, act),
  ...details,
})
const still = { solid: false, show: 'always' as const, plane: 'floor' as const, dim: false }
function landing(i: number, locale: Locale, details: Piece[]): District {
  const layers = skies.map((key, n) => {
    const x = [0, 4, 11, 26, 9][n],
      driftX = [0, -9, 0, 0, 36][n]
    const y = [392, 180, 392, 392, 92][n]
    const scroll = {
      ...freshScroll(),
      x,
      y: 0,
      driftX,
      width: n ? 768 : 0,
      turn: [0, 768, 768, 1536, 768][n],
    }
    return prop(key + i, key === 'cable' ? 615 : 384, y, 'idle', {
      ...still,
      label: sign[key],
      scroll,
      offset: -1450 + n * 160,
    })
  })
  const logic = events(locale, i)
  return {
    place: [sign.apartment, sign.span, sign.free][i],
    lens: camera(i),
    map: roofMap(i),
    ...(logic.length && { logic }),
    pieces: [
      ...layers,
      prop('roof' + i, 384, 384, 'idle', {
        ...still,
        label: sign.roof,
        ...(i === 1 && { pose: 'E' as const }),
      }),
      prop('rail' + i, 384, 220, 'idle', { ...still, fold: frontWall(), label: sign.rail }),
      ...details,
    ],
  }
}

const mill = (i: number, x: number, y: number) =>
  prop('mill' + i, x, y, 'save', { label: sign.mill, reach: 65 })
const rope = (i: number) =>
  prop('linen' + i, 384, 226, 'idle', { ...still, fold: frontWall(), label: sign.linen })
function apartment(locale: Locale) {
  const car = {
    label: sign.lift,
    body: { x: -106, y: -14, w: 212, h: 14 },
    reach: 83,
    fold: frontWall(),
    watch: 'D' as const,
    pose: 'D' as const,
  }
  return landing(0, locale, [
    prop('call', 184, 232, 'talk', { ...car, show: 'off', speech: ring() }),
    prop('up', 184, 232, 'door', {
      ...car,
      show: 'on',
      route: { to: 'room-span', facing: 'right', effect: 'iris' },
    }),
    prop('windsock', 642, 234, 'idle', { ...still, fold: frontWall(), label: sign.windsock }),
    mill(0, 652, 326),
    prop('mail', 94, 332, 'drop', {
      label: sign.mail,
      reach: 64,
      gift: 'tea',
      amount: 1,
      channel: 'M',
      write: 'on',
      landing: { dx: 54, dy: -7, radius: 40, route: true, clear: true },
      text: t(
        '只有一罐热茶，收件人写着小墨。',
        'A single tin of hot tea. Addressed to Mica.',
        '温かいお茶が一つ。宛名はスミ。',
      ),
    }),
    prop('sun', 184, 266, 'idle', { ...still, pose: 'C', label: sign.sun, offset: 342 }),
    prop('moon', 564, 266, 'idle', { ...still, pose: 'B', label: sign.moon, offset: 342 }),
  ])
}
function walkway(locale: Locale) {
  return landing(1, locale, [
    rope(1),
    prop('west1', 78, 350, 'door', {
      reach: 57,
      label: sign.back,
      route: { to: 'pier', anchor: 'prop-up', stride: 86, facing: 'down', effect: 'iris' },
    }),
    prop('manual', 236, 248, 'talk', { reach: 80, label: sign.map, speech: manual() }),
    mill(1, 90, 246),
    prop('wind', 548, 254, 'talk', { reach: 80, label: sign.windsock, show: 'before', speech: shift() }),
    prop('clock', 639, 256, 'talk', {
      reach: 56,
      show: 'before',
      label: sign.clock,
      speech: shift(true),
    }),
    prop('windoff', 548, 254, 'talk', {
      reach: 80,
      label: sign.windsock,
      show: 'on',
      watch: 'J',
      speech: offDuty(false),
    }),
    prop('clockoff', 639, 256, 'talk', {
      reach: 56,
      label: sign.clock,
      show: 'on',
      watch: 'K',
      speech: offDuty(true),
    }),
    prop('east1', 689, 366, 'door', {
      reach: 62,
      label: sign.forth,
      route: { to: 'room-free', facing: 'right', effect: 'curtain', require: 'done' },
      text: t(
        '上天台要先找风向鱼和打卡钟签字。',
        'Windfin and Punchclock must sign your pass first.',
        '屋上に行くには、カゼノコイとタイムくんのサインが必要だ。',
      ),
    }),
  ])
}
function dryingRoom(locale: Locale) {
  return landing(2, locale, [
    prop('queue', 626, 244, 'talk', {
      reach: 72,
      fold: frontWall(),
      pose: 'I',
      body: { x: -91, y: -16, w: 182, h: 16 },
      label: sign.platform,
      speech: aboard(),
    }),
    prop('west2', 78, 350, 'door', {
      reach: 62,
      label: sign.back,
      route: { to: 'room-span', anchor: 'prop-east1', stride: 100, facing: 'left', effect: 'curtain' },
    }),
    mill(2, 106, 248),
    prop('book', 384, 250, 'talk', { reach: 74, label: sign.register, speech: book() }),
  ])
}
export function roofs(locale: Locale): Atlas {
  return {
    ...apartment(locale),
    rooms: [
      { id: 'room-span', ...walkway(locale) },
      { id: 'room-free', ...dryingRoom(locale) },
    ],
  }
}
