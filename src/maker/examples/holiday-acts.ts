/** @file 风把绳结越吹越紧，打卡钟的分针也被拴住。任一队员都能完成基本行动，合力另有办法。 */
import type { ActSet, ActSpec } from '../project/act-set.ts'
import type { Translation } from '../project/schema.ts'
import { t } from './holiday-lines.ts'

const action = (
  id: number,
  name: Translation,
  mercy: number,
  message: Translation,
  options: Partial<ActSpec>,
): ActSpec => ({
  id,
  name,
  mercy,
  cost: 0,
  message,
  ...options,
})
export function unfasten(): ActSet {
  return {
    statuses: [
      { id: 1, name: t('死结', 'Knotted', 'かた結び'), turns: 0, seal: 'spare', opening: true },
      { id: 2, name: t('顺风', 'Tailwind', '追い風'), turns: 0, attack: -1 },
      { id: 3, name: t('借风', 'Updraft', '上昇気流'), turns: 2, shield: 6 },
    ],
    actions: [
      action(
        1,
        t('松开绳结', 'Untie knot', 'ほどく'),
        45,
        t(
          '拉错头了。再试一次……开了。',
          'Wrong end. One more tug… got it.',
          '逆だった。もう一度……ほどけた。',
        ),
        {
          requires: { status: 1 },
          dispel: 1,
          apply: 2,
          hint: t('先让它能自由转身。', 'Let Windfin turn around.', '自由に向きを変えられるように。'),
        },
      ),
      action(
        2,
        t('放线', 'Let it fly', '糸をのばす'),
        55,
        t(
          '风向鱼游了半圈，又把线头交回你手里。',
          'Windfin swims half a circle, then hands the string back.',
          'カゼノコイはくるりと泳いで、また糸を差し出した。',
        ),
        {
          requires: { status: 2 },
          support: 3,
          lockedHint: t('绳结还在。', 'Untie the knot first.', 'まだ結ばれている。'),
        },
      ),
      action(
        3,
        t('两人抬网', 'Lift the net', 'ふたりで支える'),
        100,
        t(
          '你们抬起晾衣网。它第一次游得比风快。',
          'You lift the net together. For once, Windfin beats the wind.',
          'ふたりで網を持ち上げた。はじめて風を追いこした。',
        ),
        {
          actor: 'team',
          cost: 16,
          dispel: 1,
          apply: 2,
          hint: t('合力解开绳结并放线。', 'Set Windfin free together.', '手を合わせて自由にしよう。'),
        },
      ),
    ],
  }
}
export function rewindClock(): ActSet {
  return {
    statuses: [
      { id: 1, name: t('卡住了', 'Jammed', '紙づまり'), turns: 0, opening: true, seal: 'peace' },
      { id: 2, name: t('空白卡', 'Blank card', '白紙のカード'), turns: 0 },
      { id: 3, name: t('午休', 'On break', '休憩中'), turns: 2, pause: true, awareness: 'tired' },
    ],
    actions: [
      action(
        1,
        t('取出纸卡', 'Pull card', 'カードをぬく'),
        40,
        t(
          '纸卡打了三百六十五个孔。没有一个下班孔。',
          '365 holes in the card. Not a single punch out.',
          '穴が三百六十五個。退勤の穴は一つもない。',
        ),
        { requires: { status: 1 }, dispel: 1, apply: 2 },
      ),
      action(
        2,
        t('盖下班章', 'Clock out', '退勤の印'),
        60,
        t(
          '咔哒。打卡钟卸下了肩上的闹铃。',
          'Click. Punchclock takes the alarm off its shoulders.',
          'カチッ。タイムくんが肩のベルをおろした。',
        ),
        {
          requires: { status: 2 },
          dispel: 2,
          apply: 3,
          lockedHint: t('卡纸了。', 'Free the stuck card first.', '紙がつまっている。'),
        },
      ),
      action(
        3,
        t('倒拨一刻', 'Set back 15 min', '十五分もどす'),
        25,
        t(
          '多出的十五分钟，够它打个盹。',
          'Fifteen spare minutes. Just enough for a nap.',
          'おまけの十五分。ひと眠りできそう。',
        ),
        {
          requires: { status: 1, absent: true },
          cost: 4,
          apply: 3,
          fatigue: 30,
          hint: t('让打卡钟歇两轮。', 'Give it two turns off.', '二ターン休んでもらう。'),
        },
      ),
    ],
  }
}
