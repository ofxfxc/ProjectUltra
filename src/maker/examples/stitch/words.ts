/** @file 纸样间的账本。角色和未覆盖的系统短句放在一起，长对白跟着场景走。 */
import { starterLines } from '../../defaults.ts'
import { languages, type Lines, type Locale } from '../../project/draft.ts'
import type { Translation } from '../../project/schema.ts'
import type { ChannelNames } from '../../project/channel-names.ts'

export const t = (zh: string, en: string, ja: string): Translation => ({ 'zh-CN': zh, en, ja })
export const title = t('少了一寸的影子', 'A Stitch Short', '影をひと縫い')
export const names = {
  roan: t('栎', 'Roan', 'ロアン'),
  tin: t('铃', 'Tin', 'リン'),
  inch: t('一寸', 'Inch', 'イッスン'),
  tuft: t('茸师傅', 'Tuft', 'モコさん'),
  spool: t('卷先生', 'Mr. Spool', 'マキさん'),
  snips: t('小裁', 'Scissorfin', 'チョキ'),
  shop: t('灯芯裁缝铺', 'Wick & Weft', '灯心仕立店'),
  mill: t('纸样间', 'Cutting room', '型紙の部屋'),
  roof: t('晾月台', 'Moon drying rack', '月干し台'),
  save: t('一团星光', 'Wound star', '星の糸玉'),
  box: t('寄存箱', 'Trunk', '預かり箱'),
  clasp: t('活扣', 'Slip clasp', 'ほどき留め'),
  silk: t('红线', 'Red thread', '赤い糸'),
  tea: t('梨花茶', 'Pear tea', '梨花茶'),
}
const lines: Record<Exclude<keyof Lines, 'dance' | 'sing'>, Translation> = {
  title,
  guide: names.tuft,
  hero: names.roan,
  friend: names.tin,
  moth: names.spool,
  hello: t('你衣角的线松了。', 'Your hem is loose.', '裾がほつれてるね。'),
  yes: t('缝起来', 'Stitch it up', '縫ってもらう'),
  no: t('先问问影子', 'Ask my shadow first', '影に聞く'),
  safe: t('剪刀合上了。', 'The shears snap shut.', 'はさみが閉じた。'),
  quiet: t('尺子还在晃。', 'The ruler still swings.', '定規がまだ揺れている。'),
  taunt: t(
    '量了两遍。\n总少一寸。',
    'Measured twice.\nStill an inch short.',
    '二度測っても\n一寸足りない。',
  ),
  rain: t('穿针引线', 'Thread the eye', '糸通し'),
  flavor: t(
    '卷先生量了一下你的影子。又把尺子掉了个头。',
    'Mr. Spool measures your shadow. He turns the ruler around.',
    'マキさんが影を測り、定規をひっくり返した。',
  ),
}
export const words = Object.fromEntries(
  languages.map((tag) => [
    tag,
    { ...starterLines(tag), ...Object.fromEntries(Object.entries(lines).map(([k, x]) => [k, x[tag]])) },
  ]),
) as Record<Locale, Lines>

/** @brief 只有进入战斗时读取 F。过桥 D 是持久结果，摘下扣环也不会让脚底突然塌陷。 */
export function legend(): ChannelNames {
  return {
    A: t('听到关门铃', 'Doorbell', '閉店の鈴'),
    B: t('一寸的心愿', 'Inch’s wish', '影の願い'),
    C: t('问过线脚', 'Ask about stitches', '縫い目の話'),
    D: t('接好断口', 'Mat joined', '橋を縫った'),
    E: t('做过活扣', 'Clasp made', '留め具を作った'),
    F: t('佩戴活扣', 'Wearing a clasp', '留め具を装着中'),
    G: t('裁缝让路', 'Workshop cleared', '工房を通った'),
    H: t('线头拉紧', 'Thread drawn taut', '糸を張った'),
    I: t('约定分路', 'Separate ways', '別々の道'),
    J: t('约定同行', 'Walk together', '一緒に歩く'),
    K: t('木轴冰封', 'Spool frozen', '糸巻き凍結'),
    L: t('剪刀冰封', 'Scissorfin frozen', 'はさみ凍結'),
    M: t('卷先生留下', 'Spool stayed', 'マキさんが残った'),
    N: t('小裁留下', 'Scissorfin stayed', 'チョキが残った'),
    O: t('请她自己选', 'Let Inch choose', '本人が決める'),
    P: t('织机亮起', 'Loom lit', '織機の灯り'),
  }
}
