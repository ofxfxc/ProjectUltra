/** @file 双人短剧《请把掌声分成两份》。仅依靠创作页保存的规则、地图、图集和谱面。 */
import { fresh, preset } from '../defaults.ts'
import { readDraft, type Draft, type Locale, type Score } from '../project/draft.ts'
import { nextRule, type Rule, type Tactics, type Check } from '../project/tactics.ts'
import { staging } from '../project/members.ts'
import { auditorium, theatrePieces } from './duet-hall.ts'
import { theatreArt } from './duet-art.ts'
import { duetLines, moonRole, duetText as t } from './duet-lines.ts'

function numbers(): Score[] {
  function dance(
    mode: Score['mode'],
    columns: string[],
    speed: number,
    beat: number,
    damage: number,
    tilt = 0,
  ) {
    return { ...preset(mode), columns, speed, beat, damage, tilt }
  }
  return [
    dance(
      'free',
      ['o.......', '.o......', '..o.....', '...b....', '....b...', '.....o..', '......o.', '.......o'],
      126,
      470,
      4,
      3,
    ),
    dance(
      'free',
      ['.......o', '......o.', '.....o..', '....*...', '...*....', '..o.....', '.o......', 'o.......'],
      119,
      470,
      4,
      5,
    ),
    dance(
      'light',
      ['..o..o..', '.o....o.', 'o......o', '.o....o.', '..o..o..', '...oo...', '..o..o..', '...++...'],
      117,
      445,
      3,
      6,
    ),
    dance(
      'dash',
      ['..o..o..', '.o....o.', 'o..oo..o', '.o....o.', '..o..o..', '...oo...', '.o....o.', '...**...'],
      154,
      460,
      6,
      11,
    ),
    dance(
      'shot',
      ['..o.....', '...o....', '....o...', '.....o..', '....o...', '...o....', '..o.....', '...++...'],
      115,
      460,
      4,
    ),
    dance(
      'free',
      ['..o..o..', '........', '...*....', '.o....o.', '........', '....*...', 'o......o', '...++...'],
      112,
      410,
      3,
    ),
  ]
}

/** @brief 搭档身份由规则保存。即使更换站位或测试不同的谱面，独白也仍属于正确的对象。 */
function repertoire(day: boolean): Tactics {
  const rules: Rule[] = []
  const other = day ? 'enemy-1' : 'enemy-0'
  const test = (fact: Check['fact'], who?: string): Check => ({ fact, who, op: 'gte', value: 1 })
  function add(priority: number, wave: number, tests: Check[], details: Partial<Rule>) {
    rules.push({ ...nextRule(rules, wave), priority, tests, ...details })
  }
  add(9, 3, [test('defeated', other), test('frozen', other)], {
    mode: 'any',
    say: day ? t.dayLoss : t.moonLoss,
    notice: t.oneBow,
    menuLine: t.missingBeat,
    lockHint: t.waitBeat,
    limit: 1,
    menu: 'reverse',
    lock: 'attack',
    send: { channel: 'G', write: 'on' },
    target: 'all',
  })
  add(9, 2, [test('spared', other), test('pacified', other)], {
    mode: 'any',
    say: day ? t.dayRelief : t.moonRelief,
    notice: t.applause,
    menuLine: t.seatClaps,
    limit: 1,
    send: { channel: 'E', write: 'on' },
  })
  add(8, day ? 4 : 1, [test('wireB'), { fact: 'round', op: 'eq', value: 1 }], {
    say: day ? t.encore : t.turn,
    notice: t.counting,
    menuLine: t.bellLine,
    menu: 'drift',
    limit: 1,
  })
  if (day) add(7, 3, [test('hurt', other)], { say: t.watch, menu: 'drift', cooldown: 1 })
  else
    add(7, 1, [test('skimmed'), test('active', other)], { say: t.missed, cooldown: 2, target: 'rotate' })
  add(6, day ? 0 : 1, [test('spoken')], { say: day ? t.count : t.turn, menuLine: t.tempoLine, limit: 1 })
  add(4, 5, [{ fact: 'present', op: 'eq', value: 1 }], { say: t.wait, menuLine: t.soloLine })
  return { rules, fallback: day ? 0 : 1 }
}

/** @brief 同一个入口供创作器、独立单页和测试使用。 */
export function applauseForTwo(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  d.multilingual = true
  d.lines = duetLines
  d.map = {
    ...d.map,
    behavior: 'absent',
    ground: auditorium(),
    spawn: { x: 384, y: 351 },
    post: { x: 384, y: 240 },
    rover: { x: 215, y: 232 },
    turn: { x: 530, y: 232 },
  }
  d.pieces = theatrePieces()
  d.waves = numbers()
  d.tactics = repertoire(true)
  d.voice = 2
  d.tuning = { ranks: { spare: 1, pacify: 1, attack: 2 }, pacify: true }
  d.spareGain = 10
  d.hp = 72
  d.mercy = 55
  d.enemyVoice = 4
  d.rate = 34
  d.conduct = 'rotate'
  d.blocking = { dx: 14, size: 139, alone: 124, edge: 77, travel: 360 }
  d.foes = [
    {
      id: 'enemy-1',
      hp: 66,
      spareGain: 10,
      blocking: { dx: 18, size: 134, alone: 118, edge: 74, travel: 360 },
      mercy: 60,
      enemyVoice: 11,
      localLook: {
        bubble: {
          background: '#f6f2ff',
          border: '#251343',
          color: '#140c35',
          align: 'center',
          size: 18,
        },
        target: { mercy: '#d4afff', selected: '#e4d4ff' },
      },
      tactics: repertoire(false),
      lines: moonRole,
      part: { ...staging(1), delay: 235 },
    },
  ]
  d.art = theatreArt(locale)
  d.look = {
    gauge: { fill: '#ff8c1e', full: '#fff067', edge: '#f7cf85', cost: '#fff0b2' },
    target: { readout: 'percent', hp: '#48ea74', mercy: '#ffcf42' },
    bubble: { background: '#fffaf0', border: '#140925', size: 19, width: 224, padding: 11, tail: 16 },
    strike: { perfect: '#ffe277', edge: '#ff78ba' },
  }
  return readDraft(d)
}
