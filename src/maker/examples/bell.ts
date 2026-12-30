/** @file 《等到第八声》。只使用创作页能编辑的字段，没有样例专用的战斗或剧情钩子。 */
import { fresh, preset } from '../defaults.ts'
import { readDraft, type Draft, type Locale, type Score } from '../project/draft.ts'
import { newPiece, type Operation, type Piece } from '../project/pieces.ts'
import { nextRule, type Rule } from '../project/tactics.ts'
import { bellLines, bellText as lines } from './bell-lines.ts'

function place(name: string, x: number, y: number, act: Operation, settings: Partial<Piece> = {}) {
  return { ...newPiece('prop-' + name, { x, y }, act), ...settings }
}

function harbor(): Piece[] {
  return [
    place('hail', 160, 349, 'switch', { write: 'toggle', channel: 'A' }),
    place('notice', 76, 306, 'talk', { text: lines.board }),
    place('petal', 422, 300, 'idle', { icon: 'flower', pose: 'A', show: 'always', solid: false }),
    place('shelter', 548, 342, 'save', { text: lines.file }),
    place('rope', 465, 356, 'idle', { watch: 'A' }),
    place('ticket', 648, 296, 'talk', { text: lines.note, show: 'on', watch: 'B' }),
    place('case', 694, 358, 'drop', { gift: 'tea', amount: 2, show: 'safe', write: 'on', channel: 'C' }),
    place('pollen', 598, 286, 'take', { icon: 'heart', gift: 'heal', show: 'on', watch: 'C' }),
    place('glove', 501, 291, 'talk', { icon: 'notice', show: 'quiet', text: lines.seat }),
    place('glint', 620, 369, 'take', { amount: 8, show: 'on', watch: 'D' }),
  ]
}

function tactics(): Rule[] {
  const table: Rule[] = []
  function add(wave: number, patch: Partial<Rule>) {
    table.push({ ...nextRule(table, wave), ...patch })
  }
  // 拉杆改变开局，只有这次行动没有被拦截，战后才会出现船票。
  add(0, {
    tests: [
      { fact: 'wireA', op: 'eq', value: 1 },
      { fact: 'round', op: 'eq', value: 1 },
    ],
    priority: 9,
    lock: 'attack',
    say: lines.signal,
    send: { channel: 'B', write: 'on' },
  })
  add(3, {
    tests: [{ fact: 'hurt', op: 'gte', value: 1 }],
    priority: 8,
    menu: 'drift',
    target: 'strongest',
    say: lines.alarm,
  })
  add(1, {
    tests: [{ fact: 'defends', op: 'eq', value: 2 }],
    priority: 6,
    cooldown: 1,
    say: lines.wait,
    send: { channel: 'D', write: 'on' },
  })
  add(2, { tests: [{ fact: 'mercy', op: 'gte', value: 55 }], priority: 5, limit: 1, say: lines.seventh })
  add(0, {
    tests: [
      { fact: 'grazes', op: 'gte', value: 3 },
      { fact: 'wireB', op: 'eq', value: 1 },
    ],
    mode: 'any',
    priority: 3,
    cooldown: 1,
    say: lines.light,
  })
  return table
}
/** @brief 编辑器用这四张谱识别对应的示范操作。只用于匹配数据。 */
export function bellScores(): Score[] {
  return [
    {
      ...preset('free'),
      speed: 132,
      beat: 535,
      damage: 5,
      tilt: 6,
      columns: [
        '...oo...',
        '..o..o..',
        '.o.*..o.',
        '.o....o.',
        'oo....oo',
        '...+....',
        '........',
        '...bb...',
      ],
    },
    {
      ...preset('guard'),
      speed: 94,
      beat: 570,
      damage: 5,
      columns: [
        'o.......',
        '.o......',
        '..o.....',
        '...o....',
        '....o...',
        '.....o..',
        '......o.',
        '.......o',
      ],
    },
    {
      ...preset('light'),
      damage: 4,
      speed: 130,
      beat: 510,
      columns: [
        '..o.....',
        '.....o..',
        '...o....',
        '....o...',
        '..oo....',
        '....oo..',
        '...**...',
        '...++...',
      ],
    },
    { ...preset('rail'), damage: 6, speed: 146, beat: 555, tilt: 9 },
  ]
}

/** @brief 每次新建均分配全新的项目 ID，范例发布包可传固定的副本 ID 来保持构建可复现。 */
export function eighthBell(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  d.multilingual = true
  d.lines = bellLines
  d.pieces = harbor()
  d.tactics = { rules: tactics(), fallback: 0 }
  d.waves = bellScores()
  d.mercy = 55
  d.hp = 114
  d.enemyVoice = 13
  d.rate = 33
  d.look = {
    gauge: { fill: '#ff9741', full: '#fff494', cost: '#ffe9bc', edge: '#ffe9bc' },
    target: { readout: 'percent', hp: '#62e2b0', mercy: '#ffdc61' },
    bubble: { background: '#fff8e3', border: '#251738', size: 19, width: 228, padding: 12, tail: 16 },
    strike: { direction: 'even', perfect: '#fff083', edge: '#a0ecff' },
  }
  return readDraft(d)
}
