/** @file 电梯里的声音和天台上的对话，台词跟随游戏当前语言。 */
import type { PatchKey } from '../project/ground.ts'
import type { SpeechStyle } from '../project/speech-style.ts'
import type { Speech } from '../project/speech.ts'
import { sign, t } from './holiday-lines.ts'

export const is = (key: PatchKey, off = false) => ({ key, off })
export const bubble = (row: Speech): Speech => {
  const panel: SpeechStyle = {
    dock: 'top',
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
export function shift(): Speech[] {
  return [
    bubble({
      name: sign.windsock,
      voice: 2,
      text: t(
        '你的影子要放假？\n那，谁替它上班？',
        'Your shadow wants a day off?\nWho’s covering the shift?',
        'きみの影が休むって？\nじゃあ、だれが代わりに働くの？',
      ),
      challenge: true,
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
