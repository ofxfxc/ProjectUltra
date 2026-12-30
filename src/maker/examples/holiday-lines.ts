/** @file 《影子放假那天》的场景词汇和队伍名称。编辑器标签可以另选语言。 */
import { starterLines } from '../defaults.ts'
import type { Locale, Lines } from '../project/draft.ts'
import type { Translation } from '../project/schema.ts'

export const t = (zh: string, en: string, ja: string): Translation => ({ 'zh-CN': zh, en, ja })
export const sign = {
  tram: t('假日线 · 车厢', 'Holiday line · carriage', '休日線・ゴンドラ'),
  platform: t('十三号站', 'Platform 13', '十三番のりば'),
  windfin: t('风向鱼 · 飞行服', 'Windfin · pilot', 'カゼノコイ・操縦士'),
  punch: t('打卡钟 · 值勤', 'Punchclock · work', 'タイムくん・当番'),
  scarf: t('流光围巾', 'Trailing scarf', '光のマフラー'),
  umbrella: t('折伞', 'Umbrella', '折りたたみ傘'),
  fixtures: t('天台杂物', 'Rooftop props', '屋上の小物'),
  linen: t('晾衣索', 'Laundry line', '物干しロープ'),
  mill: t('存档风车', 'Save pinwheel', 'セーブ風車'),
  mail: t('寄给你的茶', 'Tea by post', 'お茶の便り'),
  back: t('下楼', 'Downstairs', '階下へ'),
  forth: t('上天台', 'To the roof', '屋上へ'),
  register: t('年休簿', 'Leave book', '休暇台帳'),
  map: t('桥的说明书', 'How to cross', '橋の説明書'),
  title: t('影子放假那天', 'A Day Off', '影の休日'),
  tangFace: t('小棠 · 近景', 'Tang · portrait', 'トウ・顔'),
  micaFace: t('小墨 · 近景', 'Mica · portrait', 'スミ・顔'),
  tang: t('小棠', 'Tang', 'トウ'),
  mica: t('小墨', 'Mica', 'スミ'),
  horizon: t('晴空', 'Horizon', '夕空'),
  cirrus: t('云带', 'Cloudbank', 'すじ雲'),
  skyline: t('远楼', 'Skyline', '遠くの街'),
  blocks: t('天台', 'Blocks', 'ビル群'),
  cable: t('晚班缆车', 'Cable car', 'ロープウェイ'),
  lift: t('年休电梯', 'Holiday lift', '休暇エレベーター'),
  roof: t('候梯平台', 'Landing', '踊り場'),
  rail: t('灯栏', 'Lamp rail', '手すり'),
  plates: t('日月踏板', 'Sun & moon', '日月のスイッチ'),
  sun: t('太阳', 'Sun', '太陽'),
  moon: t('月亮', 'Moon', '月'),
  windsock: t('风向鱼', 'Windfin', 'カゼノコイ'),
  clock: t('打卡钟', 'Punchclock', 'タイムくん'),
  apartment: t('十二层 · 晚班电梯', '12 · The last lift', '十二階・最終便'),
  span: t('十三层 · 晒衣索', '13 · Washing line', '十三階・物干し場'),
  free: t('天台 · 影子的假日', 'Roof · A day off', '屋上・影の休日'),
}
const base = {
  title: sign.title,
  hero: sign.tang,
  friend: sign.mica,
  guide: sign.clock,
  moth: sign.windsock,
  hello: t('上楼请踩太阳。', 'Stand on the sun to go up.', '上へは太陽を踏んでください。'),
  yes: t('放假', 'Day off', 'お休み'),
  no: t('上班', 'Go to work', '出勤'),
  safe: t('今天没有谁迟到。', 'Nobody is late today.', '今日は、だれも遅刻しない。'),
  quiet: t('最后一班缆车也开走了。', 'The last car has left.', '最終便が行ってしまった。'),
  taunt: t('风停之前\n不许下班！', 'No breaks\nwhile the\nwind blows!', '風がやむまで\nお仕事！'),
  flavor: t(
    '绳上晾着一整排穿着鞋的影子。',
    'A row of shadows hangs out to dry. All in shoes.',
    'くつをはいた影が、ずらりと干されている。',
  ),
  rain: t('阵风', 'Gust', '突風'),
} satisfies Record<Exclude<keyof Lines, 'dance' | 'sing'>, Translation>
export const holidayLines = Object.fromEntries(
  (['zh-CN', 'en', 'ja'] as const).map((tag) => [
    tag,
    {
      ...starterLines(tag),
      ...Object.fromEntries(Object.entries(base).map(([key, line]) => [key, line[tag]])),
    },
  ]),
) as Record<Locale, Lines>

/** @brief 地图、镜头、战斗结算和对话共享同一个词表。 */
export function holidaySignals() {
  return {
    A: t('电梯认出了小墨', 'Lift counted Mica', '乗客がふたり'),
    B: t('月亮灯亮', 'Moon lit', '月が点灯'),
    C: t('站在太阳上', 'Standing on sun', '太陽に乗った'),
    D: t('电梯开门', 'Lift open', 'ドアが開いた'),
    E: t('桥已铺好', 'Bridge down', '橋が架かった'),
    F: t('跟拍小墨', 'Follow Mica', 'スミを追う'),
    G: t('已签年休簿', 'Book signed', '台帳に記入済み'),
    H: t('选择同行', 'Ride together', '一緒に乗る'),
    I: t('打开检票门', 'Ticket gate open', '改札が開いた'),
    J: t('风向鱼已休班', 'Windfin off duty', 'カゼノコイは退勤'),
    K: t('打卡钟已休班', 'Punchclock off duty', 'タイムくんは退勤'),
    L: t('坐完一圈', 'Round trip over', '一周を終えた'),
    M: t('已打开邮筒', 'Mailbox opened', '郵便箱を開けた'),
    N: t('跟到检票门', 'Track to platform', '改札まで追う'),
    P: t('已收小墨的包裹', 'Mica’s parcel collected', 'スミの荷物を受け取った'),
  }
}
