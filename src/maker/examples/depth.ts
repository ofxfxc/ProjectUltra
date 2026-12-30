/** @file 可拆的四层短篇《海底气象台》。整份冒险只导出标准剧本和原画。 */
import { fresh } from '../defaults.ts'
import { readDraft, type Draft, type Locale, type Score } from '../project/draft.ts'
import { nextRule, type Tactics, type Rule, type Check } from '../project/tactics.ts'
import { weatherLines, phrase as t } from './depth-lines.ts'
import { stationMap } from './depth-map.ts'
import { depthArt } from './depth-art.ts'

/** @brief 留出两条连续的避让路线。靠近金色落点可积累能量。 */
function showers(): Score[] {
  return [
    {
      mode: 'free',
      speed: 118,
      beat: 465,
      damage: 3,
      tilt: 4,
      columns: [
        '.o......',
        '..o.....',
        '...*....',
        '....o...',
        '.....o..',
        '...o..o.',
        '..o.....',
        '.o....+.',
      ],
    },
    {
      mode: 'light',
      speed: 134,
      beat: 445,
      damage: 4,
      tilt: 8,
      columns: [
        '..o..o..',
        '.o....o.',
        '..o..o..',
        '...**...',
        '..o..o..',
        '.o....o.',
        'o......o',
        '..+..+..',
      ],
    },
    {
      mode: 'dash',
      speed: 160,
      beat: 449,
      damage: 5,
      tilt: 11,
      columns: [
        '.o....o.',
        '..o..o..',
        '...oo...',
        '........',
        '...oo...',
        '..o..o..',
        '.o....o.',
        '..*..*..',
      ],
    },
    {
      mode: 'free',
      speed: 97,
      beat: 448,
      damage: 2,
      tilt: 2,
      columns: [
        '....*...',
        '........',
        '......o.',
        '.+......',
        '..o.....',
        '........',
        '...*....',
        '....+...',
      ],
    },
  ]
}
function replies(): Tactics {
  const rules: Rule[] = []
  const test = (fact: Check['fact'], value = 1): Check => ({ fact, value, op: 'gte' })
  function add(priority: number, wave: number, tests: Check[], details: Partial<Rule>) {
    rules.push({ ...nextRule(rules, wave), priority, tests, ...details })
  }
  add(9, 2, [test('attacks')], {
    limit: 1,
    menu: 'reverse',
    lock: 'attack',
    send: { channel: 'G', write: 'on' },
    say: t('你拿刀划出来的，\n叫冷锋。', 'That slash?\nA cold front.', 'その切り口、\n寒冷前線です。'),
    notice: t('卷走了武器', 'Blades blown away', '武器を飛ばした'),
    menuLine: t(
      '一阵横风把菜单吹翻了。',
      'A crosswind flips the menu over.',
      '横風がメニューをひっくり返した。',
    ),
    lockHint: t('等风停一回合', 'Wait one turn', '一ターン 風を待つ'),
  })
  add(8, 3, [test('mercy', 100)], {
    say: t('下雨的声音……\n这么轻吗？', 'Rain is…\nthat soft?', '雨って……\nこんなに静か？'),
  })
  add(7, 1, [test('wireH')], {
    limit: 1,
    say: t('我也答应过她。', 'I promised her\nsomething, too.', '私もあの子と\n約束しました。'),
    notice: t('风向变了', 'Wind shifting', '風向きが変わる'),
    menu: 'drift',
  })
  add(6, 3, [test('wireC')], {
    limit: 1,
    say: t('你们带了热茶？\n离我远点！', 'Hot tea?!\nKeep it away!', '熱いお茶！？\nこっちに来ないで！'),
  })
  add(5, 1, [test('grazes', 3)], {
    cooldown: 2,
    say: t(
      '你听得见\n雨点的间隔？',
      'You can hear\nthe gaps between\nthe drops?',
      '雨粒のすきまが\n聞こえますか？',
    ),
  })
  add(4, 0, [test('acts')], {
    say: t(
      '先用铅笔。\n这样还能擦掉。',
      'Use pencil.\nWe can still\nerase it.',
      'まずは鉛筆で。\nまだ消せます。',
    ),
  })
  return { rules, fallback: 0 }
}
export function weatherBelow(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  return readDraft({
    ...d,
    ...stationMap(),
    multilingual: true,
    lines: weatherLines,
    hp: 83,
    mercy: 50,
    spareGain: 10,
    enemyVoice: 6,
    rate: 34,
    tactics: replies(),
    waves: showers(),
    tuning: { ranks: { spare: 1, attack: 2, pacify: 1 }, pacify: true },
    blocking: { dx: 16, edge: 95, travel: 320 },
    look: {
      target: { readout: 'percent', hp: '#4ded89', mercy: '#ffd052' },
      bubble: { background: '#f7fcff', border: '#151b3b', size: 19, width: 218, padding: 12, tail: 16 },
      gauge: { fill: '#ff8d22', full: '#fff05b' },
    },
    art: depthArt(locale),
  })
}
