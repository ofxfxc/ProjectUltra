/** @file 尾厢的检票战。地图与战斗共用同一段高架桥，分别取样速度和光线。 */
import { inspectorMusic } from './climate.ts'
import type { ArtBook } from '../../../author/index.ts'
import type { Draft, Locale } from '../../project/draft.ts'
import { nextLayer, type BattleScene, type SceneLayer } from '../../project/backdrop.ts'
import type { Guest } from '../../project/members.ts'
import { minutes } from './minutes.ts'
import { flock } from './flock.ts'
import { team } from './crew.ts'
import { clockWork, ticketWork } from './tasks.ts'
import { sharp, snips } from './conduct.ts'
import { names, t, words } from './language.ts'
import type { Sheet } from './art.ts'

function windows(art: ArtBook): BattleScene {
  const layers: SceneLayer[] = []
  function add(name: Sheet, y: number, opacity: number, extra: Partial<SceneLayer> = {}) {
    const source = art.sources.find((s) => s.id === name)!
    layers.push({ ...nextLayer(layers, source), id: name, y, scale: 200, opacity, ...extra })
  }
  add('skies', 216, 36)
  add('cirrus', 80, 53, { vx: -37, repeat: 'x' })
  add('ironworks', 124, 58, { vx: -144, repeat: 'x' })
  add('lounge', 120, 44)
  add('lounge', 120, 71, {
    id: 'glass',
    clip: 'night',
    tests: [{ fact: 'present', op: 'eq', value: 1 }],
  })
  return { grid: 'off', layers }
}
function bird(): Guest {
  function line(tag: Locale) {
    const { dance, sing } = words[tag]
    return {
      moth: names.punch[tag],
      dance,
      sing,
      taunt: t('别弄丢票根。', 'Mind your stub.', '半券は大切に。')[tag],
    }
  }
  return {
    id: 'enemy-1',
    hp: 86,
    mercy: 50,
    enemyVoice: 5,
    spareGain: 10,
    tiredAt: 18,
    lines: { 'zh-CN': line('zh-CN'), ja: line('ja'), en: line('en') },
    part: { direction: 'right', shift: 0, delay: 170 },
    blocking: {
      size: 109,
      alone: 102,
      edge: 91,
      travel: 364,
      dy: -3,
      waveX: 7,
      waveY: -6,
      waveSize: 164,
      waveAlone: 105,
    },
    actSet: ticketWork(),
    tactics: snips(),
    localLook: {
      bubble: { align: 'center', color: '#172038', background: '#d6fffb', width: 179, size: 18 },
      target: { hp: '#62eac8', mercy: '#ffe876' },
      aim: { color: '#67f9ed' },
    },
  }
}
export function inspection(tag: Locale, art: ArtBook) {
  return {
    hp: 114,
    mercy: 40,
    enemyVoice: 2,
    rate: 32,
    spareGain: 11,
    tiredAt: 22,
    actSet: clockWork(),
    tactics: sharp(),
    part: { direction: 'right', shift: 0, delay: 0 },
    blocking: {
      size: 111,
      alone: 102,
      edge: 91,
      travel: 340,
      dy: 1,
      waveX: 40,
      waveY: 4,
      waveSize: 162,
      waveAlone: 104,
    },
    tuning: {
      inspect: true,
      pacify: true,
      singleTargets: true,
      singleLists: true,
      // 普攻和魔法按排队顺序结算，微光排在队尾时才能用冷凝收尾。
      ranks: { spare: 1, pacify: 1 },
    },
    look: {
      gauge: {
        labelBack: '#070513',
        labelOpacity: 95,
        skills: 'actor',
        fill: '#ff961f',
        full: '#ffdf4c',
      },
      card: { shield: '#92fbff', lowAt: 25, nameSize: 22, background: '#080511' },
      target: {
        forecast: 'focused',
        readout: 'percent',
        hp: '#41eb80',
        mercy: '#ffdc22',
        statusInfo: 'effects',
        size: 22,
      },
      aim: { shape: 'brackets', size: 15, color: '#ffcf39' },
      bubble: { size: 18, width: 176, background: '#fff9df', color: '#211739', padding: 10, rows: 4 },
      list: { size: 21, hintSize: 17 },
    },
    crew: team(),
    foes: [bird()],
    waves: [...minutes(tag), ...flock(tag)],
    lineups: [
      {
        id: 'dusk',
        name: t('借一分钟', 'One spare minute', '一分借りる'),
        actors: ['enemy-0', 'enemy-1'],
        tp: 24,
        conduct: 'together',
        song: 'punchcard',
        mix: inspectorMusic(),
        backdrop: windows(art),
        settlement: { won: { signal: { channel: 'H', write: 'on' } } },
        payouts: {
          'enemy-0': {
            safe: { signal: { channel: 'M', write: 'on' } },
            frozen: { signal: { channel: 'K', write: 'on' } },
          },
          'enemy-1': {
            safe: { signal: { channel: 'N', write: 'on' } },
            frozen: { signal: { channel: 'L', write: 'on' } },
          },
        },
      },
    ],
  } satisfies Partial<Draft>
}
