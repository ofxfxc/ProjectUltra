/** @file 年休簿、月台与回程。到站前可折返，回来的乘客不会再领一次票。 */
import type { Speech } from '../project/speech.ts'
import { bubble, is } from './holiday-story.ts'
import { sign, t } from './holiday-lines.ts'
import { holidayRail } from './holiday-reel.ts'

const mica = { name: sign.mica, face: 'ally', voice: 7 } as const
const tang = { name: sign.tang, face: 'hero', voice: 3 } as const

/** @brief 签字看 J、K 两个岗位的结果。按下选择键才决定 H 和 G。 */
export function book(): Speech[] {
  const rows: Speech[] = [
    {
      tests: [is('L'), is('H')],
      text: t(
        '同行票夹在这里，剪了两个孔。\n对着月亮看，像一双眼睛。',
        'The ticket has two holes.\nAgainst the moon they look like eyes.',
        'ペア乗車券の二つの穴。\n月にかざすと、目みたいだ。',
      ),
    },
    {
      tests: [is('L'), is('H', true)],
      text: t(
        '年休簿里夹着小墨画的地图。\n最远那站，画着你家厨房的窗户。',
        'Mica left a map in the book.\nThe last stop is your kitchen window.',
        'スミの描いた路線図がはさんである。\n終点は、うちの台所の窓。',
      ),
    },
    {
      tests: [is('G'), is('L', true)],
      text: t(
        '末班车停在右边的十三号站。',
        'Last car at Platform 13, to the right.',
        '最終便は右の十三番のりばです。',
      ),
    },
    {
      tests: [is('G', true), is('J'), is('K')],
      text: t(
        '年休簿上，沾着一枚圆圆的印章。\n印泥没干，粘住了一片鳞。',
        'A round stamp in the leave book.\nA fish scale is stuck to the wet ink.',
        '休暇台帳に、まんまるのハンコ。\n乾く前に、うろこが一枚くっついた。',
      ),
    },
    {
      tests: [is('G', true), is('J'), is('K', true)],
      text: t(
        '签字的地方，压着一片鱼鳞。\n旁边的日期栏空着。',
        'A scale in place of a signature.\nNobody filled in the date.',
        'サインの代わりにうろこが一枚。\n日付の欄は空いている。',
      ),
    },
    {
      tests: [is('G', true), is('K'), is('J', true)],
      text: t(
        '年休簿上，整整齐齐印着今天的日期。\n风向那一栏，打了个问号。',
        'Today’s date, neatly stamped.\nUnder wind direction, a question mark.',
        '今日の日付の横に、風向きの欄。\n小さな「？」が書いてある。',
      ),
    },
    {
      tests: [is('G', true), is('J', true), is('K', true)],
      text: t(
        '年休簿摊在桌上。\n从这页起，再没有人签过字。',
        'The leave book is open.\nFrom this page on, no signatures.',
        '休暇台帳が開いている。\nこのページから、サインがひとつもない。',
      ),
    },
    {
      ...mica,
      tests: [is('G', true)],
      text: t(
        '我叫小墨。\n……写好了。原来只要写两个字。',
        'M. I. C. A.\n…Just four letters. That’s all it took.',
        'ス、ミ。\n……書けた。たった二文字でよかったんだ。',
      ),
    },
    {
      ...tang,
      tests: [is('G', true)],
      expression: 'smile',
      text: t('那，放假第一件事？', 'First thing on your day off?', 'お休みだよ。まず何をする？'),
    },
    {
      ...mica,
      tests: [is('G', true)],
      text: t(
        '坐缆车。我要坐靠窗的位子。\n一直都只能坐在你脚边。',
        'A cable car. I want a window seat.\nI always get the floor by your shoes.',
        'ゴンドラ。窓ぎわに座りたい。\nいつもトウの足もとだったから。',
      ),
    },
    {
      ...mica,
      tests: [is('G', true)],
      expression: 'smile',
      text: t('小棠，你呢？', 'How about you, Tang?', 'トウはどうする？'),
      send: { channel: 'G', write: 'on' },
      answers: [
        {
          text: t('这次我跟着你', 'I’ll follow you', '今度はわたしがついていく'),
          send: { channel: 'H', write: 'on' },
        },
        {
          text: t('我等你回来', 'I’ll wait for you', 'ここで待ってる'),
          send: { channel: 'H', write: 'off' },
        },
      ],
    },
  ]
  return rows.map(bubble)
}

/** @brief 车站与到站事件共用同一个交互。台词要先检查回程，再检查本次乘车。 */
export function aboard(): Speech[] {
  const rows: Speech[] = [
    {
      tests: [is('L')],
      text: t(
        '列车走了。\n下一班，明年见。',
        'The car is gone.\nNext departure in one year.',
        '最終便が出ました。\n次の便は、また来年。',
      ),
    },
    {
      tests: [is('G', true)],
      text: t(
        '没有车票。请在年休簿上签名。',
        'No ticket. Sign the leave book first.',
        '乗車券がありません。休暇台帳にサインを。',
      ),
    },
    {
      tests: [is('G'), is('I', true), is('L', true)],
      text: t('乘客正在赶来。', 'A passenger is on the way.', 'お客様がこちらに向かっています。'),
    },
    {
      ...mica,
      tests: [is('I'), is('L', true), is('H')],
      expression: 'smile',
      text: t(
        '快来。脚边的位置还空着呢。',
        'Hurry. There’s still room by my shoes.',
        '早く。ぼくの足もと、空いてるよ。',
      ),
    },
    {
      ...mica,
      tests: [is('I'), is('L', true), is('H', true)],
      text: t(
        '我绕一圈就回来。\n你别跟着我做动作啊。',
        'Just one loop.\nNo copying me while I’m gone, okay?',
        'ひとまわりしてくる。\nぼくのまね、しないでね。',
      ),
    },
    {
      tests: [is('I'), is('L', true), is('H')],
      reel: holidayRail(true),
      text: t(
        '下车时，小墨特意慢了半步。',
        'Getting off, Mica hangs back half a step.',
        '降りるとき、スミが半歩おくれた。',
      ),
    },
    {
      tests: [is('I'), is('L', true), is('H', true)],
      reel: holidayRail(false),
      text: t(
        '一圈是十一分钟。\n你第一次知道等自己的影子，要这么久。',
        'One loop takes eleven minutes.\nYou’ve never had to wait for your shadow.',
        '一周は十一分。\n自分の影を待つのは、こんなに長い。',
      ),
    },
    {
      ...mica,
      tests: [is('I'), is('L', true), is('P')],
      expression: 'smile',
      text: t(
        '对了。谢谢你替我收信。\n以前邮差总把我那份塞在你的信底下。',
        'Thanks for getting my mail.\nIt used to come under yours.',
        'そうだ。手紙、受け取ってくれてありがとう。いつもトウの手紙の下だったんだ。',
      ),
    },
    {
      ...tang,
      tests: [is('I'), is('L', true)],
      text: t('现在还要跟在我后面吗？', 'Still walking behind me?', 'また、わたしのうしろを歩くの？'),
    },
    {
      ...mica,
      tests: [is('I'), is('L', true)],
      expression: 'smile',
      text: t(
        '嗯。\n今天是我自己想跟的。',
        'Yeah.\nToday I feel like it.',
        'うん。\n今日は、ぼくがそうしたいんだ。',
      ),
      send: { channel: 'L', write: 'on' },
    },
  ]
  return rows.map(bubble)
}
