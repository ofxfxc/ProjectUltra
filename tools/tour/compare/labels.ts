/** @file 随查看者切换界面语言，保留录制时的路线名、台词和诊断原文。 */
const words = {
  compare: ['版本对照', 'Build comparison', 'バージョン比較'],
  files: ['测量范围与文件', 'Scope and files', '測定範囲とファイル'],
  route: ['路线', 'Route', 'ルート'],
  scope: [
    '在同一浏览器的两个独立会话中，从头执行相同输入。逐帧核对可见状态，在标记处比较 PNG 和解码后像素。',
    'Both runs start fresh in the same browser. Visible state is checked each frame. PNG files and decoded pixels are compared at marks.',
    '同じブラウザーの別々のセッションで初めから再現。表示状態は毎フレーム、PNG と画素はマークの位置で比較します。',
  ],
  notice: [
    '声音、存档内容和未标记帧的图像不在对照范围内。候选路线只供复核。',
    'Audio, save contents and unmarked images are outside this check. Review the candidate route before adopting it.',
    '音声、セーブ内容、マーク以外の画像は対象外です。候補ルートは採用前にご確認ください。',
  ],
  old: ['原版', 'Before', '変更前'],
  new: ['候选', 'After', '候補'],
  flow: ['回放有分歧', 'Playback diverged', '進行に違いあり'],
  pixels: ['画面有变化', 'Pixels changed', '画面に違いあり'],
  encoding: ['仅 PNG 编码变化', 'PNG bytes changed', 'PNG の符号化のみ変更'],
  same: ['未发现差异', 'No differences found', '差異は検出されませんでした'],
  wipe: ['滑动对照', 'Wipe', 'スライド'],
  pair: ['并列', 'Side by side', '並べる'],
  pixelsTab: ['差异', 'Changes', '差分'],
  previous: ['上一张', 'Previous', '前へ'],
  next: ['下一张', 'Next', '次へ'],
  only: ['只看差异', 'Changes only', '差分のみ'],
  empty: [
    '这条路线没有截图标记。请核对两份回放的状态记录。',
    'No screenshot marks. Review the state logs in both albums.',
    '画像マークがありません。両アルバムの状態記録をご確認ください。',
  ],
  oldAlbum: ['原版相册', 'Before album', '変更前の記録'],
  newAlbum: ['候选相册', 'After album', '候補の記録'],
  candidate: ['候选路线 JSON', 'Candidate route JSON', '候補ルート JSON'],
  tip: [
    '原路线和网页保持不变。请核实有变化的步骤，确认后再采用候选路线。',
    'Original inputs and pages are untouched. Check changed steps before adopting the candidate.',
    '元のルートとページは変更されません。差分を確認してから候補を採用してください。',
  ],
  stop: [
    '回放没有按原计划完成。请先查看停止位置，修正后重新录制。',
    'Check where the runs diverged and record again before using this route.',
    '進行が異なります。停止した箇所を直し、再度記録してください。',
  ],
  frame: ['帧', 'Frame', 'フレーム'],
  step: ['步骤', 'Step', '手順'],
  changed: ['画面差异', 'Changed shots', '差分画像'],
  first: ['最早分歧', 'First difference', '最初の差異'],
  dots: ['像素变化', 'pixels changed', '画素が変化'],
  box: ['范围', 'Bounds', '範囲'],
  match: ['两个 PNG 文件一致', 'Identical PNGs', 'PNG は一致'],
  shifted: ['截取帧不同', 'Frames differ', '撮影フレームが異なります'],
  one: ['只有一侧留图', 'Only one side was captured', '片方にのみ画像があります'],
} as const
export type Word = keyof typeof words
export function word(key: Word, locale: string) {
  return words[key][locale === 'ja' ? 2 : locale === 'en' ? 1 : 0]
}
