/** @file 两张各自选招的表。相同的行动编号只在本人的招式簿里解析。 */
import { book, act, is, missing, safe } from '../plans.ts'
import { t } from './words.ts'

export function winding() {
  const { play, page } = book([1, 0, 2])
  const other = 'enemy-1'
  play(
    'rest',
    [is('spareable')],
    t(
      '尺子借你。\n走多远都行。',
      'Keep the tape.\nGo as far\nas you like.',
      '巻き尺をやる。\n好きなだけ\n歩け。',
    ),
    { notice: t('量好了', 'Measured', '採寸済み') },
  )
  play(
    3,
    missing(other),
    t('两头……\n我都得拿住。', 'I have to hold\nboth ends.', '両端を……\n私が持つ。'),
    {
      mode: 'any',
      menu: 'reverse',
      target: 'strongest',
      notice: t('失去剪刀', 'Uncut', '切れない糸'),
      menuLine: t(
        '卷先生缠住了菜单。按 {bind:key.ok=Z} 冲过红扣。',
        'Spool tangles the menu. Dash through buttons with {bind:key.ok=Z}.',
        'メニューに糸が絡んだ。{bind:key.ok=Ｚ}でボタンをすり抜けよう。',
      ),
      look: {
        aim: { shape: 'brackets', color: '#ff9281' },
        gauge: { flow: 'down', ticks: 8, fill: '#ff6744' },
        bubble: { background: '#ffdfcd' },
      },
    },
  )
  play(
    4,
    safe(other),
    t('给她带杯茶。\n别放糖。', 'Take her tea.\nNo sugar.', 'お茶を頼む。\n砂糖抜きだ。'),
    { mode: 'any', limit: 1, notice: t('递顶针', 'Thimbles', '指ぬき') },
  )
  play(
    2,
    [is('wireH'), is('present', 2)],
    t('拉紧。\n别松手。', 'Pull tight.\nDon’t let go.', 'しっかり。\n離すな。'),
    {
      notice: t('拉紧', 'Taut', '張る'),
      limit: 1,
      menuLine: t(
        '红线绷紧了。对小裁使用「剪下线尾」。',
        'The thread is taut. Try Snip the tail on Scissorfin.',
        '糸が張った。チョキに「糸を切る」を使おう。',
      ),
    },
  )
  play(1, [act(4)], t('九十七……\n九十八……', 'Ninety-seven…\nNinety-eight…', '九十七……\n九十八……'), {
    limit: 2,
  })
  play(
    0,
    [is('round')],
    t(
      '绕手腕一圈。\n别太紧。',
      'Once around\nyour wrist.\nNot too tight.',
      '手首に一巻き。\nきつすぎず。',
    ),
    {
      menuLine: t(
        '擦过一枚红扣，或替卷先生拉住线头。',
        'Graze a red button or hold the end for Mr. Spool.',
        '赤いボタンをかすめるか、マキさんの糸を持とう。',
      ),
    },
  )
  play(
    1,
    [is('round', 2)],
    t('我的尺子\n没有零。', 'My tape has\nno zero.', '私の巻き尺に\nゼロはない。'),
  )
  return page
}
export function cutting() {
  const { play, page } = book([5, 6, 7])
  const other = 'enemy-0'
  play(
    'rest',
    [is('spareable')],
    t('我只剪线。\n影子不剪。', 'Just thread.\nNo shadows.', '切るのは糸。\n影は切らない。'),
    { notice: t('合上了', 'Folded', '閉じた') },
  )
  play(8, missing(other), t('谁来收线？', 'Who winds\nit up now?', '誰が巻くの？'), {
    mode: 'any',
    target: 'rotate',
    notice: t('断线', 'Severed', '糸切れ'),
    menuLine: t(
      '纸卷会裂开。移到左上，点按 {bind:key.ok=Z} 向右射击。',
      'Move up and left. Tap {bind:key.ok=Z} to fire right before the rolls split.',
      '左上へ移動。{bind:key.ok=Ｚ}を押して右に撃ち、巻物がほどける前に落とそう。',
    ),
    menu: 'drift',
    look: {
      bubble: { background: '#ffeaf1', size: 20 },
      gauge: { fill: '#f766a7', ticks: 4 },
      target: { hp: '#ff9398' },
    },
  })
  play(9, safe(other), t('不放糖！\n我知道！', 'No sugar!\nI know!', '砂糖なし！\n知ってる！'), {
    mode: 'any',
    limit: 1,
    notice: t('送行', 'Farewell', 'お見送り'),
  })
  play(7, [is('wireH')], t('让我剪！', 'Let me snip!', '切らせて！'), {
    lock: 'attack',
    limit: 1,
    notice: t('收走剑', 'Disarmed', '剣を預かる'),
    lockHint: t(
      '你的剑被别在衣领上。再过一回合就会松开。',
      'Your blade is pinned to your collar for one turn.',
      '剣が襟に留められた。次のターンに外れる。',
    ),
    menuLine: t(
      '小裁别住了剑。线绷得笔直，正好「剪下线尾」。',
      'Your blade is pinned. Snip the tail while the thread is taut.',
      '剣を留められた。糸が張った今が切りどき。',
    ),
    look: { gauge: { fill: '#ffa223', ticks: 5 }, card: { shield: '#9cfbe9' } },
  })
  play(5, [act(1)], t('再比一次！\n这回我出……', 'Again!\nThis time I’ll…', 'もう一回！\n今度こそ……'), {
    limit: 1,
  })
  play(5, [is('round')], t('太紧就剪掉。', 'Too tight?\nSnip it off.', 'きつければ\n切ればいい。'))
  play(
    6,
    [is('round', 2)],
    t('有啊。\n我剪掉了。', 'It did.\nI cut it off.', 'あったよ。\n私が切った。'),
  )
  return page
}
