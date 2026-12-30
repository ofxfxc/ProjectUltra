/** @file 候梯厅与高架桥的机关。规则通过频道对话，条件仅依赖可观察的游戏状态。 */
import type { Channel } from '../project/signals.ts'
import type { Fact, Order, RoomRule } from '../project/logic/model.ts'
import type { Locale } from '../project/draft.ts'
import type { Translation } from '../project/schema.ts'
import { t } from './holiday-lines.ts'

const gate = (key: Channel, not = false): Fact => ({ type: 'gate', key, not })
const wire = (
  channel: Channel,
  write: 'on' | 'off' = 'on',
  phase: 'enter' | 'leave' = 'enter',
): Order => ({ phase, type: 'wire', channel, write })
const spot = (actor: string, x: number): Fact => ({
  type: 'area',
  actor,
  box: { x: x - 34, y: 240, w: 68, h: 52 },
})
const ring = (sound: 'bellHigh' | 'bellLow' | 'door' | 'railway'): Order => ({
  phase: 'enter',
  type: 'sound',
  sound,
})

export function events(locale: Locale, i: number): RoomRule[] {
  const make = (
    id: string,
    title: Translation,
    tests: Fact[],
    actions: Order[],
    rise = 0,
  ): RoomRule => ({
    id,
    title: title[locale],
    tests,
    actions,
    rise,
    fall: 0,
    period: 0,
    once: false,
    chance: 100,
    enabled: true,
    match: 'all',
  })
  if (i === 1)
    return [
      make(
        'lower',
        t('俯视接桥', 'Bridge in plan view', '真上から見て橋を架ける'),
        [gate('E', true), { type: 'shot', shot: 'sky', settled: true }],
        [wire('E'), ring('railway')],
        120,
      ),
    ]
  if (i === 2) {
    const ticket = [gate('G'), gate('L', true)]
    const board: Order = { phase: 'enter', type: 'call', actor: 'prop-queue' }
    return [
      make(
        'leave',
        t('第一次自己带路', 'Mica leads', 'スミが先に行く'),
        [...ticket, { type: 'escort', state: 'trail' }],
        [
          wire('I', 'off'),
          wire('N'),
          { phase: 'enter', type: 'depart', x: 630, y: 283, speed: 106, dir: 'up' },
        ],
      ),
      make(
        'arrive',
        t('打开检票门', 'Open the gate', '改札を開く'),
        [...ticket, gate('I', true), { type: 'escort', state: 'arrived' }],
        [ring('bellHigh'), wire('I')],
        240,
      ),
      make(
        'return',
        t('等小棠跟上', 'Wait for Tang', 'トウを待つ'),
        [...ticket, gate('N'), gate('I')],
        [wire('N', 'off')],
        380,
      ),
      make(
        'pair',
        t('两个人上车', 'Board together', 'ふたりで乗る'),
        [
          ...ticket,
          gate('H'),
          gate('I'),
          gate('N', true),
          { type: 'escort', state: 'arrived' },
          { type: 'distance', actor: '$hero', other: '$ally1', radius: 88 },
        ],
        [board],
        160,
      ),
      make(
        'single',
        t('这班车留给小墨', 'One ticket for Mica', 'スミの一人旅'),
        [...ticket, gate('H', true), gate('I'), gate('N', true), { type: 'escort', state: 'arrived' }],
        [board],
        680,
      ),
      make(
        'home',
        t('下车后一起回去', 'Walk home', '帰り道'),
        [gate('L'), gate('I')],
        [wire('N', 'off'), wire('I', 'off'), { phase: 'enter', type: 'recall', speed: 174 }],
      ),
    ]
  }
  return [
    make(
      'mail',
      t('小墨收到包裹', 'Mica gets the parcel', 'スミへの小包'),
      [gate('M'), { type: 'present', actor: 'prop-mail-prize', not: true }, gate('P', true)],
      [wire('P')],
      200,
    ),
    make(
      'hello',
      t('电梯里有人', 'Someone in the lift', 'だれかいる'),
      [spot('$hero', 184), gate('A', true)],
      [{ type: 'call', actor: 'prop-call', phase: 'enter' }],
    ),
    make(
      'walk',
      t('让小墨去踩月亮', 'Mica takes the moon', 'スミが月へ'),
      [gate('A'), gate('D', true), { type: 'escort', state: 'trail' }],
      [wire('F'), { phase: 'enter', type: 'depart', x: 564, y: 266, speed: 139, dir: 'left' }],
    ),
    make(
      'moon',
      t('月亮灯亮', 'Moonlight', '月が光る'),
      [spot('$ally1', 564), { type: 'escort', state: 'arrived' }, gate('D', true)],
      [wire('B'), ring('bellHigh')],
    ),
    make(
      'back',
      t('还给小棠镜头', 'Back to Tang', 'トウに戻る'),
      [gate('B'), gate('F')],
      [wire('F', 'off')],
      620,
    ),
    make(
      'sun',
      t('太阳灯亮', 'Sunlight', '太陽が光る'),
      [spot('$hero', 184)],
      [wire('C'), ring('bellLow'), wire('C', 'off', 'leave')],
    ),
    make(
      'lift',
      t('两位乘客', 'Two passengers', 'おふたり様'),
      [gate('B'), gate('C'), gate('D', true), gate('F', true)],
      [wire('D'), ring('door'), { phase: 'enter', type: 'recall', speed: 225 }],
      230,
    ),
  ]
}
