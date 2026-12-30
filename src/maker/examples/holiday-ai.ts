/** @file 两个值班员各有自己的招式、目标和记忆。对方退场的方式既影响当前回合，也改变之后的排班。 */
import { nextRule, type Rule, type Tactics, type Check, type Outcome } from '../project/tactics.ts'
import type { Translation } from '../project/schema.ts'
import { t } from './holiday-lines.ts'

const watch = (fact: Check['fact'], who?: string, ref?: number): Check => ({
  fact,
  op: 'gte',
  value: 1,
  who,
  ref,
})

function notebook(fallback: Tactics['fallback']) {
  const rules: Rule[] = []
  const move = (
    priority: number,
    wave: Outcome,
    tests: Check[],
    say: Translation,
    effect: Partial<Rule> = {},
  ) => {
    rules.push({ ...nextRule(rules, 0), priority, wave, tests, say, ...effect })
  }
  return { move, tactics: { rules, fallback } }
}
export function fly() {
  const { move, tactics } = notebook({ order: 'pingPong', steps: [0, 2, 4] })
  const clock = 'enemy-1'
  move(
    9,
    3,
    [watch('defeated', clock), watch('frozen', clock)],
    t('谁给我记\n下班时间？', 'Who clocks\nme out now?', '退勤の印は\nだれが押すの？'),
    { mode: 'any', menu: 'drift', target: 'strongest', notice: t('逆风', 'Headwind', '向かい風') },
  )
  move(
    8,
    'rest',
    [watch('spared', clock), watch('pacified', clock)],
    t('听。\n它不响了。', 'Listen.\nNo ticking.', '聞いて。\n静かだ。'),
    { mode: 'any', limit: 1 },
  )
  move(
    7,
    4,
    [watch('status', undefined, 2)],
    t('我可以往\n哪边游？', 'Which way\ncan I go?', 'どっちへ\n泳ごう？'),
    { target: 'rotate', notice: t('绳结已解', 'Untied', '自由') },
  )
  move(
    6,
    0,
    [watch('wireM')],
    t('送到了吗？\n那罐茶。', 'Did the tea\nget there?', 'お茶、\n届いた？'),
    { limit: 1 },
  )
  move(5, 2, [watch('skimmed')], t('好险！\n再来一次？', 'Close!\nAgain?', 'ぎりぎり！\nもう一度？'), {
    cooldown: 2,
  })
  return tactics
}
export function stamp() {
  const { move, tactics } = notebook({ order: 'loop', steps: [1, 4, 2] })
  const fin = 'enemy-0'
  move(
    9,
    5,
    [watch('defeated', fin), watch('frozen', fin)],
    t('那我得打\n两份卡。', 'Two shifts\nfor me.', 'ふたり分の\n当番だ。'),
    { mode: 'any', target: 'rotate', menu: 'reverse', notice: t('双班', 'Double shift', '二連勤') },
  )
  move(
    8,
    'rest',
    [watch('spared', fin), watch('pacified', fin)],
    t('它去放风\n了啊。', 'Gone with\nthe wind.', '風に乗って\n行ったか。'),
    { mode: 'any', limit: 1 },
  )
  move(
    7,
    1,
    [watch('performed', undefined, 1)],
    t('咔……\n是下班吗？', 'Click…\nTime to go?', 'カチッ……\nもう帰れる？'),
    { notice: t('卡槽已空', 'Slot clear', '空の投入口') },
  )
  move(6, 1, [watch('attacks')], t('急什么？', 'In a hurry?', '急いでる？'), {
    menu: 'reverse',
    limit: 1,
    menuLine: t('打卡钟把次序拨反了。', 'Punchclock reverses the menu.', 'タイムくんが順番を逆にした。'),
  })
  return tactics
}
