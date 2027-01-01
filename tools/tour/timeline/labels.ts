/** @file 时间轴仅翻译报告界面，保留游戏标记原值，便于程序和剧情人员核对。 */
import type { Field } from './select.ts'
type Text = readonly [string, string, string]
const names = {
  stage: ['阶段', 'Stage', 'フェーズ'],
  room: ['房间', 'Room', '部屋'],
  activity: ['活动', 'Activity', 'アクティビティ'],
  page: ['页面', 'Page', 'ページ'],
  focus: ['焦点', 'Focus', 'フォーカス'],
  nearby: ['附近对象', 'Nearby object', '近くの対象'],
  shop: ['商店', 'Shop', 'お店'],
  camera: ['镜头', 'Camera', 'カメラ'],
  language: ['游戏语言', 'Game language', 'ゲーム言語'],
  state: ['内部状态', 'Internal state', '内部状態'],
  paused: ['暂停', 'Paused', '一時停止'],
  moving: ['移动', 'Moving', '移動中'],
  line: ['对白序号', 'Line revision', '会話の更新番号'],
} satisfies Record<Field, Text>
const words = {
  ...names,
  back: ['全部路线', 'All routes', '全ルート'],
  download: ['完整区间表', 'All intervals', '全区間の表'],
  languageUI: ['报告语言', 'Report language', '表示言語'],
  title: ['画面时间轴', 'Recorded markers', '画面の時系列'],
  group: ['按标记分组', 'Group by', '分類する項目'],
  routes: ['选择路线', 'Route', 'ルート選択'],
  reset: ['重置', 'Reset', 'リセット'],
  tally: ['选中帧数', 'Frames selected', '選択フレーム数'],
  duration: ['合计时长', 'Duration', '合計時間'],
  periods: ['连续区间', 'Intervals', '区間数'],
  empty: ['未设置', 'Unset', '設定なし'],
  clear: ['清除此列', 'Clear field', 'この列を解除'],
  values: ['标记值', 'Values', '値'],
  more: ['显示更多', 'Show more', 'もっと見る'],
  save: ['导出筛选结果', 'Export selection', '絞り込み結果を保存'],
  filter: ['查找标记值', 'Find a value', '値を検索'],
  help: [
    '同一列可以多选。切换列会保留之前的条件，只显示同时满足所有列的时段。',
    'Choose any values in a field. Switching fields keeps your choices. Each interval must match every filtered field.',
    '同じ項目の値は複数選択できます。他の項目に切り替えても条件は残り、各項目の条件をすべて満たす区間を表示します。',
  ],
  route: ['路线', 'Route', 'ルート'],
  start: ['起始时间', 'Start', '開始'],
  reel: ['顺序拼接起点', 'Start in sequence', '連結時の開始'],
  frames: ['帧号范围', 'Frame range', 'フレーム範囲'],
  length: ['帧数', 'Frames', 'フレーム数'],
  link: ['查阅', 'Review', '確認'],
  first: ['首张原图', 'First still', '最初の画像'],
  album: ['相册', 'Album', 'アルバム'],
  movie: ['播放', 'Play', '再生'],
  failed: ['中断', 'Stopped', '中断'],
  none: ['没有符合条件的记录', 'No matches', '一致する記録がありません'],
  next: ['下一页', 'Next', '次へ'],
  prev: ['上一页', 'Previous', '前へ'],
  cut: [
    '时间码是分、秒、帧，每秒 60 帧。帧号从 1 开始，包含末帧。选中时长按帧数求和。顺序拼接起点按原顺序计入所有实测画面，不受筛选影响。',
    'Timecodes use minutes, seconds and frames at 60 fps. Ranges include both endpoints and start at frame 1. Duration counts only selected frames. Sequence times include all recorded frames in original order.',
    'タイムコードは分・秒・フレームの順で、毎秒60フレームです。範囲は1から始まり、両端を含みます。合計時間は選択中のフレームのみ、連結時の開始は元の順序で全記録を数えます。',
  ],
  limits: [
    '按每帧绘制后的标记统计。中断路线只计已经过的帧，暂停画面也计入，可按「暂停」筛选。房间或角色标记可能被菜单遮挡。系统界面、真实画面和发行要求需另行查看。',
    'Counts use markers after each frame, including pauses. Filter by Paused as needed. Stopped routes include only frames reached. Menus may obscure a room or actor. Check actual images, system UI and publishing requirements separately.',
    '毎フレーム描画後の記録を集計します。一時停止中も含み、絞り込みで除けます。中断したルートは到達した分のみです。画面の重なり、システム画面や配信要件は別途確認してください。',
  ],
} satisfies Record<string, Text>
export type Label = keyof typeof words
export const titles = Object.keys(names) as Field[]
export function text(key: Label, locale: string) {
  return words[key][locale === 'zh-CN' ? 0 : locale === 'ja' ? 2 : 1]
}
