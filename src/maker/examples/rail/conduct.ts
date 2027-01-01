/** @file 两位检票员各看各的记忆。先看同伴的结果，再看玩家手里的票和本轮操作。 */
import { book, act, is, missing, safe } from '../plans.ts'
import { t } from './language.ts'

export function sharp() {
  const { play, page } = book([0, 1])
  const mate = 'enemy-1'
  play(2, missing(mate), t('我能把时间\n拨回去。', 'I can turn\nit back.', '時間を\n巻き戻せば。'), {
    mode: 'any',
    target: 'strongest',
    menu: 'reverse',
    notice: t('逆转', 'Rewind', '逆回転'),
    menuLine: t(
      '表针反着走。用 {bind:key.ok=Z} 冲过齿轮。',
      'The hands turn back. Dash through gears with {bind:key.ok=Z}.',
      '針が逆に進む。{bind:key.ok=Ｚ}で歯車をすり抜けよう。',
    ),
    look: {
      gauge: { flow: 'down', fill: '#87dafa', ticks: 6 },
      aim: { shape: 'brackets', color: '#ff8159' },
      bubble: { background: '#ffe1d4' },
      target: { forecast: 'candidates' },
    },
  })
  play(
    3,
    safe(mate),
    t('她先下车了？\n又忘带伞。', 'She got off?\nNo umbrella?', 'もう降りた？\n傘はここだよ。'),
    {
      mode: 'any',
      limit: 1,
      notice: t('忘了报时', 'Off duty', '非番'),
    },
  )
  play(
    'rest',
    [is('spareable')],
    t('多停一分钟。\n我来签字。', 'One minute.\nI’ll sign.', '一分だけ。\n私が署名を。'),
    { notice: t('准许停靠', 'Approved', '停車許可') },
  )
  play(
    0,
    [act(1)],
    t('你那只表……\n哪里买的？', 'That watch.\nWhere did you\nget it?', 'その時計、\nどこで？'),
    {
      limit: 1,
      notice: t('慢一分', 'One late', '一分遅れ'),
      menuLine: t(
        '铃羽看向微光。表盘上的九还没亮。',
        'Pip looks at Lumen. Only the nine is dark.',
        'リンはルメを見た。９だけ光っていない。',
      ),
    },
  )
  play(
    0,
    [is('round'), is('wireF')],
    t('为他等过一次\n还不够吗？', 'You waited\nfor him once\nalready.', 'もう一度\n待てと？'),
  )
  play(0, [is('round')], t('此车不停\n九号站。', 'No stop\nat Nine.', '九番は\n通過です。'))
  play(
    1,
    [is('round', 2)],
    t('快看指针。\n别看我。', 'Watch the\nhands. Not me.', '針を見て。\n私でなく。'),
    { target: 'rotate', look: { aim: { shape: 'diamond', side: 'top' } } },
  )
  return page
}
export function snips() {
  const { play, page } = book([4, 5])
  const mate = 'enemy-0'
  play(
    6,
    missing(mate),
    t('那你说！\n现在几点？', 'Well? What\ntime is it?', 'じゃあ今、\n何時なの？'),
    {
      mode: 'any',
      target: 'rotate',
      notice: t('撕票', 'Tearing', '破る'),
      menuLine: t(
        '按住 {bind:key.ok=Z} 击碎废票。别让它裂开。',
        'Hold {bind:key.ok=Z} to shoot the tickets before they split.',
        '{bind:key.ok=Ｚ}長押し。散らばる前にきっぷを撃とう。',
      ),
      look: {
        gauge: { fill: '#fd7168', ticks: 4 },
        aim: { shape: 'chevron', color: '#76fff1' },
        target: { mercy: '#85ffeb' },
        bubble: { background: '#bdfafa' },
      },
    },
  )
  play(7, safe(mate), t('他走得好快。\n等一等呀！', 'He’s quick.\nWait for me!', '速いよ。\n待って！'), {
    mode: 'any',
    limit: 1,
  })
  play(
    'rest',
    [is('spareable')],
    t('咔。\n九号，到了。', 'Snip.\nPlatform Nine.', 'パチン。\n九番です。'),
    {
      notice: t('通行', 'Valid', '有効'),
    },
  )
  play(
    5,
    [is('wireJ')],
    t('那张票……\n我认得。', 'That ticket…\nI know it.', 'そのきっぷ、\n知ってる。'),
    { limit: 1, notice: t('记起了', 'Remembers', '記憶') },
  )
  play(
    4,
    [is('round')],
    t('贴着票边飞！\n别撞上。', 'Skim a ticket.\nDon’t hit it!', 'きっぷを\nかすめて！'),
    { notice: t('留意票根', 'Keep stub', '半券') },
  )
  play(5, [is('round', 2)], t('它们在找巢。', 'Looking for\ntheir nest.', '巣を\n探してる。'), {
    target: 'rotate',
  })
  return page
}
