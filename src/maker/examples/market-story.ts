/** @file 进场先后不固定。从点心摊或鼓手处都能找到取票口，再来时按票根和结算选句。 */
import type { PatchKey } from '../project/ground.ts'
import type { Channel } from '../project/signals.ts'
import type { Speech } from '../project/speech.ts'
import { label, t } from './market-lines.ts'

export const is = (key: PatchKey, off = false) => ({ key, off })
export const mark = (channel: Channel, on = true) => ({
  channel,
  write: on ? ('on' as const) : ('off' as const),
})

export const role = {
  reed: { name: label.reed, face: 'hero', voice: 3 },
  kit: { name: label.kit, face: 'ally', voice: 7 },
  cook: { name: label.cook, face: 'portrait/prop-cook', voice: 2 },
  crab: { name: label.drummer, face: 'portrait/prop-drummer', voice: 5 },
  whale: { name: label.whale, face: 'portrait/prop-whale', voice: 6, speed: 24 },
  ticket: { name: label.ticket, voice: 4 },
} as const

export function line(row: Speech): Speech {
  const partner = row.face === 'ally' || row.face === role.crab.face
  return {
    ...row,
    panel: {
      dock: 'top',
      height: row.answers ? 187 : 148,
      size: 22,
      choiceSize: 19,
      portraitSize: 88,
      speakerColor: partner ? '#90ffe0' : '#ffe393',
      ...(partner ? { portraitSide: 'right' } : {}),
      ...row.panel,
    },
  }
}

export function kitchen(): Speech[] {
  const rows: Speech[] = [
    {
      ...role.kit,
      tests: [is('A', true)],
      expression: 'shock',
      text: t(
        '芦，右边蓝棚子在打嗝。\n每打一次，就吐一张票。',
        'Reed, that blue booth on the right has hiccups.\nA ticket comes out every time.',
        'アシ、右の青い屋台がしゃっくりしてる。\n一回ごとに切符が出るよ。',
      ),
      send: mark('F'),
    },
    {
      ...role.reed,
      tests: [is('A', true)],
      expression: 'smile',
      text: t(
        '快去接。治好了就没票了。',
        'Catch one before it gets better.',
        '治る前に、一枚もらおう。',
      ),
    },
    {
      ...role.kit,
      tests: [is('A'), is('done', true)],
      text: t(
        '还差两个章。团子摊前那两位，谁有空就找谁。',
        'We need two stamps. Ask either of the two by the dumpling stall.',
        '判子が二ついるよ。だんご屋の前の二人に聞いてみよう。',
      ),
    },
    {
      tests: [is('done'), is('O', true)],
      text: t(
        '一枚圆的，一枚带着钳子印。',
        'One round stamp. One shaped like a claw.',
        '一つはまん丸。もう一つはハサミの跡。',
      ),
    },
    {
      ...role.kit,
      tests: [is('done'), is('O')],
      expression: 'smile',
      text: t(
        '章齐啦。沿着红箭头走，过了回声桥就是戏台。',
        'Both stamps! Follow the red arrows. The stage is across Echo Bridge.',
        'そろった！　赤い矢印の先、こだま橋を渡ると舞台だよ。',
      ),
    },
  ]
  return rows.map(line)
}

export function ticket(): Speech[] {
  const first = [is('A', true)]
  const rows: Speech[] = [
    {
      ...role.ticket,
      tests: [is('A'), is('done', true)],
      text: t(
        '请去左边团子摊盖章。\n请勿用团子代替印泥。',
        'Get stamped at the dumpling stall on the left.\nDumplings are not ink pads.',
        '左のだんご屋で判子をどうぞ。\nだんごは朱肉ではありません。',
      ),
    },
    {
      ...role.ticket,
      tests: [is('done')],
      text: t(
        '嗝。\n回声桥，沿红箭头走。',
        'Hic.\nTake the red arrows to Echo Bridge.',
        'ひっく。\nこだま橋は赤い矢印の先です。',
      ),
    },
    {
      ...role.ticket,
      tests: first,
      manner: 'shake',
      text: t('嗝。\n第一排，三张。', 'Hic.\nFront row. Three tickets.', 'ひっく。\n最前列、三枚。'),
    },
    {
      ...role.kit,
      tests: first,
      expression: 'shock',
      text: t(
        '可我们只有两个啊。\n尾巴也收钱？',
        'There’s only two of us.\nDo I have to pay for my tail?',
        '二人だよ。\nしっぽも有料なの？',
      ),
    },
    {
      tests: first,
      text: t(
        '第三张比前两张薄。背面有一小行铅笔字。\n「想从下面看一次烟花。」',
        'On the third ticket, a faint pencil note.\n“Just once, I’d like to see fireworks from below.”',
        '三枚目の裏に、薄い鉛筆の字。\n「一度、下から花火を見てみたい。」',
      ),
    },
    {
      ...role.reed,
      tests: first,
      text: t('要怎么回信呢？', 'What should we send back?', 'なんて返事しよう？'),
      answers: [
        { text: t('写上「给你留座」', 'Save them a seat', '席を取っておく'), send: mark('B') },
        { text: t('折成小船寄出去', 'Fold a paper boat', '舟に折って流す'), send: mark('B', false) },
      ],
    },
    {
      ...role.kit,
      tests: [...first, is('B')],
      expression: 'smile',
      text: t(
        '那我坐过道。万一它尾巴比我的还大呢。',
        'I’ll take the aisle. Their tail might be bigger than mine.',
        'ぼくは通路側ね。ぼくより大きなしっぽかもしれないし。',
      ),
    },
    {
      ...role.kit,
      tests: [...first, is('B', true)],
      expression: 'smile',
      text: t(
        '这样一来，住在水里的也能来。',
        'Now even someone out at sea can come.',
        'これなら、海にいる子も来られるね。',
      ),
    },
    {
      ...role.ticket,
      tests: first,
      text: t(
        '请找左边团子摊前的团团和锵仔盖章。\n……嗝。',
        'Puff and Clack have the stamps.\nBy the dumpling stall, on the left. …Hic.',
        '判子は左のだんご屋の前。モチとカン吉まで。\n……ひっく。',
      ),
      send: mark('A'),
    },
  ]
  return rows.map(line)
}

export function meet(drumFirst: boolean): Speech[] {
  const cook = {
    ...role.cook,
    text: t(
      '两枚章，老规矩。\n我抛，接住三颗！',
      'Two stamps, same game.\nI toss. You catch three!',
      '判子は二つ。いつもの勝負だよ。\n投げるから、三つ受けてね！',
    ),
  }
  const crab = {
    ...role.crab,
    text: t(
      '咚咚！\n我敲两下，回我一下！',
      'Boom boom!\nI play two. You play one!',
      'ドンドン！\n二つ打ったら、一つ返せ！',
    ),
  }
  const yes = [is('A')]
  const rows: Speech[] = [
    {
      ...(drumFirst ? role.crab : role.cook),
      tests: [is('A', true)],
      text: t(
        '先去右边蓝棚子拿票。\n你听，嗝，又一张。',
        'Get a ticket at the blue booth first.\nHear that? Hic. There goes another.',
        '先に右の青い屋台で切符をもらって。\nほら、ひっく。また一枚。',
      ),
    },
    ...(drumFirst ? [crab, cook] : [cook, crab]).map((r) => ({ ...r, tests: yes })),
    { ...role.reed, tests: yes, text: t('要是没接住呢？', 'And if we miss?', '落としたら？') },
    {
      ...role.cook,
      tests: yes,
      manner: 'gold',
      text: t('海里的也得吃晚饭呀。', 'The fish have to eat, too.', '魚だって、おなかすくでしょ。'),
      challenge: true,
    },
  ]
  return rows.map(line)
}

export function echo(): Speech[] {
  const rows: Speech[] = [
    {
      ...role.kit,
      tests: [is('E', true)],
      expression: 'smile',
      text: t(
        '你跑过右边的鞋印。我来踩爪印！\n看不清的话，按 {bind:key.next=V} 或点视角箭头。',
        'Run over the clogs on the right. I’ll take the paws!\nPress {bind:key.next=V} or tap the view arrows for a better look.',
        '右の下駄の上を歩いて。肉球はぼく！\n見えにくいときは {bind:key.next=V} か視点ボタンだよ。',
      ),
    },
    {
      ...role.kit,
      tests: [is('E')],
      text: t(
        '你听，木头记住咱们的脚步了。',
        'Hear that? The wood remembers our feet.',
        'ほら、板が足音を覚えてる。',
      ),
    },
  ]
  return rows.map(line)
}
