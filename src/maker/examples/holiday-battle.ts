/** @file 双人轮班。招式速度、入射方向和起拍各自独立，结算为每个在场人分别留一条回家路。 */
import type { Draft, Score } from '../project/draft.ts'
import type { Guest } from '../project/members.ts'
import { holidayLines, sign, t } from './holiday-lines.ts'
import { unfasten, rewindClock } from './holiday-acts.ts'
import { fly, stamp } from './holiday-ai.ts'

function waves(): Score[] {
  const row = (
    mode: Score['mode'],
    speed: number,
    beat: number,
    damage: number,
    tilt: number,
    v: string,
  ): Score => ({ mode, speed, beat, damage, tilt, columns: v.split(' ') })
  return [
    row(
      'free',
      138,
      418,
      3,
      5,
      '..o..... ...o.... ....*... .....o.. ......o. .....o.. ....o... ...*....',
    ),
    row(
      'free',
      112,
      533,
      3,
      0,
      '......o. ....*... .....o.. ........ ..b..... .b...... ........ ....+...',
    ),
    row(
      'guard',
      114,
      578,
      3,
      0,
      'o....... .o...... ...o.... ....o... ......o. .......o .*...... ....o...',
    ),
    row(
      'dash',
      163,
      403,
      5,
      10,
      '..o..o.. .o....o. ...oo... .o....o. o......o ..o..o.. ...oo... .+....+.',
    ),
    row(
      'shot',
      142,
      442,
      3,
      0,
      '..o..o.. ...oo... ....*... ...oo... ..o..o.. .o....o. ..o..o.. ...++...',
    ),
    row(
      'gravity',
      152,
      470,
      4,
      0,
      '.......o ......o. .....*.. ........ .......o ....o..o ....*... ......+.',
    ),
  ]
}
function timekeeper(): Guest {
  const say = t('没打卡。\n还不能走。', 'Punch out\nbefore you\nleave.', '退勤の印が\nまだです。')
  const line = (lang: keyof typeof holidayLines) => ({
    moth: sign.clock[lang],
    dance: holidayLines[lang].dance,
    sing: holidayLines[lang].sing,
    taunt: say[lang],
  })
  return {
    id: 'enemy-1',
    lines: { 'zh-CN': line('zh-CN'), en: line('en'), ja: line('ja') },
    hp: 93,
    mercy: 40,
    spareGain: 15,
    enemyVoice: 5,
    tiredAt: 23,
    actSet: rewindClock(),
    tactics: stamp(),
    part: { direction: 'left', delay: 290, shift: 1 },
    blocking: { size: 86, alone: 104, edge: 82, travel: 340 },
    localLook: {
      bubble: {
        background: '#e6fff9',
        color: '#0c202b',
        border: '#173a52',
        size: 18,
        width: 177,
        padding: 10,
        rows: 4,
        align: 'center',
      },
      target: { mercy: '#ffd567', statusInfo: 'turns' },
    },
  }
}
export function nightShift() {
  return {
    lines: holidayLines,
    hp: 86,
    mercy: 45,
    enemyVoice: 2,
    rate: 34,
    spareGain: 12,
    tiredAt: 24,
    part: { direction: 'right', shift: 0, delay: 0 },
    actSet: unfasten(),
    tactics: fly(),
    waves: waves(),
    blocking: { size: 90, alone: 112, edge: 90, travel: 340 },
    tuning: {
      pacify: true,
      singleTargets: true,
      singleLists: true,
      ranks: { spare: 1, pacify: 1, attack: 2 },
    },
    look: {
      gauge: { fill: '#ff981c', full: '#ffe550' },
      target: { readout: 'percent', hp: '#48ee92', mercy: '#ffe711', statusInfo: 'effects' },
      bubble: { size: 18, width: 186, background: '#fffaea', border: '#211633', padding: 10, rows: 4 },
      list: { size: 22, hintSize: 17 },
    },
    foes: [timekeeper()],
    lineups: [
      {
        id: 'dusk',
        name: t('打卡之前', 'Before the bell', '退勤前'),
        actors: ['enemy-0', 'enemy-1'],
        tp: 18,
        conduct: 'together',
        settlement: { won: { reward: { gift: 'gold', amount: 13 } } },
        payouts: {
          'enemy-0': { safe: { signal: { channel: 'J', write: 'on' } } },
          'enemy-1': { safe: { signal: { channel: 'K', write: 'on' } } },
        },
      },
    ],
  } satisfies Partial<Draft>
}
