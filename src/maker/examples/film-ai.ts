/** @file 由条件、招式序列和界面效果组成的对手行为。没有编写专用的战斗回调。 */
import {
  nextRule,
  type Tactics,
  type Rule,
  type Check,
  type Outcome,
  type Fallback,
} from '../project/tactics.ts'
import type { Translation } from '../project/schema.ts'
import { t } from './film-lines.ts'
const fact = (key: Check['fact'], value = 1, who?: string, ref?: number): Check => ({
  fact: key,
  op: 'gte',
  value,
  who,
  ref,
})
function plan(fallback: Fallback) {
  const page: Tactics = { rules: [], fallback }
  function add(
    priority: number,
    wave: Outcome,
    tests: Check[],
    say: Translation,
    extra: Partial<Rule> = {},
  ) {
    page.rules.push({ ...nextRule(page.rules, 0), priority, wave, tests, say, ...extra })
  }
  return { page, add }
}

export function heronPlan() {
  const { add, page } = plan({ order: 'loop', steps: [0, 1, 0] })
  add(
    9,
    2,
    [fact('defeated', 1, 'enemy-1')],
    t('那是我下班后\n坐的位子。', 'That was\nmy seat.', 'そこは仕事の後の\n私の席です。'),
    { target: 'strongest', notice: t('独自加班', 'Overtime', '残業中') },
  )
  add(
    8,
    'rest',
    [fact('spared', 1, 'enemy-1')],
    t('睡着啦？\n那我轻一点。', 'Asleep?\nI’ll whisper.', '寝ちゃった？\n静かにします。'),
    { limit: 1 },
  )
  add(
    7,
    0,
    [fact('status', 1, undefined, 2)],
    t('别弄丢\n那两个圆片。', 'Keep both\nlittle dots.', '丸い切れ端、\nなくさないで。'),
    { notice: t('已验票', 'Checked', '入鋏済み') },
  )
  add(
    6,
    1,
    [fact('wireA')],
    t('靠窗的票\n留了好多年。', 'I saved that\nwindow seat.', '窓ぎわ、ずっと\n取っておきました。'),
    { limit: 1 },
  )
  return page
}
export function seatPlan() {
  const { add, page } = plan({ order: 'pingPong', steps: [1, 'rest', 0] })
  add(
    9,
    2,
    [fact('defeated', 1, 'enemy-0')],
    t('……谁帮我\n剪指甲？', 'Who’ll clip\nmy claws?', 'つめ、だれが\n切ってくれるの？'),
    { menu: 'drift', target: 'rotate' },
  )
  add(8, 1, [fact('spared', 1, 'enemy-0')], t('这下可以\n打瞌睡啦。', 'Nap time.', 'ひるねの時間。'), {
    limit: 1,
    notice: t('倦意', 'Drowsy', 'うとうと'),
  })
  add(
    7,
    'rest',
    [fact('performed', 1, undefined, 1)],
    t('这边也要\n暖一暖。', 'This side\ntoo, please.', 'こっちも\n温めて。'),
    { limit: 1 },
  )
  return page
}
export function crabPlan() {
  const { add, page } = plan({ order: 'shuffle', steps: [3, 4, 3] })
  add(
    8,
    3,
    [fact('performed', 1, undefined, 1)],
    t('咔哒。\n倒过来听！', 'Click.\nBackwards!', 'カチッ。\n逆に聞いて！'),
    {
      menu: 'reverse',
      limit: 1,
      notice: t('倒带', 'Rewind', '巻き戻し'),
      menuLine: t(
        '唱片倒转，连菜单也跟着转了。',
        'Even the menu runs backwards.',
        'メニューまで逆回転した。',
      ),
    },
  )
  add(6, 4, [fact('parries', 2)], t('你也听得出\n拍子？', 'You hear it\ntoo?', '拍子が\nわかるの？'), {
    cooldown: 1,
  })
  return page
}
export function lastPlan() {
  const { add, page } = plan({ order: 'loop', steps: [5, 8, 5] })
  add(9, 'rest', [fact('mercy', 100)], t('灯要留吗？', 'Leave it on?', '灯りは？'), {
    notice: t('等你关灯', 'Waiting', '待機'),
  })
  add(
    8,
    7,
    [fact('phase', 3), fact('byHp')],
    t('别再打了。\n灯丝会断的。', 'Careful.\nThe filament!', 'もう叩くな。\n電球が切れる。'),
    { limit: 1, menu: 'drift', notice: t('灯丝发颤', 'Flicker', '明滅') },
  )
  add(
    7,
    6,
    [fact('phase', 3), fact('wireE')],
    t('多出的一秒，\n你听见了吗？', 'Did you hear\nthat last\nsecond?', '余った一秒、\n聞こえた？'),
    {
      limit: 1,
      menuLine: t(
        '布幕后面，有人短短地笑了一声。',
        'A short laugh comes from behind the screen.',
        '幕の裏から、短い笑い声がした。',
      ),
    },
  )
  add(
    6,
    { order: 'loop', steps: [6, 8, 7] },
    [fact('phase', 3)],
    t('再给我\n一格的时间。', 'Just one\nmore frame.', 'あと一コマ\n待って。'),
    { notice: t('第三卷', 'Reel three', '三本目'), listPage: 'single' },
  )
  add(
    5,
    2,
    [fact('phase', 2)],
    t('快！\n抓住两端！', 'Quick! Hold\nboth ends!', '早く！\n両端を持って！'),
    {
      limit: 1,
      lock: 'item',
      menu: 'reverse',
      notice: t('两手占用', 'Hands full', '両手ふさがり'),
      menuLine: t(
        '胶片缠住背包。下一回合才能打开。',
        'Film wraps around the bag for a turn.',
        '鞄にフィルムが絡んだ。一ターンだけ開かない。',
      ),
      lockHint: t('胶片缠住了', 'Tangled in film', 'フィルムが絡んだ'),
    },
  )
  add(
    4,
    6,
    [fact('phase', 2)],
    t('找白线。\n从那里接。', 'Splice along\nthe line.', '白い線で\nつないで。'),
    { menu: 'drift' },
  )
  add(
    3,
    5,
    [fact('wireA')],
    t('靠窗的，\n看仔细。', 'Window seat.\nLook closely.', '窓ぎわの人、\nよく見て。'),
    { limit: 1 },
  )
  add(
    2,
    8,
    [fact('attacks')],
    t('再用力一点\n就要断了。', 'It’s going\nto snap.', '切れて\nしまうよ。'),
    { limit: 1 },
  )
  return page
}
