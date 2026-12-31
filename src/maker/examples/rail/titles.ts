/** @file 三条回家路线的片尾字卡。 */
import { t } from './language.ts'

export const routes = {
  wick: {
    name: t('夜班还在', 'Still on nights', '夜勤は続く'),
    signal: t(
      '灯伯擦掉了玻璃上的煤灰。',
      'Wick wiped the coal dust off the glass.',
      'おじさんはガラスのすすをぬぐった。',
    ),
    answer: t(
      '「我就说吧。它们记得是哪一扇。」',
      '“See? They remember which window.”',
      '「ほら、どの窓か覚えてるだろう。」',
    ),
  },
  share: {
    name: t('轮流值夜', 'Taking turns', '夜は交代で'),
    signal: t(
      '微光把尾灯贴上了透镜。',
      'Lumen pressed her tail light to the lens.',
      'ルメはしっぽの光をレンズに当てた。',
    ),
    answer: t(
      '第一只燕子，叼来一颗会发亮的螺帽。',
      'The first swallow brought a shiny nut.',
      '一羽目が、光るナットをくわえてきた。',
    ),
  },
  ring: {
    name: t('用耳朵找家', 'Home by ear', '音をたよりに'),
    signal: t(
      '第一声，跟往常一样。',
      'The first bell sounded just as it always did.',
      'ひとつ目は、いつもの降車ベル。',
    ),
    answer: t(
      '第二声，是窗沿上四双脚落下来的声音。',
      'The second was eight feet on the sill.',
      'ふたつ目は、窓辺に降りた八本の足音。',
    ),
  },
}
export type Route = keyof typeof routes
