/** @file 来电和回程。接线、承诺及结尾由三组独立标记控制，再来时不会重演。 */
import { labels as l, phrase as t, both } from './depth-lines.ts'
import type { Speech, TestFlag } from '../project/speech.ts'
import type { Channel } from '../project/signals.ts'
import type { PatchKey } from '../project/ground.ts'

export const on = (key: PatchKey): TestFlag => ({ key })
export const off = (key: PatchKey): TestFlag => ({ key, off: true })
export const raise = (channel: Channel) => ({ channel, write: 'on' as const })
const crab = { name: l.phone, voice: 2, face: 'self' as const, speed: 35 }
const ring = { name: l.caller, voice: 9, speed: 23, manner: 'wave' as const }
const last: Speech[] = [
  {
    tests: [on('F')],
    text: t(
      '值班蟹把听筒放在耳边。\n这次，里面传来海的声音。',
      'Call Crab holds the receiver to its ear.\nThis time it hears the sea.',
      '当番ガニが受話器を耳にあてた。\n今度は、海の音がした。',
    ),
  },
  {
    ...crab,
    tests: [on('D'), off('F')],
    text: t(
      '喂？喂？\n奇怪，这通电话怎么从我背上，打到我背上来了？',
      'Hello? Hello?\nHow did someone on my back manage to call my back?',
      'もしもし？ あれ？\nボクの背中から、ボクの背中に電話が来てるぞ。',
    ),
  },
  {
    name: l.raincoat,
    voice: 9,
    tests: [on('D'), on('safe'), off('F')],
    speed: 22,
    text: t(
      '明天借我的时候，两个人都往中间靠一点，好吗？\n我比以前小了一号。',
      'When you take me out tomorrow, stand a little closer together, all right?\nI shrank a bit.',
      '明日、わたしをさすときは、ふたりとも少し真ん中に寄ってね。\nちょっと縮んじゃったから。',
    ),
  },
  {
    tests: [on('D'), on('quiet'), off('F')],
    text: t(
      '听筒里传来纸张抚平的声音。\n那张预报上，除了“晴”字，什么也没有。',
      'Through the receiver, the sound of paper being smoothed out.\nOne word on the forecast. Clear.',
      '受話器のむこうで、紙をのばす音がした。\n予報には「晴れ」とひとこと。',
    ),
  },
  { tests: [on('D'), on('safe'), off('F')], text: both('safe'), manner: 'gold', send: raise('F') },
  { tests: [on('D'), on('quiet'), off('F')], text: both('quiet'), send: raise('F') },
]
export const call: Speech[] = [
  ...last,
  {
    ...crab,
    tests: [on('A'), off('D'), off('done')],
    text: t(
      '右边那扇门。踩亮观测廊的踏板，再去放球台找纸雨燕。\n别踩到鲸。',
      'East door. Light the floor switch in the gallery. Ask Raincheck up on the balloon deck.\nMind the whale.',
      '右のドアだよ。回廊の床のスイッチを踏んで、放球台のアメツバメに聞いてみて。\nクジラを踏まないように。',
    ),
  },
  {
    ...crab,
    tests: [on('done'), off('D')],
    text: t(
      '电话一直没挂。\n等一下……你们把谁留在晒衣场了？',
      'The line’s still open.\nHang on. Who did you leave in the drying yard?',
      'まだ電話がつながってる。\nねえ、物干し場にだれか忘れてきてない？',
    ),
  },
  {
    ...crab,
    tests: [off('A')],
    text: t(
      '嘘。\n一通长途，从海面上打来的。',
      'Shh.\nLong distance. All the way from upstairs.',
      'しっ。\n海の上から、市外電話だよ。',
    ),
  },
  {
    ...ring,
    tests: [off('A')],
    text: both('hello'),
    answers: [
      {
        text: t('下在哪儿？', 'Where?', 'どこに？'),
        reply: t(
          '旧晒衣场。靠海的那一边。',
          'The old drying yard. On the side facing the sea.',
          '古い物干し場です。海に面したほう。',
        ),
      },
      {
        text: t('这里是海底。', 'We’re underwater.', 'ここ、海の底だよ。'),
        reply: t(
          '我知道。你们沉下去以后，我的电话费就贵了好多。',
          'I know. Ever since you sank, my phone bill has been awful.',
          '知ってます。そちらが沈んでから、電話代がすごく高いんです。',
        ),
      },
    ],
  },
  {
    ...ring,
    tests: [off('A')],
    text: t(
      '从前每次下雨，都有人来晒衣场接我。\n好久没下了。',
      'Every time it rained, someone used to come and get me from the drying yard.\nIt’s been a while.',
      '雨のたびに、だれかが物干し場まで迎えにきてくれました。\nずいぶん、降ってないんです。',
    ),
    answers: [
      {
        text: both('yes'),
        reply: t(
          '……那，我就再等一会儿。',
          '…Then I’ll wait a little longer.',
          '……じゃあ、もう少し待ってます。',
        ),
        send: raise('H'),
      },
      {
        text: both('no'),
        reply: t(
          '打开放球台东边的门。\n门口很窄。',
          'Through the east door of the balloon deck.\nIt’s a bit narrow.',
          '放球台の東のドアを開けてください。\nちょっと狭いんです。',
        ),
      },
    ],
  },
  {
    ...crab,
    tests: [off('A')],
    text: t(
      '东门给你们开了。踩亮观测廊里的踏板就能过桥。\n明天的天气在纸雨燕手上。',
      'East door’s open. Step on the switch in the gallery to raise the bridge.\nRaincheck has tomorrow’s forecast.',
      '東のドア、開けといたよ。回廊のスイッチを踏めば橋がかかる。\n明日の天気はアメツバメが持ってるよ。',
    ),
    send: raise('A'),
  },
]
