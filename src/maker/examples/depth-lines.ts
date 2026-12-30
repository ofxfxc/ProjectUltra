/** @file 《海底气象台》三语剧本。短标签供物件列表、动作编辑器和文件交换复用。 */
import type { Locale, Lines } from '../project/draft.ts'
import type { Translation } from '../project/schema.ts'

export const phrase = (zh: string, en: string, ja: string): Translation => ({ 'zh-CN': zh, en, ja })
export const weatherLines: Record<Locale, Lines> = {
  'zh-CN': {
    title: '海底气象台',
    hero: '澜',
    friend: '小烬',
    guide: '值班蟹',
    hello: '气象台吗？明天早上，能不能请你们下一场雨？\n五分钟就好。',
    yes: '我来接你',
    no: '怎么去晒衣场？',
    safe: '次日，七点整。\n气象台的屋檐下，多了两双湿鞋。',
    quiet: '次日，七点整。\n城里晾了一夜的衣服，全都干了。',
    moth: '纸雨燕',
    dance: '画一朵云',
    sing: '学雨声',
    taunt: '一滴水，就够把\n明天洇没了。',
    flavor: '纸雨燕把明天的天气叠在了翅膀里。',
    rain: '阵雨转晴',
  },
  en: {
    title: 'The Weather Below',
    hero: 'Lan',
    friend: 'Ember',
    guide: 'Call Crab',
    hello: 'Weather station? Could you please make it rain tomorrow morning?\nJust for five minutes.',
    yes: 'I’ll come get you.',
    no: 'How do I get there?',
    safe: 'Seven the next morning.\nTwo pairs of wet shoes under the eaves of the weather station.',
    quiet: 'Seven the next morning.\nEvery last shirt in town has dried overnight.',
    moth: 'Raincheck',
    dance: 'Draw a cloud',
    sing: 'Hum like rain',
    taunt: 'One drop could\nwash tomorrow\nright off the page.',
    flavor: 'Raincheck has folded tomorrow’s forecast into its wings.',
    rain: 'Passing showers',
  },
  ja: {
    title: '海底気象台',
    hero: 'ラン',
    friend: 'エン',
    guide: '当番ガニ',
    hello: '気象台ですか？ 明日の朝、雨を降らせてもらえませんか？\n五分だけでいいんです。',
    yes: '迎えに行くよ',
    no: '物干し場はどこ？',
    safe: '翌朝、七時。\n気象台の軒下に、ぬれた靴が二足。',
    quiet: '翌朝、七時。\n街じゅうの洗濯物が、ひと晩ですっかり乾いた。',
    moth: 'アメツバメ',
    dance: '雲を描く',
    sing: '雨の音をまねる',
    taunt: 'たった一滴で、\n明日が にじんで\n消えちゃうんだ。',
    flavor: 'アメツバメの翼には、明日の予報が折りこんである。',
    rain: 'にわか雨のち晴れ',
  },
}
export function both(key: keyof Lines) {
  return phrase(weatherLines['zh-CN'][key], weatherLines.en[key], weatherLines.ja[key])
}
const t = phrase
export const labels = {
  station: t('夜间值班室', 'Night desk', '夜間当直室'),
  gallery: t('观测廊', 'Whale gallery', '観測回廊'),
  balloons: t('放球台', 'Balloon deck', '放球台'),
  laundry: t('旧晒衣场', 'Old drying yard', '古い物干し場'),
  caller: t('很远的声音', 'A distant voice', '遠くの声'),
  raincoat: t('小红伞', 'Red Umbrella', '赤い傘'),
  phone: both('guide'),
  swift: both('moth'),
  cloud: t('折痕', 'A crease', '折り目'),
  diary: t('值班簿', 'Night log', '当直日誌'),
  lamp: t('航灯', 'Pilot light', '航路灯'),
  tea: t('保温桶', 'Tea urn', '保温ポット'),
  clip: t('孤单的衣夹', 'Lonely peg', 'ひとりの洗濯ばさみ'),
  letter: t('一张预报', 'A forecast', '天気予報'),
  ocean: t('水压表', 'Pressure dial', '水圧計'),
  wire: t('通话线', 'Phone cord', '電話線'),
  spool: t('放线轴', 'Mooring reel', '糸巻き'),
  coin: t('铜扣', 'Brass stud', '真ちゅうのボタン'),
  note: t('留在门口的纸条', 'Door note', 'ドアのメモ'),
}
