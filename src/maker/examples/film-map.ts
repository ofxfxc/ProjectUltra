/** @file 《散场以后》全部关卡。镜头、对话、掉落、存档及跨房间条件都使用创作页能读写的字段。 */
import { newPiece, type Operation, type Piece } from '../project/pieces.ts'
import { homeId, type Route } from '../project/route.ts'
import type { District, Atlas } from '../project/atlas.ts'
import type { Translation } from '../project/schema.ts'
import { frontWall } from '../project/lens/mount.ts'
import { floor, lights } from './film-path.ts'
import { label as l, t } from './film-lines.ts'
import { tickets, matinee, recording, atExit, cracked } from './film-story.ts'
import { projection, curtainCall } from './film-ending.ts'

const ids = [homeId, 'room-hall', 'room-cut', 'room-final']
const areas = ['facade', 'audience', 'booth', 'silver'] as const
function piece(id: string, x: number, y: number, op: Operation, details: Partial<Piece>): Piece {
  return { ...newPiece('prop-' + id, { x, y }, op), ...details }
}
function stage(i: number, items: Piece[]): District {
  const area = areas[i],
    place = l[area]
  const parts = { solid: false, show: 'always' as const, plane: 'floor' as const }
  const ground = piece('aisle' + i, 384, 392, 'idle', { ...parts, label: i ? l.carpet : l.pavement })
  const backdrop = piece(area, 384, 216, 'idle', { ...parts, label: place, fold: frontWall() })
  return { place, climate: lights(i), map: floor(i), pieces: [backdrop, ground, ...items] }
}
function door(
  index: number,
  east: boolean,
  effect: Route['effect'],
  require?: Route['require'],
  text?: Translation,
) {
  const offset = index + (east ? 1 : -1)
  const route: Route = {
    to: ids[offset],
    anchor: 'prop-' + (east ? 'west' : 'east') + offset,
    facing: east ? 'right' : 'left',
    stride: 82,
    effect,
    ...(require && { require }),
  }
  return piece((east ? 'east' : 'west') + index, east ? 684 : 84, 300, 'door', {
    route,
    reach: 64,
    ...(text && { text }),
  })
}
const lamp = (i: number, x: number) => piece('lamp' + i, x, 254, 'save', { label: l.lamp, reach: 61 })
const lead = { body: { x: -22, y: -12, w: 44, h: 20 }, reach: 73 }
function street() {
  return stage(0, [
    piece('heron', 384, 254, 'talk', { ...lead, label: l.heron, show: 'before', speech: tickets() }),
    piece('waiting', 469, 257, 'idle', { solid: false, label: l.seat, show: 'before' }),
    piece('return', 384, 254, 'talk', {
      ...lead,
      label: l.heron,
      show: 'on',
      watch: 'J',
      speech: atExit(),
    }),
    door(
      0,
      true,
      'iris',
      'done',
      t(
        '检票的长喙伸了过来。先和门口的鹭说话。',
        'A long beak bars the way. Speak to the heron at the door first.',
        '長いくちばしに止められた。入口のサギと話そう。',
      ),
    ),
    lamp(0, 206),
    piece('poster', 92, 247, 'talk', {
      reach: 64,
      label: l.poster,
      text: t(
        '本院将于明晨拆除。座椅及台灯均已售出。\n下方有一行铅笔字。\n“七号座算我买的。请让它自己走。”',
        'Demolition at daybreak. Seats and lamps sold.\nPencilled underneath,\n“I’ll pay for Seven. Let it walk out on its own.”',
        '明朝取り壊し。椅子・電灯は売約済み。\n下に鉛筆で、\n「七番は私が買います。自分の足で出してやって」',
      ),
    }),
    piece('tin', 566, 254, 'drop', {
      label: l.tin,
      reach: 62,
      gift: 'tea',
      amount: 1,
      channel: 'M',
      write: 'on',
      landing: { dx: 14, dy: 42, radius: 52, route: true, clear: true },
      text: t(
        '盒里藏了一罐热茶。拿起来还有点烫。',
        'A can of tea was hidden in the tin. Still hot.',
        '缶の中にお茶が一本。まだ熱い。',
      ),
    }),
  ])
}
function auditorium() {
  const show = matinee()
  return stage(1, [
    door(1, false, 'iris'),
    door(
      1,
      true,
      'curtain',
      'C',
      t(
        '过道尽头亮着一行字。\n“请先看完正片。”',
        'A sign at the end of the aisle reads,\n“Please stay for the feature.”',
        '通路の先に文字が光る。\n「まず本編をご覧ください」',
      ),
    ),
    lamp(1, 553),
    piece('seat', 384, 255, 'talk', { ...lead, label: l.seat, show: 'on', watch: 'I', speech: show }),
    piece('bolts', 384, 255, 'talk', {
      ...lead,
      label: l.bolts,
      show: 'off',
      watch: 'I',
      speech: structuredClone(show),
    }),
  ])
}
function cutting() {
  return stage(2, [
    door(2, false, 'curtain'),
    door(2, true, 'fade'),
    lamp(2, 558),
    piece('echo', 384, 254, 'talk', {
      ...lead,
      label: l.echo,
      show: 'off',
      watch: 'K',
      speech: recording(),
    }),
    piece('lost', 384, 254, 'talk', {
      ...lead,
      label: l.lost,
      show: 'on',
      watch: 'K',
      speech: [cracked()],
    }),
    piece('desk', 221, 254, 'talk', {
      reach: 60,
      label: l.desk,
      text: t(
        '“校对口型要看嘴唇，校对笑声要看肩膀。”\n这行字的墨水都快磨光了。',
        '“To sync speech, watch the lips. For laughter, watch the shoulders.”\nThe ink is almost worn away.',
        '「声は唇で合わせる。笑い声は肩で合わせる」\n文字がすり切れて、ほとんど読めない。',
      ),
    }),
  ])
}
function screen() {
  return stage(3, [
    door(3, false, 'fade'),
    lamp(3, 218),
    piece('operator', 384, 256, 'talk', {
      ...lead,
      label: l.operator,
      show: 'off',
      watch: 'L',
      speech: projection(),
    }),
    piece('last', 384, 256, 'talk', {
      ...lead,
      label: l.ticket,
      show: 'on',
      watch: 'L',
      speech: curtainCall(),
    }),
    piece('page', 558, 253, 'talk', {
      reach: 60,
      label: l.page,
      text: t(
        '留言簿上写满了同一个名字。\n从很久以前起，妈妈每年都来。',
        'The guest book is full of the same name.\nMum came here every year.',
        '寄せ書きは同じ名前でいっぱいだ。\n母さんは毎年来ていた。',
      ),
    }),
  ])
}

/** @brief 从门口到银幕背后，全部出口均能按原路折返。 */
export function cinemaMap(): Atlas {
  return {
    ...street(),
    rooms: [auditorium(), cutting(), screen()].map((room, i) => ({ ...room, id: ids[i + 1] })),
  }
}
