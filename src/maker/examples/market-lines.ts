/** @file 《鲸灯夜市》里的署名、招牌和通道。图集和剧情都只引用稳定键。 */
import { starterLines } from '../defaults.ts'
import { languages, type Locale, type Translation } from '../project/schema.ts'
import type { Lines } from '../project/draft.ts'

export const t = (zh: string, en: string, ja: string): Translation => ({ 'zh-CN': zh, en, ja })

export const label = {
  title: t('鲸灯夜市', 'Whalelight Fair', '鯨灯夜市'),
  entry: t('南埠 · 最后一张票', 'South Pier · Last ticket', '南桟橋・最後の一枚'),
  crossing: t('回声桥 · 两双脚', 'Echo Bridge · Two steps', 'こだま橋・ふたつの足音'),
  theater: t('海上戏台', 'The floating stage', '海の舞台'),
  evening: t('外湾 · 昼夜', 'Bay at dusk and night', '外海・夕暮れと夜'),
  veils: t('海上晚霞', 'Cloudbank', '海の夕焼け'),
  ripples: t('月下波纹', 'Ripples', '月のさざ波'),
  wharves: t('两岸灯楼', 'Shoreline', '岸辺の灯り'),
  posts: t('朱栏', 'Railings', '朱塗りの手すり'),
  garlands: t('迎客灯', 'Paper lanterns', '迎え提灯'),
  booths: t('夜市摊位', 'Stalls', '夜店'),
  boards: t('栈桥和舞台', 'Boardwalk', '桟橋と舞台'),
  steps: t('鼓、脚印和座位', 'Drum, pads and seats', '太鼓と足跡と座席'),
  glints: t('夜市小物', 'Market lights', '夜店の小物'),
  fireworks: t('烟花与回声', 'Twin fireworks', '花火とこだま'),
  reed: t('芦', 'Reed', 'アシ'),
  kit: t('栗', 'Kit', 'クリ'),
  painter: t('芦 · 蘸海', 'Reed · ink', 'アシ・海の筆'),
  courier: t('栗 · 投递', 'Kit · parcel', 'クリ・配達'),
  reedFace: t('芦 · 表情', 'Reed · portrait', 'アシ・表情'),
  kitFace: t('栗 · 表情', 'Kit · portrait', 'クリ・表情'),
  cook: t('团团', 'Puff', 'モチ'),
  drummer: t('锵仔', 'Clack', 'カン吉'),
  whale: t('鲸灯', 'Whalelight', 'クジラ灯'),
  boat: t('票根船', 'Ticket boat', '半券の舟'),
  pocket: t('鲸灯 · 掌心', 'Pocket whale', '手のひらの灯り'),
  fixtures: t('招财猫与扭蛋机', 'Lucky cat and capsules', '招き猫とカプセル'),
  save: t('招财猫 · 存档', 'Lucky cat · Save', '招き猫・セーブ'),
  vending: t('热茶扭蛋', 'Tea capsule', 'お茶カプセル'),
  kitchen: t('三色团子铺', 'Dumplings', '三色だんご屋'),
  ticket: t('自助取票', 'Ticket counter', '発券所'),
  drum: t('回声鼓', 'Echo drum', 'こだま太鼓'),
  boot: t('木屐印', 'Clogs', '下駄の跡'),
  paw: t('爪印', 'Paws', '肉球の跡'),
  seat: t('第一排', 'Front row', '最前列'),
  empty: t('空位', 'An empty seat', '空席'),
  back: t('回夜市', 'To the stalls', '夜店へ'),
  forth: t('去回声桥', 'To Echo Bridge', 'こだま橋へ'),
  stage: t('去戏台', 'To the stage', '舞台へ'),
}
const copy = {
  title: label.title,
  hero: label.reed,
  friend: label.kit,
  guide: label.ticket,
  moth: label.cook,
  hello: t(
    '票根很烫，像是刚从谁的手里接过来的。',
    'The ticket stub feels warm, as if someone just handed it to you.',
    '半券は、だれかから手渡されたように温かい。',
  ),
  yes: t('留个座', 'Save a seat', '席を取る'),
  no: t('折张船票', 'Fold a boat', '舟を折る'),
  safe: t('锅开了，鼓也开了。', 'Steam rises. So does the beat.', '湯気も太鼓も上がった。'),
  quiet: t('团子还热着。', 'The dumplings are still warm.', 'だんごはまだ温かい。'),
  taunt: t('一串三颗。\n别烫着！', 'Three to\na stick.\nHot!', '一本三つ。\n熱いよ！'),
  flavor: t(
    '鼓点一停，团子就会掉进海里。',
    'If the beat stops, the dumplings will fall into the sea.',
    '太鼓が止まったら、だんごは海へまっさかさま。',
  ),
  rain: t('团子雨', 'Dumpling rain', 'だんご雨'),
} satisfies Record<Exclude<keyof Lines, 'dance' | 'sing'>, Translation>

export const marketLines = Object.fromEntries(
  languages.map((locale) => [
    locale,
    {
      ...starterLines(locale),
      ...Object.fromEntries(Object.entries(copy).map(([key, line]) => [key, line[locale]])),
    },
  ]),
) as Record<Locale, Lines>

/** @brief 技能、步伐和结算在地图留下的记录。 */
export const legend = () => ({
  A: t('已取票', 'Ticket printed', '発券済み'),
  B: t('留了一个座', 'Seat reserved', '予約席あり'),
  C: t('木屐先响', 'Clog beat', '下駄の音'),
  D: t('爪印回应', 'Paw beat', '肉球の音'),
  E: t('浮桥合拢', 'Bridge joined', '浮き橋が完成'),
  F: t('听过招呼', 'At the gate', '出迎え済み'),
  G: t('鲸灯谢幕', 'Curtain call', '終演'),
  H: t('灯芯完好', 'Wick intact', '灯心が残った'),
  I: t('看过烟花', 'After the show', '花火のあと'),
  J: t('团团到场', 'Puff attends', 'モチが来た'),
  K: t('锵仔到场', 'Clack attends', 'カン吉が来た'),
  L: t('拿到了茶', 'Tea collected', 'お茶を拾った'),
  M: t('拧过扭蛋', 'Capsule turned', 'カプセルを回した'),
  N: t('碰到纸鱼', 'Brushed a fish', '紙の魚とすれ違う'),
  O: t('两枚章', 'Two stamps', '二つの判子'),
  P: t('验过票', 'Ticket checked', '入場済み'),
})
