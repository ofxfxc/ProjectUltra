/** @file 楼层、门、补给、地图对白和可回看的结尾。没有按房间名称分派的脚本。 */
import { defaultPin } from '../project/pin.ts'
import { frontWall } from '../project/lens/mount.ts'
import { newPiece, type Piece, type Operation } from '../project/pieces.ts'
import { homeId, type Route } from '../project/route.ts'
import type { District, Atlas } from '../project/atlas.ts'
import type { Translation } from '../project/schema.ts'
import { labels as l, phrase as t } from './depth-lines.ts'
import { call } from './depth-call.ts'
import { roof, forecastTalk, goodbye } from './depth-roof.ts'
import { level } from './depth-path.ts'
import { forecast } from './depth-sky.ts'

function piece(id: string, x: number, y: number, act: Operation, fields: Partial<Piece>): Piece {
  return { ...newPiece('prop-' + id, { x, y }, act), ...fields }
}
const names = ['station', 'gallery', 'balloons', 'laundry'] as const
const ids = [homeId, 'room-gallery', 'room-balloons', 'room-laundry']
function stage(i: number, items: Piece[]): District {
  const name = names[i]
  const place = l[name]
  const background = piece(name, 384, 216, 'idle', {
    solid: false,
    show: 'always',
    label: place,
    fold: frontWall(),
  })
  return { place, map: level(i), climate: forecast(i), pieces: [background, ...items] }
}
function door(
  floor: number,
  east: boolean,
  effect: Route['effect'],
  require?: Route['require'],
  text?: Translation,
) {
  const dest = floor + (east ? 1 : -1)
  const route: Route = {
    to: ids[dest],
    anchor: 'prop-' + (east ? 'west' : 'east') + dest,
    facing: east ? 'right' : 'left',
    effect,
    stride: 82,
    require,
  }
  return piece((east ? 'east' : 'west') + floor, east ? 684 : 84, 300, 'door', {
    route,
    ...(text ? { text } : {}),
  })
}
const lamp = (i: number, x: number) => piece('lamp' + i, x, 256, 'save', { label: l.lamp, reach: 57 })

/** @brief 开门、升桥、改预报和回程都可通过修改剧本中的普通条件来重新编排。 */
export function stationMap(): Atlas {
  const desk = stage(0, [
    piece('phone', 384, 253, 'talk', {
      body: { x: -24, y: -11, w: 48, h: 19 },
      label: l.phone,
      reach: 66,
      pose: 'A',
      speech: call,
    }),
    door(
      0,
      true,
      'iris',
      'A',
      t(
        '门铃正在响。\n……不对，是电话。',
        'The doorbell is ringing.\n…No, that’s the phone.',
        'ドアのベルが鳴っている。\n……いや、電話だ。',
      ),
    ),
    lamp(0, 156),
    piece('diary', 552, 258, 'talk', {
      label: l.diary,
      text: t(
        '值班簿，星期一。\n本站下沉二百米。电话线够长。\n星期二。\n线不够了。请说慢点。',
        'Monday. Station sank two hundred metres. Phone cord held.\nTuesday.\nOut of cord. Please speak slowly.',
        '月曜。当気象台、二百メートル沈む。電話線には余裕あり。\n火曜。\n線が足りない。ゆっくり話すこと。',
      ),
    }),
  ])
  const hall = stage(1, [
    door(1, false, 'iris'),
    door(
      1,
      true,
      'curtain',
      'B',
      t('请先升桥。', 'Raise the bridge first.', '先に橋を上げてください。'),
    ),
    piece('tea', 202, 257, 'drop', {
      label: l.tea,
      reach: 53,
      gift: 'tea',
      amount: 1,
      write: 'on',
      channel: 'C',
      landing: { dx: 14, dy: 42, radius: 52, route: true, clear: true },
      text: t(
        '杯子里还剩一小口热茶。',
        'One warm sip left in the cup.',
        'お茶がひとくちぶん、まだ温かい。',
      ),
    }),
    lamp(1, 563),
    piece('weight', 307, 253, 'talk', {
      label: l.ocean,
      text: t(
        '红色的踏板控制桥。\n蓝色的鲸控制潮汐。\n请勿混用。',
        'Floor switch operates bridge.\nBlue whale operates tides.\nDo not confuse the two.',
        '床のスイッチで橋が動きます。\n青いクジラで潮が動きます。\nお間違えのないように。',
      ),
    }),
  ])
  const deck = stage(2, [
    door(2, false, 'curtain'),
    door(
      2,
      true,
      'fade',
      'done',
      t(
        '门缝里卡着明天的天气。',
        'Tomorrow’s forecast is jammed in the door.',
        'ドアに明日の天気がはさまっている。',
      ),
    ),
    piece('swift', 383, 300, 'talk', {
      body: { x: -55, y: -25, w: 108, h: 36 },
      label: l.swift,
      show: 'before',
      reach: 75,
      speech: forecastTalk,
    }),
    piece('perch', 448, 260, 'talk', { label: l.swift, show: 'safe', reach: 70, speech: goodbye }),
    piece('fold', 448, 260, 'talk', {
      label: l.cloud,
      show: 'quiet',
      text: t(
        '你顺着折痕找到了“雨”字。\n它在另一面。',
        'You find the word “rain” along the crease.\nIt’s on the other side.',
        '折り目をたどると「雨」と書いてあった。\n裏側に。',
      ),
    }),
    piece('stud', 581, 337, 'take', { label: l.coin, amount: 5 }),
  ])
  const yard = stage(3, [
    door(3, false, 'fade'),
    piece('carry', 405, 325, 'idle', {
      label: l.raincoat,
      icon: 'flower',
      solid: false,
      show: 'on',
      watch: 'D',
      pose: 'E',
      pin: { ...defaultPin('leader'), across: true, bob: 2, period: 1300, dx: -15, dy: -24, turn: true },
    }),
    piece('red', 403, 300, 'talk', {
      body: { x: -28, y: -16, w: 56, h: 23 },
      label: l.raincoat,
      pose: 'E',
      reach: 64,
      watch: 'D',
      show: 'off',
      speech: roof,
    }),
    piece('cord', 403, 300, 'talk', {
      label: l.wire,
      watch: 'D',
      show: 'on',
      icon: 'flower',
      text: t(
        '电话线一路通向值班室。\n回去接最后一通电话吧。',
        'The cord leads to the night desk.\nOne last call to answer.',
        '電話線は当直室まで続いている。\n戻って最後の電話に出よう。',
      ),
    }),
    piece('peg', 602, 256, 'talk', {
      label: l.clip,
      text: t(
        '衣夹很紧张。\n它一生都没夹过这么大的太阳。',
        'The peg is nervous.\nIt’s never held such a big sun before.',
        '洗濯ばさみは緊張している。\nこんなに大きな太陽をはさむのは初めてだ。',
      ),
    }),
  ])
  return { ...desk, rooms: [hall, deck, yard].map((room, i) => ({ ...room, id: ids[i + 1] })) }
}
