/** @file 《散场以后》的片名、角色和物件用语。短标签供编辑器和游戏场景共用。 */
import { starterLines } from '../defaults.ts'
import type { Locale, Lines } from '../project/draft.ts'
import type { Translation } from '../project/schema.ts'

export const t = (zh: string, en: string, ja: string): Translation => ({ 'zh-CN': zh, en, ja })
export const label = {
  wanFace: t('阿晚 · 近景', 'Wan · Portrait', 'ヨイ・顔'),
  kipFace: t('阿剪 · 近景', 'Kip · Portrait', 'キリ・顔'),
  usherFace: t('检票鹭 · 近景', 'Ticket Heron · Portrait', 'もぎりサギ・顔'),
  crabFace: t('留声蟹 · 近景', 'Phonocrab · Portrait', '蓄音ガニ・顔'),
  operatorFace: t('放映员 · 近景', 'Projectionist · Portrait', '映写技師・顔'),
  facade: t('星星电影院', 'The Aster', '星座キネマ'),
  audience: t('七排七座', 'Row 7, Seat 7', '七列七番'),
  booth: t('剪辑室', 'Cutting room', '編集室'),
  silver: t('银幕背后', 'Behind the screen', 'スクリーンの裏'),
  carpet: t('过道', 'Aisle', '通路'),
  pavement: t('雨后街灯', 'Wet pavement', '雨上がりの舗道'),
  heron: t('检票鹭', 'Ticket Heron', 'もぎりサギ'),
  seat: t('七号座', 'Seat Seven', '七番シート'),
  echo: t('留声蟹', 'Phonocrab', '蓄音ガニ'),
  operator: t('放映员', 'Projectionist', '映写技師'),
  portal: t('出口灯牌', 'Exit light', '出口灯'),
  remnants: t('场记道具', 'Stage dressing', '舞台の小道具'),
  bolts: t('两枚螺钉', 'Two bolts', 'ねじ二本'),
  lost: t('破唱片', 'Broken record', '割れたレコード'),
  lamp: t('留灯', 'Ghost light', '残り灯'),
  departure: t('末班车', 'Last train', '終電'),
  reflection: t('车窗', 'Reflection', '窓の影'),
  poster: t('拆迁告示', 'Closing notice', '閉館のお知らせ'),
  tin: t('胶片盒', 'Film tin', 'フィルム缶'),
  desk: t('剪辑台', 'Splicer', '編集台'),
  reel: t('七秒', 'Seven seconds', '七秒間'),
  call: t('放映铃', 'Call bell', '開映ベル'),
  page: t('留言簿', 'Guest book', '寄せ書き'),
  ticket: t('票根', 'Ticket stub', '半券'),
  stamp: t('打孔', 'Punch ticket', '穴をあける'),
  fold: t('把两张票叠起来', 'Line up stubs', '半券を重ねる'),
  hush: t('轻轻坐下', 'Sit gently', 'そっと座る'),
  pair: t('挪出一个空位', 'Make room', '席をつめる'),
  song: t('按住唱针', 'Hold needle', '針を押さえる'),
  wind: t('反转唱片', 'Spin back', '逆回転'),
  crank: t('转动手柄', 'Turn crank', 'ハンドルを回す'),
  splice: t('接上断片', 'Splice', 'つなぐ'),
  wait: t('等等再关灯', 'Leave light on', '灯りを残す'),
  window: t('靠窗', 'By the window', '窓ぎわ'),
  aisle: t('靠过道', 'On the aisle', '通路側'),
  friend: t('阿剪', 'Kip', 'キリ'),
  hero: t('阿晚', 'Wan', 'ヨイ'),
}
const base = {
  title: t('散场以后', 'One More Frame', 'エンドロールのあとで'),
  hero: label.hero,
  friend: label.friend,
  guide: label.heron,
  moth: label.heron,
  hello: t(
    '两张票，一卷七秒的胶片。开场时间写在票背面。',
    'Two tickets. Seven seconds of film. Showtime on the back.',
    '切符は二枚。フィルムは七秒。開映時刻は裏に。',
  ),
  yes: label.window,
  no: label.aisle,
  safe: t('检票口的灯还亮着。', 'The booth light is still on.', '窓口の灯りがついている。'),
  quiet: t('没人在门口等了。', 'Nobody is waiting by the door.', '入り口にはもう誰もいない。'),
  taunt: t('一张票\n一位观众！', 'One viewer\nper ticket!', 'きっぷ一枚で\nおひとり様！'),
  flavor: t(
    '一个数票，一个数人。数来数去都对不上。',
    'One counts tickets. One counts heads. The numbers never match.',
    '切符の数とお客の数。何度数えても合わない。',
  ),
  rain: t('换卷', 'Changeover', '巻き替え'),
} satisfies Record<Exclude<keyof Lines, 'dance' | 'sing'>, Translation>

export const filmLines = Object.fromEntries(
  (['zh-CN', 'en', 'ja'] as const).map((tag) => [
    tag,
    {
      ...starterLines(tag),
      ...Object.fromEntries(Object.entries(base).map(([key, line]) => [key, line[tag]])),
    },
  ]),
) as Record<Locale, Lines>
