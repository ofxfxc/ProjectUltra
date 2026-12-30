/** @file 夜市里的两场演出。两位摊主各自选择弹谱、受击、退场和盖章。 */
import type { Draft, Locale } from '../project/draft.ts'
import { freshStem } from '../project/mix.ts'
import type { Guest } from '../project/members.ts'
import type { Translation } from '../project/schema.ts'
import { catchSet, rhythmSet, strings } from './market-acts.ts'
import { cookPlan, drumPlan, whalePlan } from './market-ai.ts'
import { label, marketLines, t } from './market-lines.ts'
import { stalls } from './market-vendors.ts'
import { tides } from './market-tides.ts'

function verse(name: Translation, taunt: Translation): Guest['lines'] {
  function line(tag: Locale) {
    const { dance, sing } = marketLines[tag]
    return { moth: name[tag], dance, sing, taunt: taunt[tag] }
  }
  return { 'zh-CN': line('zh-CN'), en: line('en'), ja: line('ja') }
}

function drummer(): Guest {
  return {
    id: 'enemy-1',
    hp: 88,
    mercy: 50,
    enemyVoice: 5,
    spareGain: 12,
    tiredAt: 22,
    lines: verse(label.drummer, t('记住第三拍。', 'Remember\nbeat three.', '三拍めを\n忘れずに。')),
    actSet: rhythmSet(),
    tactics: drumPlan(),
    part: { direction: 'left', delay: 220, shift: 0 },
    blocking: {
      size: 124,
      alone: 110,
      edge: 90,
      travel: 340,
      dy: -5,
      waveX: 7,
      waveY: -10,
      waveSize: 170,
      waveAlone: 110,
    },
    localLook: {
      bubble: { background: '#e0faff', color: '#172045', size: 18, width: 184, align: 'center' },
      target: { hp: '#5fe9cb', mercy: '#ffda70' },
      list: { price: '#8bffe3' },
    },
  }
}

function whale(): Guest {
  return {
    id: 'enemy-2',
    hp: 206,
    mercy: 34,
    enemyVoice: 6,
    spareGain: 8,
    tiredAt: 14,
    lines: verse(
      label.whale,
      t(
        '灯绳还挂在\n去年的晚上。',
        'The cord is\nstill tied to\nlast year.',
        '糸はまだ\n去年の夜に\nつながってる。',
      ),
    ),
    actSet: strings(),
    tactics: whalePlan(),
    gates: [
      { hp: 140, mercy: 34, rounds: 1, timeout: 4, dispel: 1, apply: 2 },
      { hp: 71, mercy: 68, rounds: 1, timeout: 4, dispel: 2, apply: 3 },
    ],
    part: { direction: 'right', delay: 0, shift: 0 },
    blocking: { dx: 26, dy: 10, alone: 94, size: 80, edge: 147, travel: 420 },
    localLook: {
      bubble: { background: '#fff1ce', color: '#22203d', width: 195, size: 18, align: 'center' },
      target: { phaseInfo: 'clock', mercy: '#ffdb62', captionSeconds: 4 },
      list: { price: '#ffe477' },
    },
  }
}

export function marketBattles(locale: Locale) {
  return {
    lines: marketLines,
    hp: 82,
    mercy: 45,
    enemyVoice: 2,
    rate: 34,
    spareGain: 12,
    tiredAt: 20,
    actSet: catchSet(),
    tactics: cookPlan(),
    waves: [...stalls(locale), ...tides(locale)],
    part: { direction: 'right', shift: 0, delay: 0 },
    blocking: {
      size: 124,
      alone: 110,
      edge: 90,
      travel: 340,
      dy: 3,
      waveX: 43,
      waveY: 5,
      waveSize: 174,
      waveAlone: 108,
    },
    tuning: {
      pacify: true,
      singleTargets: true,
      singleLists: true,
      ranks: { spare: 1, pacify: 1, attack: 2 },
    },
    look: {
      gauge: { fill: '#ff981c', full: '#ffe550' },
      target: {
        forecast: 'focused',
        readout: 'percent',
        hp: '#48ee92',
        mercy: '#ffe711',
        statusInfo: 'effects',
      },
      bubble: { size: 18, width: 177, background: '#fffaea', border: '#211633', padding: 10, rows: 4 },
      list: { size: 22, hintSize: 17 },
    },
    foes: [drummer(), whale()],
    lineups: [
      {
        id: 'dusk',
        actors: ['enemy-0', 'enemy-1'],
        name: t('两枚章', 'Two stamps', '二つの判子'),
        tp: 20,
        song: 'clatter',
        mix: {
          lead: { ...freshStem(), tests: [{ fact: 'active', op: 'eq', who: 'enemy-0', value: 1 }] },
          answer: { ...freshStem(), tests: [{ fact: 'active', op: 'eq', who: 'enemy-1', value: 1 }] },
          pulse: {
            ...freshStem(),
            rest: 35,
            tests: [{ fact: 'ready', op: 'eq', who: 'enemy-1', value: 1 }],
          },
        },
        conduct: 'together',
        settlement: { won: { reward: { gift: 'gold', amount: 15 } } },
        payouts: {
          'enemy-0': { safe: { signal: { channel: 'J', write: 'on' } } },
          'enemy-1': { safe: { signal: { channel: 'K', write: 'on' } } },
        },
      },
      {
        id: 'battle-1',
        actors: ['enemy-2'],
        name: t('去年的灯', 'Last year’s light', '去年の灯り'),
        flavor: t(
          '海风扯了扯灯绳。两道结还拴在台上。',
          'The wind tugs the cord. Two knots still hold.',
          '海風が糸を引っぱる。まだ二か所、舞台に結んである。',
        ),
        song: 'ascent',
        mix: {
          pulse: { ...freshStem(), rest: 30, tests: [{ fact: 'phase', op: 'gte', value: 2 }] },
          air: { ...freshStem(), rest: 45, tests: [{ fact: 'phase', op: 'gte', value: 3 }] },
          answer: { ...freshStem(), rest: 16, tests: [{ fact: 'wireN', op: 'eq', value: 1 }] },
        },
        tp: 20,
        settlement: {
          won: { signal: { channel: 'G', write: 'on' } },
          safe: { signal: { channel: 'H', write: 'on' } },
        },
      },
    ],
  } satisfies Partial<Draft>
}
