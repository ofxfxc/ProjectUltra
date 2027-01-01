/** @file 举旗、点灯、扶人上车。两个同伴可以同时行动，按两边实际到达和表演进度接续。 */
import type { Locale } from '../../project/schema.ts'
import type { Fact, Order } from '../../project/logic/model.ts'
import { book, gate, heard, near, set, play, call, focus, react, recall } from '../rules.ts'
import { t } from './language.ts'
export function dispatch(locale: Locale) {
  const { add, rules } = book(locale)
  const old = 'prop-runner',
    arm = '$ally1',
    lamp = '$ally2'
  const ready = (ally: number): Fact => ({ type: 'escort', ally, state: 'arrived' })
  const step = (ally: number, x: number, y: number): Order => ({
    type: 'depart',
    phase: 'enter',
    ally,
    x,
    y,
    speed: ally === 1 ? 184 : 154,
    dir: ally === 1 ? 'up' : 'right',
  })
  add(
    'hello',
    t('等一等', 'Wait!', '待って'),
    [gate('A', true), gate('B', true), gate('C', true)],
    [play('notice'), react(old, 'notice', 'hop'), call('hello')],
    860,
  )
  add(
    'crew',
    t('分头行动', 'Split up', '二手に分かれる'),
    [gate('B'), gate('F', true)],
    [step(1, 644, 282), step(2, 410, 318), focus('turn')],
    0,
    true,
  )
  add(
    'pull',
    t('扳信号', 'Pull signal', '信号操作'),
    [gate('B'), gate('D', true), ready(1)],
    [react(arm, 'glint', 'bow', 'throw', { at: 48 })],
  )
  add(
    'signal',
    t('接通电路', 'Make contact', '接点が入る'),
    [gate('B'), gate('D', true), heard(arm, 'cue.throw')],
    [set('D'), play('railway')],
  )
  add(
    'guide',
    t('招呼灯伯', 'Wave to Wick', '手招き'),
    [gate('B'), gate('E', true), ready(2), { type: 'journey', actor: old, state: 'arrived' }],
    [react(lamp, 'idea', 'double', 'here', { at: 36, duration: 940, height: 95 })],
  )
  add(
    'seen',
    t('看见灯光', 'He sees the light', '明かりを見た'),
    [gate('B'), gate('E', true), heard(lamp, 'cue.here')],
    [set('E'), play('bellHigh'), react(old, 'notice', 'nod')],
  )
  add(
    'allclear',
    t('穿过站台', 'Cross the platform', 'ホームを横切る'),
    [gate('D'), gate('E'), gate('F', true)],
    [
      { type: 'course', phase: 'enter', actor: old, path: 'path-board', watch: false },
      recall(2),
      play('step'),
    ],
    370,
    true,
  )
  add(
    'half',
    t('替他拎箱子', 'Take his bag', '荷物を持つ'),
    [gate('F', true), heard(old, 'cue.case')],
    [react(old, 'sweat', 'jolt'), react('$hero', 'notice', 'nod')],
  )
  add(
    'ontime',
    t('准点发车', 'On time', '定刻発車'),
    [gate('C'), gate('G', true)],
    [set('D'), set('G'), play('railway')],
  )
  add(
    'aboard',
    t('最后一位旅客', 'Last aboard', '最後の乗客'),
    [
      gate('B'),
      gate('D'),
      gate('E'),
      gate('F', true),
      near(old, 112, 241, 103, 60),
      { type: 'journey', actor: old, state: 'arrived' },
    ],
    [set('F'), set('G'), recall(1), focus('plan'), play('bellHigh'), react('$ally2', 'heart', 'hop')],
    260,
  )
  return rules
}
