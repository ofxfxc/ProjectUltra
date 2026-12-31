/** @file 暮燕号的站名、角色、控制台和共用战斗词条。每场戏的对白紧邻相应的条件。 */
import { starterLines } from '../../defaults.ts'
import { languages, type Lines, type Locale } from '../../project/draft.ts'
import type { Translation } from '../../project/schema.ts'

export const t = (zh: string, en: string, ja: string): Translation => ({ 'zh-CN': zh, en, ja })
export const title = t('多出来的一站', 'One Stop Further', 'もうひと駅')
export const names = {
  pip: t('铃羽', 'Pip', 'リン'),
  awl: t('铆钉', 'Rivet', 'リベット'),
  lumen: t('微光', 'Lumen', 'ルメ'),
  mole: t('灯伯', 'Wick', '灯のおじさん'),
  time: t('整点先生', 'Mr. Sharp', '時報さん'),
  punch: t('剪票燕', 'Snips', '切符ツバメ'),
  save: t('记录灯', 'Log lantern', '記録灯'),
  crate: t('乘务茶箱', 'Crew tea chest', '乗務員のお茶箱'),
  board: t('登车', 'Board', '乗る'),
  switch: t('发车信号', 'Signal lever', '出発信号'),
  platform: t('八号站台', 'Platform Eight', '八番ホーム'),
  cabin: t('暮燕号 · 尾厢', 'Duskwing · Rear car', '夕燕号・最後尾'),
  terminus: t('九号站台', 'Platform Nine', '九番ホーム'),
  stop: t('下车铃', 'Request stop', '降車ベル'),
}
const text = {
  title,
  guide: names.mole,
  hero: names.pip,
  friend: names.awl,
  moth: names.time,
  hello: t('等一等！', 'Hold that train!', '待ってくれ！'),
  yes: t('再等一会儿', 'Wait a minute', '少し待つ'),
  no: t('准点发车', 'Leave on time', '定刻に出る'),
  safe: t(
    '九号站。请带好随身行李。',
    'Platform Nine. Take your belongings.',
    '九番ホーム。お忘れ物のないように。',
  ),
  quiet: t('这一站没有报站。', 'No announcement this time.', '車内放送はなかった。'),
  taunt: t('时间到。\n门要关了。', 'Time’s up.\nDoors close.', '時間です。\n閉めます。'),
  flavor: t(
    '整点先生把那一分钟攥在手心。',
    'Mr. Sharp holds the last minute in his fist.',
    '時報さんは最後の一分を握りしめている。',
  ),
  rain: t('过站铃', 'Passing bell', '通過ベル'),
  dance: t('对表', 'Set watches', '時計を合わせる'),
  sing: t('报站', 'Announce', 'アナウンス'),
} satisfies Record<keyof Lines, Translation>

export const words = Object.fromEntries(
  languages.map((tag) => [
    tag,
    {
      ...starterLines(tag),
      ...Object.fromEntries(Object.entries(text).map(([key, line]) => [key, line[tag]])),
    },
  ]),
) as Record<Locale, Lines>

export const notes = () => ({
  A: t('听见呼声', 'Heard a call', '呼び声'),
  B: t('答应等车', 'Promised to wait', '待つ約束'),
  C: t('准点发车', 'Left on time', '定刻発車'),
  D: t('信号切换', 'Lever pulled', '信号切替'),
  E: t('灯虫引路', 'Guide light', '道しるべ'),
  F: t('灯伯上车', 'Wick aboard', '乗車済み'),
  G: t('可以发车', 'Ready to leave', '発車準備'),
  H: t('临时停车', 'Extra stop', '臨時停車'),
  I: t('重亮站灯', 'Lamp restored', '再点灯'),
  J: t('找回车票', 'Found the ticket', '切符発見'),
  K: t('时钟结冰', 'Clock in ice', '時計の氷'),
  L: t('燕子结冰', 'Swallow in ice', 'ツバメの氷'),
  M: t('时钟让路', 'Clock stood aside', '時計の承諾'),
  N: t('燕子放行', 'Punch stood aside', '検札完了'),
  O: t('帮忙开灯', 'Offered a light', '明かりを貸す'),
  P: t('灯下的约定', 'A promise kept', '灯の約束'),
})
