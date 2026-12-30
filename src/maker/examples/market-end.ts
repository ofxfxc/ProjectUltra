/** @file 演出前看票根，演出后按在场者和战果选结局。回去再来可以和每位客人单独说话。 */
import type { Speech } from '../project/speech.ts'
import { is, line, mark, role } from './market-story.ts'
import { curtain, type Route } from './market-reel.ts'
import { t } from './market-lines.ts'

export function show(): Speech[] {
  const first = [is('G', true)],
    late = [is('G'), is('I', true)]
  const rows: Speech[] = [
    {
      ...role.whale,
      tests: first,
      text: t(
        '请问……\n刚才是不是有一张没写名字的票？',
        'Excuse me…\nWas there a ticket without a name?',
        'あの……\n名前のない切符、ありませんでしたか。',
      ),
    },
    {
      ...role.kit,
      tests: [...first, is('B')],
      expression: 'smile',
      text: t(
        '有。第一排正中间，留给你了。',
        'Yes. Front and center. It’s yours.',
        'あるよ。最前列の真ん中、取ってある。',
      ),
    },
    {
      ...role.kit,
      tests: [...first, is('B', true)],
      expression: 'shock',
      text: t(
        '有是有。我把它折成船了。\n现在大概快到外海了……',
        'Well, yes. I folded it into a boat.\nIt’s probably out at sea by now…',
        'あったけど、舟に折って流しちゃった。\nもう沖の方かな……',
      ),
    },
    {
      ...role.whale,
      tests: [...first, is('B', true)],
      text: t('嗯，撞了我两回。', 'Yes. It bumped into me twice.', 'うん。二回ぶつかりました。'),
    },
    {
      ...role.reed,
      tests: first,
      text: t(
        '那，你下来吧。\n烟花就要开始了。',
        'Come down.\nThe fireworks are about to start.',
        '降りておいでよ。\nもうすぐ花火だよ。',
      ),
    },
    {
      ...role.whale,
      tests: first,
      text: t(
        '麻烦先帮我解开这些线。\n这么多人抬头看我，都没看见这个结。',
        'Could you undo these strings?\nAll those eyes on me and nobody saw the knot.',
        '先に糸をほどいてもらえますか。\n何年も見上げられて、結び目にはだれも気づかなくて。',
      ),
      challenge: true,
      battle: 'battle-1',
    },
    {
      ...role.whale,
      tests: [...late, is('H')],
      expression: 'smile',
      text: t('原来我这么小。', 'I’m this small?', 'こんなに小さかったんだ、ぼく。'),
    },
    {
      ...role.kit,
      tests: [...late, is('H', true)],
      expression: 'sad',
      text: t(
        '灯芯断了。先放在我手心里吧。',
        'The wick snapped. Here. I’ll hold it.',
        '灯心が切れた。ほら、ぼくの手に。',
      ),
    },
    {
      tests: [is('G'), is('H'), is('B')],
      reel: curtain('seat'),
      text: t(
        '第三张票上，多了一个小小的尾印。',
        'The third ticket bears a tiny tail print.',
        '三枚目の切符に、小さなしっぽの跡。',
      ),
    },
    {
      tests: [is('G'), is('H'), is('B', true)],
      reel: curtain('boat'),
      text: t(
        '纸船靠岸时，船舷上沾了好几颗星。',
        'Stars cling to the little boat as it comes ashore.',
        '岸に着いた小舟に、星がいくつもくっついていた。',
      ),
    },
    {
      tests: [...late, is('H', true)],
      reel: curtain('dark'),
      text: t(
        '你把票压平。背面还有半行没写完的字。',
        'You smooth out the ticket. It ends halfway through a sentence.',
        '切符のしわを伸ばす。裏の言葉は、途中で切れている。',
      ),
    },
    {
      ...role.reed,
      tests: [...late, is('L')],
      text: t(
        '这个口袋放过热茶。\n你摸摸，还是暖的。',
        'I kept the hot tea in this pocket.\nFeel it. Still warm.',
        'ここにお茶を入れてたの。\nほら、ポケットがまだ温かい。',
      ),
    },
    {
      ...role.kit,
      tests: [...late, is('N')],
      expression: 'smile',
      text: t(
        '有条纸鱼藏进我袖子里了。\n……你也想坐第一排？',
        'A paper fish slipped up my sleeve.\n…You want the front row, too?',
        '袖に紙の魚がいるよ。\n……きみも最前列がいいの？',
      ),
    },
    {
      tests: late,
      text: t(
        '潮水把一排木屐印，又送回了脚边。',
        'The tide brings a row of footprints back to your feet.',
        '潮が下駄の跡を足もとまで運んできた。',
      ),
      send: mark('I'),
    },
  ]
  return rows.map((row) => line({ ...row, panel: { dock: 'bottom' } }))
}

export function after(route: Route): Speech[] {
  if (route === 'dark')
    return [
      line({
        text: t('你没有把纸灯扔掉。', 'You kept the paper lantern.', '紙の灯りは捨てずにおいた。'),
      }),
    ]
  return [
    line({
      ...role.whale,
      expression: 'smile',
      text:
        route === 'seat'
          ? t(
              '明年能不能坐最后一排？\n那儿看得见所有人。',
              'Could I sit in the back next year?\nI could see everybody from there.',
              '来年は一番うしろでいい？\nみんなが見えるから。',
            )
          : t(
              '船票上写着「当日有效」。\n明天我自己游过来。',
              'It says “Good for one day.”\nI’ll swim here tomorrow.',
              '「当日限り」だって。\n明日は泳いで来るよ。',
            ),
    }),
  ]
}
export function neighbor(crab: boolean): Speech[] {
  const mate = crab ? 'J' : 'K'
  return [
    line({
      ...(crab ? role.crab : role.cook),
      tests: [is(mate)],
      text: crab
        ? t(
            '你听。最大那一下，我没敲。',
            'Hear that big one? That wasn’t me.',
            '今の大きい音、オレじゃないぜ。',
          )
        : t(
            '刚才天上一串也是三颗。',
            'Three on a stick. Even in the sky.',
            '空にも一本、三つ刺さってたね。',
          ),
    }),
    line({
      ...(crab ? role.crab : role.cook),
      tests: [is(mate, true)],
      text: crab
        ? t(
            '我这里只有一根鼓槌了。\n另一根，借人串团子去了。',
            'I’ve only got one stick.\nLent the other out for dumplings.',
            'バチが一本しかないんだ。\nもう一本は、だんごの串に貸した。',
          )
        : t(
            '鼓声停了，我也不用赶着翻面了。',
            'No beat to keep. I can take my time turning these.',
            '太鼓が鳴らないから、返すのを急がなくていいんだ。',
          ),
    }),
  ]
}
