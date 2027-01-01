/** @file 纸样间的两张工位。独立 AI 和攻击轨道共享战场，个人结局通过各自的编号写回地图。 */
import type { ArtBook } from '../../../author/index.ts'
import type { Draft, Locale } from '../../project/draft.ts'
import type { Guest } from '../../project/members.ts'
import { nextLayer, type BattleScene, type SceneLayer } from '../../project/backdrop.ts'
import type { Sheet } from './art.ts'
import { names, t, words } from './words.ts'
import { friends } from './team.ts'
import { measure, trim } from './stitches.ts'
import { winding, cutting } from './tailors.ts'
import { yarn } from './yarn.ts'
import { cuts } from './cuts.ts'
import { tailoring } from './music.ts'
import { send } from './speech.ts'

function table(art: ArtBook): BattleScene {
  const layers: SceneLayer[] = []
  function add(id: Sheet, y: number, opacity: number, more: Partial<SceneLayer> = {}) {
    const source = art.sources.find((s) => s.id === id)!
    layers.push({ ...nextLayer(layers, source), id: id.toLowerCase(), y, scale: 200, opacity, ...more })
  }
  add('cuttingMat', 123, 29)
  add('workshop', 107, 50)
  add('millwheel', 77, 56)
  add('stitches', 240, 42, { tests: [{ fact: 'wireH', op: 'eq', value: 1 }] })
  return { grid: 'off', layers }
}
function second(): Guest {
  function line(tag: Locale) {
    return {
      moth: names.snips[tag],
      dance: words[tag].dance,
      sing: words[tag].sing,
      taunt: t('这边多一寸。', 'An inch extra\non this end.', 'こっちは\n一寸長い。')[tag],
    }
  }
  return {
    id: 'enemy-1',
    hp: 93,
    mercy: 50,
    enemyVoice: 5,
    spareGain: 8,
    tiredAt: 20,
    lines: { 'zh-CN': line('zh-CN'), en: line('en'), ja: line('ja') },
    part: { direction: 'right', shift: 0, delay: 164 },
    blocking: {
      size: 111,
      alone: 119,
      edge: 88,
      travel: 364,
      dy: -8,
      waveX: 6,
      waveY: -8,
      waveSize: 131,
      waveAlone: 111,
    },
    actSet: trim(),
    tactics: cutting(),
    localLook: {
      bubble: {
        align: 'center',
        size: 18,
        width: 174,
        rows: 4,
        background: '#fff5db',
        color: '#271328',
      },
      target: { hp: '#66f8ab', mercy: '#ffdf3d' },
      aim: { color: '#fb7977' },
    },
  }
}
export function fittingRoom(locale: Locale, art: ArtBook) {
  return {
    hp: 114,
    mercy: 45,
    enemyVoice: 1,
    rate: 32,
    spareGain: 10,
    tiredAt: 18,
    actSet: measure(),
    tactics: winding(),
    part: { direction: 'right', shift: 0, delay: 0 },
    blocking: {
      size: 104,
      alone: 108,
      edge: 85,
      travel: 327,
      dy: 1,
      waveX: 42,
      waveY: 5,
      waveSize: 126,
      waveAlone: 106,
    },
    tuning: {
      inspect: true,
      pacify: true,
      singleTargets: true,
      singleLists: true,
      ranks: { spare: 1, pacify: 1 },
    },
    look: {
      gauge: {
        labelBack: '#070415',
        labelOpacity: 98,
        skills: 'actor',
        fill: '#ff941e',
        full: '#ffe346',
      },
      card: { shield: '#7ff1ff', nameSize: 21, lowAt: 29, background: '#080415' },
      target: {
        forecast: 'focused',
        readout: 'percent',
        hp: '#43ee74',
        mercy: '#ffdc28',
        statusInfo: 'effects',
        size: 22,
      },
      aim: { shape: 'brackets', size: 14, color: '#ffdd39' },
      bubble: {
        size: 18,
        width: 172,
        rows: 4,
        background: '#fffaf4',
        color: '#130d29',
        padding: 10,
        align: 'center',
      },
      list: { size: 21, hintSize: 17 },
    },
    crew: friends(),
    foes: [second()],
    waves: [...yarn(locale), ...cuts(locale)],
    lineups: [
      {
        id: 'dusk',
        name: t('一寸不让', 'Not an Inch', '一寸も譲らず'),
        actors: ['enemy-0', 'enemy-1'],
        song: 'selvage',
        mix: tailoring(),
        tp: 24,
        conduct: 'together',
        backdrop: table(art),
        settlement: { won: { signal: send('G') } },
        payouts: {
          'enemy-0': { safe: { signal: send('M') }, frozen: { signal: send('K') } },
          'enemy-1': { safe: { signal: send('N') }, frozen: { signal: send('L') } },
        },
      },
    ],
  } satisfies Partial<Draft>
}
