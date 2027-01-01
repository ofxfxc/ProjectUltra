/** @file 权利工作表的三语文案。行名与原有权属 CSV 共用同一个词表。 */
import type { Locale } from '../project/schema.ts'
import { publishWords } from '../publish/messages.ts'

const local = {
  app: ['发行权属核对', 'Release rights review', '配信前の権利確認'],
  local: ['仅供内部使用', 'Internal use only', '内部確認用'],
  scope: ['本次核对的发行范围', 'Distribution under review', '今回の配信範囲'],
  markets: [
    '写明地区、平台、用途和收费方式',
    'Market, platform, use and pricing',
    '地域、配信先、用途、料金形態',
  ],
  safety: [
    '在本机填写，只写凭证编号或位置。页面不自动保存，请下载工作表留存。',
    'Local only. Enter evidence references. Download your work before closing this page.',
    '入力内容は送信・自動保存されません。証明書は保管先だけを記し、閉じる前に作業表を保存してください。',
  ],
  scopeHint: [
    '范围变化后，已记录的条目需要重新核对。',
    'Changing the scope reopens recorded entries.',
    '変更時は記録済みの項目も再確認します。',
  ],
  save: ['保存工作表', 'Save work', '作業表を保存'],
  send: ['导出 CSV', 'Export CSV', 'CSV 出力'],
  print: ['打印', 'Print', '印刷'],
  edit: ['尚未保存', 'Unsaved changes', '未保存の変更あり'],
  saved: [
    '已请求下载，请确认文件已保存。',
    'Check your downloads for the saved file.',
    'ダウンロード先を確認してください。',
  ],
  verify: ['核对网页包', 'Check web ZIP', 'Web 版を照合'],
  choose: ['选择网页 ZIP', 'Select web ZIP', 'Web 用 ZIP を選ぶ'],
  unchecked: [
    '在本机比对上传包，不解压或运行。',
    'Compare the ZIP locally without unpacking or running it.',
    '手元で ZIP を照合します。展開・実行はしません。',
  ],
  match: ['文件大小与 SHA-256 相符。', 'Size and SHA-256 match.', 'サイズと SHA-256 が一致しました。'],
  different: [
    '文件不一致，请检查版本和导出内容。',
    'Mismatch. Check the version and exported contents.',
    '一致しません。バージョンと出力した内容を確認してください。',
  ],
  checking: ['正在读取…', 'Reading…', '読み込み中…'],
  failed: [
    '无法读取文件，请重新选择。',
    'Could not read the file. Choose it again.',
    'ファイルを読み込めません。もう一度選んでください。',
  ],
  wrong: [
    '请选择同一作品的清单或工作表。当前记录未变。',
    'Use a manifest or ledger for this project. No records changed.',
    '同じ作品の一覧または作業表を選んでください。記録は変わりません。',
  ],
  prior: ['比较版本或继续核对', 'Compare or resume', '版の比較・作業を再開'],
  use: ['选择 JSON', 'Select JSON', 'JSON を選ぶ'],
  priorHelp: [
    '读取旧版 manifest.json 或上次保存的工作表。',
    'Choose a prior manifest.json or your saved work.',
    '以前の manifest.json または保存した作業表を選んでください。',
  ],
  one: ['同一份发行物', 'Same release', '同一の配信ファイル'],
  two: [
    '内容或版本有变化，或摘要不完整',
    'Release changed or digests missing',
    '内容・版が異なるか、ハッシュが不足しています',
  ],
  resume: ['恢复这份记录', 'Restore records', '記録を復元'],
  carry: ['转抄后复核', 'Copy for review', '転記して再確認'],
  rule: [
    '会替换当前工作表。跨版本沿用匹配条目的资料并保留停用标记。摘要缺失时只按编号、名称、署名和大小匹配，需人工核实。',
    'Replaces this worksheet. Other releases retain matching notes and holds. Without digests, check ID, label, credit and size matches manually.',
    '今の作業表を置き換えます。別版では一致する資料と保留を転記します。ハッシュがない場合は ID・名前・表記・サイズを手動でも確認してください。',
  ],
  accept: ['确认替换', 'Replace records', '置き換える'],
  cancel: ['取消', 'Cancel', 'キャンセル'],
  changes: ['下载变动表', 'Export changes', '変更表を保存'],
  change: ['变动', 'Change', '変更'],
  before: ['旧版', 'Previous', '前回'],
  after: ['本版', 'Current', '今回'],
  added: ['新增', 'Added', '追加'],
  changed: ['有变化', 'Changed', '変更あり'],
  removed: ['已移除', 'Removed', '削除'],
  reasons: ['变动字段', 'Differences', '変更箇所'],
  nameDiff: ['名称', 'Name', '名称'],
  creditDiff: ['署名', 'Credit', 'クレジット'],
  contentDiff: ['文件内容', 'File contents', 'ファイル内容'],
  noDigest: ['缺少摘要', 'Missing digest', 'ハッシュなし'],
  byteCount: ['字节数', 'Bytes', 'バイト数'],
  differences: ['仅看新增、变更和待比对项', 'New, changed or unverified', '追加・変更・未照合のみ'],
  retired: ['仅在旧版中', 'Previous release only', '旧版のみに存在'],
  sideBySide: ['查看两个版本', 'Compare details', '両方の版を表示'],
  same: ['一致', 'Matched', '一致'],
  all: ['全部材料', 'All materials', '全項目'],
  todo: ['需要核对', 'To review', '要確認'],
  pending: ['待核实', 'Pending', '未確認'],
  recorded: ['已记录', 'Recorded', '記録済み'],
  hold: ['暂停使用', 'On hold', '使用保留'],
  unknown: ['缺少摘要', 'Missing digest', 'ハッシュなし'],
  expired: ['已到期', 'Expired', '期限切れ'],
  incomplete: ['资料不全', 'Incomplete', '記入不足'],
  effective: ['核对状态', 'Review state', '確認状況'],
  expires: ['到期日（可选）', 'End date (optional)', '有効期限（任意）'],
  progress: ['资料已记录', 'Recorded', '記録済み'],
  search: ['搜索名称、编号或权利人', 'Find label, ID or rights holder', '名前・ID・権利者で検索'],
  none: ['没有符合条件的条目。', 'No matching entries.', '該当項目なし。'],
  next: ['下一项待核实', 'Next to review', '次の要確認項目'],
  empty: ['未填写署名', 'No credit supplied', '表記なし'],
  detail: ['核对资料', 'Evidence', '確認資料'],
  mark: ['人工标记', 'Manual decision', '手動の記録'],
  explain: [
    '填好发行范围与必要资料后标为已记录。不适用的项目请注明原因。',
    'Record the scope and required details. Explain any fields that do not apply.',
    '配信範囲と必要な資料を記入してから記録済みにしてください。該当なしの場合は理由を書きます。',
  ],
  limit: [
    '已记录仅表示有人填表，不代表获准使用、登记成功或可以上架。',
    'A recorded entry is a note by the reviewer. It establishes no permission, registration or store approval.',
    '記録済みは記入状況のみを表し、許諾・登録・配信の承認を保証しません。',
  ],
  noHash: ['未提供', 'Unavailable', '未取得'],
} as const satisfies Record<string, readonly [string, string, string]>
/** @brief 独立核对页的完整词典。供构建时按页检查 HTML 引用。 */
export const words = { ...publishWords, ...local }
export type Key = keyof typeof words
export type Translate = (key: Key) => string
export function language(tag: Locale): Translate {
  const index = tag === 'en' ? 1 : tag === 'ja' ? 2 : 0
  return (k) => words[k][index]
}
