/** @file 暂存状态在当前剧本的语言下显示，原始数据不进入页面。 */
export const cacheWords = {
  'cache.unreadable': [
    '暂存无法读取，原文已保留。当前修改尚未保存。',
    'Could not read the browser draft. It is intact. This page is unsaved.',
    '一時保存を読み込めません。元データを保護し、このページの変更は未保存です。',
  ],
  'cache.changed': [
    '浏览器里的草稿已在别处改动，暂停自动保存。',
    'Browser draft changed elsewhere. Autosave paused.',
    '別の場所で下書きが変更されたため、自動保存を一時停止中です。',
  ],
  'cache.full': [
    '浏览器空间不足。请先下载本页草稿。',
    'Browser storage is full. Download this draft first.',
    '空き容量が足りません。先にこの下書きを保存してください。',
  ],
  'cache.current': ['下载本页草稿', 'Download this draft', 'この下書きを保存'],
  'cache.raw': ['下载暂存原文', 'Download stored data', '元のデータを保存'],
  'cache.ask': ['用本页替换暂存…', 'Replace stored draft…', 'この下書きで上書き…'],
  'cache.confirm': [
    '替换后，浏览器里只保留本页。请先下载要保留的暂存原文。',
    'After replacement, only this page will be stored. Download the old data first if you need it.',
    '上書き後はこのページだけが残ります。必要な元データを先に保存してください。',
  ],
  'cache.yes': ['确认替换', 'Replace', '上書きする'],
  'cache.no': ['返回', 'Back', '戻る'],
  'cache.retry': ['重试暂存', 'Retry saving', '再試行'],
} as const
