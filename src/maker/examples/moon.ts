/** @file 《借一碗月亮》。地图、选招和结局之间只借助可编辑的条件和信号衔接。 */
import { fresh, preset } from '../defaults.ts'
import { readDraft, type Draft, type Locale, type Score } from '../project/draft.ts'
import { nextRule, type Rule } from '../project/tactics.ts'
import { moonLines, moonText as lines } from './moon-lines.ts'
import { market, marketStalls } from './moon-map.ts'

/** @brief 依次为碗沿转一圈、瓷片、倒影、洒汤。 */
export function moonScores(): Score[] {
  return [
    {
      ...preset('guard'),
      speed: 98,
      beat: 545,
      damage: 4,
      columns: [
        '......o.',
        '.......o',
        'o.......',
        '.o......',
        '..o.....',
        '...o....',
        '....o...',
        '.....o..',
      ],
    },
    {
      ...preset('dash'),
      speed: 132,
      beat: 545,
      damage: 4,
      columns: [
        '.o....o.',
        '..o..o..',
        '...oo...',
        '....*...',
        '.o....o.',
        '..oooo..',
        '...oo...',
        '...++...',
      ],
    },
    {
      ...preset('light'),
      speed: 126,
      beat: 510,
      damage: 4,
      tilt: 4,
      columns: [
        '.o....o.',
        '..o..o..',
        '...oo...',
        '....*...',
        '...oo...',
        '..o..o..',
        '.o....o.',
        '...++...',
      ],
    },
    { ...preset('rail'), speed: 138, beat: 530, damage: 5, tilt: 8 },
  ]
}

function ripples() {
  const rules: Rule[] = []
  function add(wave: number, recipe: Partial<Rule>) {
    rules.push({ ...nextRule(rules, wave), ...recipe })
  }
  add(3, {
    priority: 9,
    tests: [{ fact: 'hurt', op: 'gte', value: 1 }],
    say: lines.spill,
    menu: 'reverse',
    target: 'strongest',
  })
  add(2, {
    priority: 8,
    tests: [
      { fact: 'wireA', op: 'eq', value: 1 },
      { fact: 'wireB', op: 'eq', value: 1 },
      { fact: 'round', op: 'eq', value: 1 },
    ],
    say: lines.pair,
    send: { channel: 'C', write: 'on' },
  })
  add(0, {
    priority: 7,
    wave: 'rest',
    tests: [{ fact: 'defends', op: 'eq', value: 2 }],
    cooldown: 1,
    say: lines.wait,
  })
  add(0, {
    priority: 5,
    tests: [{ fact: 'wireA', op: 'eq', value: 1 }],
    limit: 1,
    menu: 'drift',
    say: lines.west,
  })
  add(1, {
    priority: 5,
    tests: [{ fact: 'wireB', op: 'eq', value: 1 }],
    limit: 1,
    menu: 'drift',
    say: lines.east,
  })
  return { rules, fallback: 2 }
}

/** @brief 存档号与图像、标题分开，玩家同时持有范例和修改版时互不覆盖。 */
export function bowlOfMoonlight(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  d.multilingual = true
  d.lines = moonLines
  d.map = {
    ...d.map,
    spawn: { x: 384, y: 324 },
    post: { x: 384, y: 112 },
    rover: { x: 204, y: 143 },
    turn: { x: 555, y: 143 },
    ground: market(),
  }
  d.pieces = marketStalls()
  d.tactics = ripples()
  d.waves = moonScores()
  d.mercy = 55
  d.hp = 122
  d.enemyVoice = 9
  d.voice = 4
  d.rate = 34
  d.effect = 'plain'
  d.look = {
    gauge: { fill: '#ff9233', full: '#ffe14b', cost: '#fff2ac', edge: '#ffcf95' },
    target: { readout: 'percent', hp: '#53e28e', mercy: '#ffdf5b' },
    bubble: { background: '#fffbed', border: '#18152a', size: 19, width: 222, padding: 12, tail: 14 },
    strike: { direction: 'even', perfect: '#fff5a2', edge: '#78dff4' },
  }
  return readDraft(d)
}
