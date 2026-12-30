/** @file 摊主分别认自己的拍点与同伴的离场方式。鲸灯读票根，临时改变招式、提示和刻度方向。 */
import { nextRule, type Check, type Rule, type Tactics } from '../project/tactics.ts'
import { t } from './market-lines.ts'

const is = (fact: Check['fact'], value = 1, who?: string, ref?: number): Check => ({
  fact,
  op: 'eq',
  value,
  who,
  ref,
})
const act = (id: number): Check => ({ fact: 'performed', op: 'gte', value: 1, ref: id })
function book(steps: number[]) {
  const page: Tactics = { rules: [], fallback: { order: 'loop', steps } }
  function play(wave: Rule['wave'], tests: Check[], say: Rule['say'], extra: Partial<Rule> = {}) {
    const rule = nextRule(page.rules, 0)
    page.rules.push({ ...rule, priority: 9 - page.rules.length, wave, tests, say, ...extra })
  }
  return { page, play }
}
function missing(who: string) {
  return [is('defeated', 1, who), is('frozen', 1, who)]
}
function safe(who: string) {
  return [is('spared', 1, who), is('pacified', 1, who)]
}

export function cookPlan() {
  const { page, play } = book([0, 2])
  const mate = 'enemy-1'
  play(
    4,
    missing(mate),
    t('没有鼓点，\n全洒了……', 'No drum.\nI dropped\nthem all…', '太鼓がないと\n全部落ちる……'),
    {
      mode: 'any',
      target: 'strongest',
      notice: t('竹签脱手', 'Slipping', '手がすべる'),
      look: { gauge: { fill: '#ff685d' }, bubble: { background: '#ffd8ca' }, target: { hp: '#ff6b65' } },
    },
  )
  play('rest', safe(mate), t('替我留一串，\n别全吃啦！', 'Save me\na stick!', '私の分、\n残してね！'), {
    mode: 'any',
    limit: 1,
  })
  play(
    0,
    [act(1)],
    t('鼻子别动！\n还有两串！', 'Hold still!\nTwo more!', '鼻はそのまま！\nあと二本！'),
    {
      limit: 1,
      notice: t('可以分食', 'Share now', '分けられる'),
      look: { target: { mercy: '#ffa9c4' }, bubble: { background: '#ffecf3' } },
    },
  )
  play(
    0,
    [is('round')],
    t('团子要落地了，\n接一下！', 'Catch them\nbefore they\nfall!', '落ちちゃう！\n受け取って！'),
  )
  play(
    2,
    [is('round', 2)],
    t('小心，\n热气会散开。', 'Look out!\nSteam pops.', '湯気が\nはじけるよ。'),
    {
      look: { bubble: { background: '#e2fff5' }, target: { forecast: 'candidates' } },
    },
  )
  return page
}
export function drumPlan() {
  const { page, play } = book([1, 3])
  const mate = 'enemy-0'
  play(
    5,
    missing(mate),
    t('听鼓点。\n朝声音举盾！', 'Face the beat\nwith your\nshield!', '音の方に\n盾を向けて！'),
    {
      mode: 'any',
      menu: 'reverse',
      target: 'rotate',
      notice: t('独奏', 'Solo', '独奏'),
      menuLine: t(
        '锵仔翻了个身。菜单的方向键也反了。',
        'Clack rolls over. Menu controls reverse.',
        'カン吉が転がると、メニューの操作が逆になった。',
      ),
      look: {
        gauge: { ticks: 5, fill: '#ff6979' },
        strike: { direction: 'reverse' },
        bubble: { background: '#ffd3b9' },
      },
    },
  )
  play(
    'rest',
    safe(mate),
    t('先吃一口。\n嚼，嚼。', 'One bite.\nChomp.', 'ちょっとだけ。\nもぐもぐ。'),
    { mode: 'any', limit: 1 },
  )
  play(
    'rest',
    [act(3)],
    t(
      '敲不动了……\n多长一只钳子\n就好了。',
      'I could use\na third claw…',
      'ハサミが\nもう一本\nあったらなあ。',
    ),
    {
      notice: t('可以安抚', 'Pacify now', 'なだめられる'),
    },
  )
  play(1, [act(1)], t('对了！\n第三拍给你。', 'Yes! You get\nbeat three.', '正解！\n三拍めをどうぞ。'), {
    limit: 1,
    notice: t('合奏就绪', 'Join in', '合奏できる'),
    look: { gauge: { ticks: 3 }, bubble: { background: '#d4fcff' }, list: { price: '#95ffea' } },
  })
  play(1, [is('round')], t('咚、咚、\n……你呢？', 'Bam, bam…\nYour turn!', 'ドン、ドン、\n次は？'))
  play(
    3,
    [is('round', 2)],
    t('跟着你走。\n踩着点转弯！', 'I follow.\nTurn on\nthe beat!', 'ついてくよ。\n拍に合わせて！'),
  )
  return page
}

export function whalePlan() {
  const { page, play } = book([6, 8, 7, 10])
  play(9, [is('mercy', 100)], t('寄给你的，\n接住吧。', 'Here.\nFor you.', 'きみに\nあげる。'), {
    notice: t('可以道别', 'Say goodbye', '見送れる'),
    look: {
      gauge: { fill: '#6eecd2' },
      target: { mercy: '#ffee5f' },
      bubble: { background: '#ffffc5' },
    },
  })
  play(
    6,
    [is('round')],
    t(
      '纸鱼怕生。\n轻轻擦过就好。',
      'Shy paper fish.\nBrush past\ngently.',
      '紙の魚だよ。\nそっとかすめて。',
    ),
    {
      notice: t('纸鱼洄游', 'Paper tide', '紙の魚'),
      look: { bubble: { background: '#edffff' }, gauge: { fill: '#4bcdff', ticks: 2 } },
    },
  )
  play(
    10,
    [is('wireB', 0), is('round', 2)],
    t(
      '小船要翻了！\n听到铃声\n再跳一次。',
      'The boat tips!\nJump again\nafter the bell.',
      '舟が返る！\n鈴のあとも\nひと跳び。',
    ),
    {
      menu: 'reverse',
      menuLine: t(
        '船翻了。菜单方向反转，TP 往下流。',
        'Capsized! Menu controls reverse. TP flows down.',
        '舟が転覆！ メニュー操作が逆になり、TP が下へ流れる。',
      ),
      notice: t('倒悬', 'Capsized', '転覆'),
      look: {
        gauge: { flow: 'down', fill: '#69cdff', ticks: 1 },
        strike: { direction: 'reverse' },
        bubble: { background: '#cee9ff' },
      },
    },
  )
  play(
    7,
    [is('round', 2)],
    t('前排有火星！\n射断引线。', 'Sparks!\nShoot out\nthe fuses.', '火の粉だ！\n導火線を撃って。'),
    {
      notice: t('引线', 'Fuse', '導火線'),
      look: {
        bubble: { background: '#ffdeba' },
        gauge: { fill: '#ff8757', ticks: 4 },
        target: { hp: '#ff9070' },
      },
    },
  )
  play(
    8,
    [is('phase', 3)],
    t('沿着绳子\n一口气冲过去！', 'Dash along\nthe cord!', '糸に沿って\nダッシュ！'),
    {
      limit: 1,
      notice: t('灯线', 'Light cord', '灯りの糸'),
      look: {
        gauge: { flow: 'right', x: 12, y: 6, width: 17, height: 173, fill: '#ff86bb', ticks: 3 },
        bubble: { background: '#ffe8ff' },
      },
    },
  )
  play(
    7,
    [is('wireB', 0)],
    t('帮我灭了\n这几朵火。', 'Please put\nthese out.', '火を消すのを\n手伝って。'),
    { limit: 1 },
  )
  play(
    10,
    [is('wireB')],
    t('海在上面？\n脚要往哪搁？', 'The sea is up?\nWhere do my\nfeet go?', '海が上？\n足はどこに？'),
    { limit: 1, look: { gauge: { flow: 'down', fill: '#55cfff' } } },
  )
  return page
}
