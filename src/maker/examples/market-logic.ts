/** @file 回声桥听的是谁的脚步、在什么位置响过。通道记住已经完成的节拍，临时消息只在本房间有效。 */
import type { Fact, Order, RoomRule } from '../project/logic/model.ts'
import type { Topic } from '../project/logic/topics.ts'
import type { Channel } from '../project/signals.ts'
import type { Translation, Locale } from '../project/schema.ts'
import type { DockName } from './market-camera.ts'
import { t } from './market-lines.ts'

const gate = (key: Channel | 'done', not = false): Fact => ({ type: 'gate', key, not })
const heard = (topic: Topic, actor: string, within = 0): Fact => ({
  type: 'heard',
  topic,
  actor,
  within,
})
const where = (actor: string, x: number, y: number, w: number, h: number): Fact => ({
  type: 'area',
  actor,
  box: { x, y, w, h },
})
const wire = (channel: Channel): Order => ({ type: 'wire', phase: 'enter', channel, write: 'on' })
const bell = (sound: Extract<Order, { type: 'sound' }>['sound']): Order => ({
  type: 'sound',
  phase: 'enter',
  sound,
})
const cue = (actor: string, name: string): Order => ({ type: 'broadcast', phase: 'enter', actor, name })
const call = (id: string): Order => ({ type: 'call', phase: 'enter', actor: 'prop-' + id })

export function schedule(locale: Locale, dock: DockName): RoomRule[] {
  const rules: RoomRule[] = []
  const rule = (id: string, name: Translation, tests: Fact[], actions: Order[], rise = 0) => {
    rules.push({
      id,
      title: name[locale],
      tests,
      actions,
      enabled: true,
      match: 'all',
      rise,
      fall: 0,
      period: 0,
      chance: 100,
      once: false,
    })
  }
  if (dock === 'market') {
    rule(
      'welcome',
      t('在路口等一会儿', 'At the crossroads', '道の真ん中でひと休み'),
      [gate('A', true), gate('F', true), where('$hero', 316, 284, 146, 99)],
      [call('kitchen')],
      1650,
    )
    rule(
      'tea',
      t('茶还热着', 'Still hot', 'まだ温かい'),
      [heard('pickup.taken', 'prop-tea-prize'), gate('L', true)],
      [wire('L'), bell('bellHigh')],
    )
    rule(
      'stamps',
      t('验收两枚章', 'Check the seals', '判子の確認'),
      [gate('done'), heard('battle.won', '$hero', 1700), gate('O', true)],
      [wire('O'), bell('shutter')],
    )
    return rules
  }
  if (dock === 'stage') {
    rule(
      'usher',
      t('检票', 'Admit guests', '入場'),
      [gate('P', true), gate('G', true), where('$hero', 275, 230, 216, 144)],
      [wire('P'), bell('bellHigh')],
    )
    return rules
  }
  const kit = '$ally1'
  const print = where(kit, 125, 284, 62, 70)
  const pad = where('$hero', 202, 280, 82, 80)
  const strike = [wire('C'), cue('prop-boot', 'wood')]
  rule(
    'tap',
    t('木屐踩亮右边', 'Clogs on the right', '右は下駄'),
    [gate('C', true), { ...pad }, heard('cue.step', '$hero')],
    strike,
  )
  // 原地停在印上可能还差半步才发出标记。持续压住也能令鼓面共振。
  rule(
    'press',
    t('木板受压', 'Weight on the clogs', '踏みしめる'),
    [gate('C', true), { ...pad }],
    strike,
    360,
  )
  rule(
    'answer',
    t('栗听见鼓声', 'Kit hears the drum', '太鼓が鳴った'),
    [heard('msg.wood', 'prop-boot')],
    [bell('bellLow'), { type: 'focus', phase: 'enter', shot: 'plan', snap: false }],
  )
  const go: Order = { type: 'depart', phase: 'enter', x: 156, y: 318, speed: 144, dir: 'right' }
  // 第一次进场、离开后回来、正在归队或被挡住时都能继续。
  rule(
    'walk',
    t('栗走到爪印上', 'Kit pads over', '肉球の跡へ'),
    [gate('C'), gate('D', true), { type: 'escort', state: 'trail' }],
    [go],
    210,
  )
  rule(
    'retry',
    t('换条路', 'Find another path', '回り道'),
    [gate('C'), gate('D', true), { type: 'escort', state: 'blocked' }],
    [go],
    420,
  )
  rule(
    'paw',
    t('爪印回应脚步', 'Paws answer', '肉球が答える'),
    [gate('C'), gate('D', true), print, { type: 'escort', state: 'moving' }, heard('cue.step', kit)],
    [wire('D'), bell('bellHigh')],
  )
  // 如果出发时就在印上，或作者换了没有标记的同伴图集，仍可用抵达事件完成第二拍。
  rule(
    'land',
    t('站定也算一拍', 'Already on the pad', 'もう着いていた'),
    [gate('C'), gate('D', true), print, { type: 'escort', state: 'arrived' }],
    [wire('D'), bell('bellHigh')],
    340,
  )
  rule(
    'span',
    t('铺下木板再归队', 'Bridge and return', '橋を架けて合流'),
    [gate('C'), gate('D'), gate('E', true)],
    [wire('E'), bell('railway'), { type: 'recall', phase: 'enter', speed: 187 }],
    780,
  )
  return rules
}
