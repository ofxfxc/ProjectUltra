/** @file 《寄给长大的我》。信封背面的地址只有在攻击选敌页面才能看清，取消选择不抹去记忆。 */
import { fresh, preset } from '../defaults.ts'
import { readDraft, type Draft, type Locale } from '../project/draft.ts'
import { nextRule, type Rule } from '../project/tactics.ts'
import { postText as words, postLines } from './post-lines.ts'
import { postYard, station } from './post-map.ts'
import { postArt } from './post-art.ts'

function replies() {
  const rules: Rule[] = []
  function add(wave: number, recipe: Partial<Rule>) {
    rules.push({ ...nextRule(rules, wave), ...recipe })
  }
  add(2, {
    priority: 9,
    tests: [{ fact: 'hurt', op: 'gte', value: 1 }],
    say: words.torn,
    menu: 'drift',
    target: 'strongest',
  })
  add(1, {
    priority: 8,
    limit: 1,
    tests: [
      { fact: 'wireF', op: 'eq', value: 1 },
      { fact: 'acts', op: 'gte', value: 1 },
    ],
    say: words.shield,
  })
  add(1, { priority: 7, limit: 1, tests: [{ fact: 'wireB', op: 'eq', value: 1 }], say: words.bell })
  add(0, { priority: 6, limit: 1, tests: [{ fact: 'wireF', op: 'eq', value: 0 }], say: words.hint })
  add(0, { priority: 4, wave: 'rest', cooldown: 1, tests: [{ fact: 'defends', op: 'eq', value: 2 }] })
  return { rules, fallback: 0 }
}

/** @brief 可直接序列化。独立发行时指定稳定的存档编号。 */
export function returnPost(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  d.multilingual = true
  d.lines = postLines
  d.map = {
    ...d.map,
    spawn: { x: 384, y: 320 },
    post: { x: 384, y: 219 },
    rover: { x: 236, y: 244 },
    turn: { x: 531, y: 244 },
    ground: postYard(),
  }
  d.pieces = station()
  d.waves = [
    {
      ...preset('free'),
      beat: 510,
      speed: 127,
      damage: 4,
      columns: [
        'o......o',
        '.o....o.',
        '..o..o..',
        '...**...',
        '..o..o..',
        '.o....o.',
        'o......o',
        '...++...',
      ],
    },
    {
      ...preset('light'),
      beat: 525,
      speed: 119,
      tilt: 6,
      damage: 3,
      columns: [
        '...o....',
        '..o.o...',
        '.o...o..',
        'o.....o.',
        '.o...o..',
        '..o.o...',
        '...o....',
        '...++...',
      ],
    },
    {
      ...preset('dash'),
      beat: 490,
      speed: 151,
      tilt: 9,
      damage: 6,
      columns: [
        '...oo...',
        '..o..o..',
        '.o....o.',
        'o......o',
        '....*...',
        '..o..o..',
        '...oo...',
        '...++...',
      ],
    },
  ]
  d.tactics = replies()
  d.hp = 143
  d.mercy = 55
  d.voice = d.enemyVoice = 6
  d.rate = 34
  d.effect = 'plain'
  d.art = postArt(locale)
  d.look = {
    gauge: { fill: '#ff9024', full: '#ffde39', edge: '#ffce78', cost: '#fff2bc' },
    target: { readout: 'percent', hp: '#50ee84', mercy: '#ffdd39' },
    bubble: { background: '#fff8ea', border: '#180e27', size: 20, width: 220, padding: 12, tail: 14 },
    strike: { perfect: '#ffe081', edge: '#73dbd2' },
  }
  return readDraft(d)
}
