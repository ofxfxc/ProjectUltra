/** @file 报告界面可切换语言。保留作品原有的标题、记录和诊断文本。 */
const entries = {
  title: ['试玩核对', 'Playthrough review', 'プレイ記録の確認'],
  caption: [
    '同一玩家文件，逐条重新开始',
    'Independent playthroughs of one build',
    '同じゲームを毎回最初から再生',
  ],
  language: ['界面语言', 'Language', '表示言語'],
  list: ['路线一览', 'Routes', 'ルート一覧'],
  timeline: ['画面时间轴', 'Recorded markers', '画面の時系列'],
  showAll: ['全部路线', 'All routes', '全ルート'],
  open: ['打开相册', 'Open album', 'アルバムを開く'],
  inputs: ['输入记录', 'Inputs', '入力記録'],
  words: ['画布文字', 'On-screen text', '画面の文字'],
  movie: ['观看录像', 'Watch video', '動画を見る'],
  fail: ['已停止', 'Stopped', '中断'],
  passed: ['条件符合', 'Checks passed', '条件一致'],
  observed: ['无检查条件', 'No checks', '条件なし'],
  steps: ['步骤', 'Steps', '手順'],
  frames: ['画面帧数', 'Frames', 'フレーム'],
  checks: ['通过 / 预定检查', 'Passed / planned checks', '合格 / 予定のチェック'],
  failures: ['中止路线', 'Stopped routes', '中断したルート'],
  chapters: ['章节', 'Chapters', 'チャプター'],
  gallery: ['实机画面', 'Captured frames', 'プレイ画面'],
  all: ['逐条核对', 'Route table', 'ルート表'],
  conditions: ['条件明细', 'Check details', '条件の詳細'],
  locate: ['回到相册中的这一帧', 'Find this frame in the album', 'アルバムの該当フレームへ'],
  image: ['打开原图', 'Original image', '原寸画像'],
  next: ['下一张', 'Next', '次へ'],
  prev: ['上一张', 'Previous', '前へ'],
  close: ['关闭', 'Close', '閉じる'],
  more: ['显示更多', 'Show more', 'さらに表示'],
  reset: ['清除筛选', 'Clear filters', '絞り込みを解除'],
  query: [
    '检索截图标题、章节、房间或阶段',
    'Search captures, chapters, rooms or stages',
    '画像名・章・部屋・フェーズを検索',
  ],
  errors: ['只看停止位置', 'Stops only', '中断箇所のみ'],
  empty: ['没有符合条件的画面', 'No matching frames', '該当する画面はありません'],
  records: ['核对依据', 'Records', '確認資料'],
  details: [
    '每条路线按各自的语言从头运行。一次等待或检查可以核对多个字段，只有整步完成才计为通过。中断画面单独标记。',
    'Each route starts fresh in its own language. A step may test several fields. It counts only when the whole step succeeds. Stop frames are marked separately.',
    '各ルートを指定言語で最初から再生しました。複数の条件を持つ手順はすべてを満たした場合のみ合格となります。中断した画面には印があります。',
  ],
  limits: [
    '这里只记录实际走过的路线。其他分支、系统窗口、作品权属和上架要求仍需另行核对。',
    'These records cover only the paths taken. Other branches, system dialogs, rights and store requirements need separate review.',
    '記録は実際に通った経路のみです。別の分岐、システム画面、権利関係、配信条件は別途確認してください。',
  ],
  detached: [
    '本报告不包含游戏程序。查看时请保留解压后的目录结构。',
    'The game is not included. Keep the extracted folders together.',
    'ゲーム本体は含まれません。展開時のフォルダー構成を保ってください。',
  ],
} as const
export type Word = keyof typeof entries
export function word(key: Word, lang: string) {
  return entries[key][lang === 'zh-CN' ? 0 : lang === 'ja' ? 2 : 1]
}
