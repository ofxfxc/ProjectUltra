/** @file 电梯里的声音和天台上的对话，台词跟随游戏当前语言。 */
import type { PatchKey } from '../project/ground.ts'
import type { SpeechStyle } from '../project/speech-style.ts'
import type { Speech } from '../project/speech.ts'
import { sign, t } from './holiday-lines.ts'

export const is = (key: PatchKey, off = false) => ({ key, off })
export const bubble = (row: Speech): Speech => {
  const panel: SpeechStyle = {
    dock: 'top',
    height: row.answers ? 182 : 150,
    ...(row.face === 'ally' ? { portraitSide: 'right', speakerColor: '#a2ffe5' as const } : {}),
  }
  return { ...row, panel: { ...panel, ...row.panel } }
}

/** @brief 第一次按键以后，换成提醒，免去重复播放。 */
export function ring(): Speech[] {
  const first: Speech[] = [
    {
      text: t(
        '楼层牌上，十二挨着十四。\n你按了按中间那颗螺丝。',
        'On the dial, 12 sits next to 14.\nYou press the screw in between.',
        '階数板の十二の次は十四。\n間のネジを押してみた。',
      ),
    },
    {
      name: sign.lift,
      voice: 5,
      text: t('叮。还差一位。', 'Ding. One more passenger, please.', 'チン。あとおひとり。'),
    },
    {
      name: sign.tang,
      voice: 3,
      expression: 'shock',
      face: 'hero',
      text: t(
        '可是我一个人住十二楼。',
        'But I’m the only one who lives on Twelve.',
        'でも、十二階に住んでるのは、わたしだけだよ。',
      ),
    },
    {
      name: sign.lift,
      voice: 5,
      text: t(
        '您身后那位，从搬来那天起就没休过假。',
        'The one behind you hasn’t had a day off since you moved in.',
        'うしろの方、お引っ越しの日から一日も休んでいません。',
      ),
    },
    {
      name: sign.mica,
      voice: 7,
      face: 'ally',
      text: t(
        '……它数到我了。\n我去踩月亮。你站在太阳上，等我。',
        '…It counted me.\nI’ll take the moon. Wait for me on the sun.',
        '……ぼくも、数に入ってる。\n月を踏んでくる。太陽の上で待ってて。',
      ),
      send: { channel: 'A', write: 'on' },
      expression: 'smile',
    },
  ]
  const rows: Speech[] = [
    {
      name: sign.mica,
      face: 'ally',
      voice: 7,
      tests: [is('A')],
      text: t('你站到太阳上就好。', 'Just stand on the sun.', '太陽の上に立ってね。'),
    },
    ...first.map((row) => ({ ...row, tests: [is('A', true)] })),
  ]
  return rows.map(bubble)
}

/** @brief 过桥前后在同一张使用说明上读到不同的字。 */
export function manual(): Speech[] {
  return [
    {
      tests: [is('E', true)],
      text: t(
        '桥昨天送去熨了。\n请按 V 或碰右上角的箭头，把屋顶摆平。',
        'The bridge is out for ironing.\nPress V or tap the arrows at the top right until the roof lies flat.',
        '橋はアイロンがけの最中です。\nV または右上の矢印で、屋上を平らにしてください。',
      ),
    },
    {
      tests: [is('E')],
      text: t(
        '桥的折痕还是很深。',
        'The bridge still has quite a crease.',
        '橋にはまだ深い折り目がある。',
      ),
    },
  ].map((row) => bubble(row))
}
/** @brief 找谁说话，谁先开口。两位同事都可以把队伍带进同一场遭遇。 */
export function shift(clockFirst = false): Speech[] {
  const clock: Speech = {
    ...desk.clock,
    text: t(
      '下一位！\n……这里怎么有一张卡，打了三百六十五个上班孔？',
      'Next!\n…Who punched in 365 times on the same card?',
      '次の方！\n……このカード、出勤の穴が三百六十五個もあるぞ。',
    ),
  }
  const fish: Speech = {
    ...desk.fin,
    text: t(
      '影子要请假？\n那谁替它上班？',
      'Your shadow wants a day off?\nWho’s covering the shift?',
      '影が休むって？\nじゃあ、だれが代わりに働くの？',
    ),
  }
  const rows: Speech[] = [
    ...(clockFirst ? [clock, fish] : [fish, clock]),
    {
      name: sign.mica,
      face: 'ally',
      voice: 7,
      expression: 'shock',
      text: t(
        '原来……还可以打下班孔？',
        'Wait… there’s a hole for going home?',
        '……帰るときにも、穴をあけるの？',
      ),
    },
    {
      ...desk.clock,
      text: t(
        '有的！就在这……\n麻烦拉一下。我卡住了。',
        'Of course! Right he—\nCould you give that a tug? I’m stuck.',
        'もちろん！　ほら、ここ……\n引っぱってくれる？　つまっちゃった。',
      ),
    },
    {
      ...desk.fin,
      text: t(
        '等一下！那头拴着我的——',
        'Wait! The other end’s tied to my—',
        '待って！　その先は、ぼくの——',
      ),
      manner: 'shake',
      challenge: true,
    },
  ]
  return rows.map(bubble)
}
const desk = {
  clock: {
    name: sign.clock,
    voice: 5,
    face: 'portrait/prop-clock',
    panel: { portraitSide: 'right', speakerColor: '#97f3ff' },
  },
  fin: { name: sign.windsock, voice: 2, face: 'portrait/prop-wind', panel: { speakerColor: '#ffd185' } },
} as const

/** @brief 只根据两张独立的出勤记录选句，搭档不在时，留在这里的人会记得。 */
export function offDuty(clock: boolean): Speech[] {
  const mate = clock ? 'J' : 'K'
  return [
    bubble({
      ...(clock ? desk.clock : desk.fin),
      tests: [is(mate)],
      text: clock
        ? t(
            '下班了。我试着不走。\n……滴。啊，又走了一秒。',
            'Off duty. I’ll stop ticking.\n…Tick. Oh. There goes a second.',
            '退勤だ。針を止めてみよう。\n……カチ。あっ、一秒進んだ。',
          )
        : t(
            '我以前以为风只往左吹。\n刚才，转过身看了看。',
            'I thought the wind only blew left.\nThen I turned around.',
            '風は左にしか吹かないと思ってた。\nさっき、振り向いてみたんだ。',
          ),
    }),
    bubble({
      ...(clock ? desk.clock : desk.fin),
      tests: [is(mate, true)],
      text: clock
        ? t(
            '以前每到整点，就有条尾巴帮我敲铃。\n今天，能帮我敲一下吗？',
            'A little tail used to ring my bell on the hour.\nCould you ring it today?',
            '時報はいつも、あのしっぽが鳴らしてた。\n今日は、きみが鳴らしてくれる？',
          )
        : t('……现在，几点了？', '…What time is it?', '……いま、何時？'),
    }),
  ]
}
export function book(): Speech[] {
  return [
    bubble({
      name: sign.mica,
      face: 'ally',
      voice: 7,
      text: t('这栏要签我的名字。', 'This space is for my name.', 'ここ、ぼくの名前を書くんだ。'),
    }),
  ]
}
