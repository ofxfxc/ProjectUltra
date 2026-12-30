/** @file 角色库、编队与结算开关。剧本中的门与对白只读取已提交的结果。 */
import type { Draft } from '../project/draft.ts'
import type { Guest } from '../project/members.ts'
import type { Translation } from '../project/schema.ts'
import { filmLines, label as l, t } from './film-lines.ts'
import { heronPlan, crabPlan, seatPlan, lastPlan } from './film-ai.ts'
import { usherActs, seatActs, crabActs, projectionActs } from './film-acts.ts'
import { filmWaves } from './film-waves.ts'

function verse(name: Translation, taunt: Translation): Guest['lines'] {
  function line(tag: keyof Translation) {
    return { moth: name[tag], dance: filmLines[tag].dance, sing: filmLines[tag].sing, taunt: taunt[tag] }
  }
  return { 'zh-CN': line('zh-CN'), en: line('en'), ja: line('ja') }
}
function armchair(): Guest {
  return {
    id: 'enemy-1',
    hp: 74,
    mercy: 50,
    enemyVoice: 4,
    spareGain: 20,
    tiredAt: 25,
    lines: verse(
      l.seat,
      t('请勿在座位上\n放座位。', 'Do not put\nseats on\nthe seats.', '席に席を\n置かないで。'),
    ),
    actSet: seatActs(),
    tactics: seatPlan(),
    part: { direction: 'left', delay: 280, shift: 1 },
    blocking: { size: 90, alone: 110, edge: 62, travel: 320 },
    localLook: {
      bubble: { background: '#fff2db', size: 17, width: 174, align: 'center' },
      target: { mercy: '#ffd777' },
    },
  }
}
function record(): Guest {
  return {
    id: 'enemy-2',
    hp: 107,
    mercy: 46,
    enemyVoice: 2,
    spareGain: 18,
    tiredAt: 28,
    lines: verse(l.echo, t('请把这句话\n倒过来听。', 'Play me\nbackwards.', '逆に再生\nしてください。')),
    actSet: crabActs(),
    tactics: crabPlan(),
    part: { direction: 'right', delay: 0, shift: 0 },
    blocking: { dx: 18, edge: 97, travel: 250 },
    localLook: {
      bubble: { background: '#defff6', color: '#102528', size: 19 },
      target: { hp: '#41ddb4' },
    },
  }
}
function showman(): Guest {
  return {
    id: 'enemy-3',
    hp: 198,
    mercy: 34,
    enemyVoice: 6,
    spareGain: 8,
    tiredAt: 12,
    lines: verse(
      l.operator,
      t('我只负责\n把光送过去。', 'I’m just\nhere to let\nthe light in.', '私は光を\n通すだけ。'),
    ),
    actSet: projectionActs(),
    gates: [
      { hp: 136, mercy: 34, rounds: 1, timeout: 4, dispel: 1, apply: 2 },
      { hp: 67, mercy: 68, rounds: 1, timeout: 4, dispel: 2, apply: 3 },
    ],
    tactics: lastPlan(),
    part: { direction: 'right', delay: 0, shift: 0 },
    blocking: { dx: 14, dy: -4, size: 92, edge: 105, travel: 440 },
    localLook: {
      bubble: { background: '#ffedc7', color: '#180d1c', size: 18, width: 191 },
      target: { phaseInfo: 'clock', statusInfo: 'turns', mercy: '#ffbe42', captionSeconds: 4 },
      list: { price: '#ffd16b', size: 22 },
    },
  }
}

export function movieBattles() {
  return {
    lines: filmLines,
    hp: 84,
    mercy: 45,
    enemyVoice: 5,
    rate: 34,
    spareGain: 20,
    tiredAt: 27,
    actSet: usherActs(),
    tactics: heronPlan(),
    waves: filmWaves(),
    blocking: { size: 88, alone: 105, edge: 74, travel: 320 },
    part: { direction: 'right', shift: 0, delay: 0 },
    tuning: {
      ranks: { spare: 1, pacify: 1, attack: 2 },
      pacify: true,
      singleTargets: true,
      singleLists: true,
    },
    look: {
      gauge: { fill: '#ff8b1b', full: '#ffe959' },
      target: { readout: 'percent', statusInfo: 'effects', hp: '#3bdd79', mercy: '#ffd826' },
      bubble: { size: 18, width: 193, background: '#fff8eb', border: '#100a18', padding: 10, rows: 4 },
      list: { size: 22, hintSize: 17 },
    },
    foes: [armchair(), record(), showman()],
    lineups: [
      {
        id: 'dusk',
        name: t('两张票', 'Two tickets', '切符は二枚'),
        tp: 18,
        conduct: 'together',
        actors: ['enemy-0', 'enemy-1'],
        settlement: { won: { reward: { gift: 'gold', amount: 7 } } },
        payouts: {
          'enemy-0': { safe: { signal: { channel: 'J', write: 'on' } } },
          'enemy-1': { safe: { signal: { channel: 'I', write: 'on' } } },
        },
      },
      {
        id: 'battle-1',
        name: t('第八秒', 'Second eight', '八秒目'),
        flavor: t(
          '唱针跳回了七秒以前。',
          'The needle jumps back seven seconds.',
          '針が七秒前に戻った。',
        ),
        actors: ['enemy-2'],
        tp: 16,
        song: 'quiet',
        settlement: {
          won: { signal: { channel: 'D', write: 'on' } },
          quiet: { signal: { channel: 'K', write: 'on' } },
          safe: { signal: { channel: 'E', write: 'on' }, reward: { gift: 'tea', amount: 1 } },
        },
      },
      {
        id: 'battle-2',
        name: t('最后一卷', 'Last reel', '最後の一巻'),
        flavor: t(
          '放映员不肯关灯。胶片还卡在第一格。',
          'The projectionist refuses to cut the light. Frame one is stuck.',
          '映写技師は灯りを消さない。一コマ目が引っかかっている。',
        ),
        actors: ['enemy-3'],
        tp: 24,
        song: 'boss',
        settlement: {
          won: { signal: { channel: 'F', write: 'on' } },
          quiet: { signal: { channel: 'L', write: 'on' } },
          safe: { signal: { channel: 'G', write: 'on' } },
        },
      },
    ],
  } satisfies Partial<Draft>
}
