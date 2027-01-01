/** @file 录制工具的语言与游戏语言相互独立。 */
type Text = [string, string, string]
const message = {
  previous: ['下载上一条路线', 'Download previous route', '直前のルートを保存'],
  previousHelp: [
    '仅保留上一次替换前的记录。切换游戏、重置或关闭时清空。',
    'Only the previous take is kept. Cleared on reset, when changing games or when you close this page.',
    '一つ前の記録だけを保持します。リセット、作品の変更、ページを閉じると消えます。',
  ],
  presets: ['随附路线', 'Sample routes', '同梱ルート'],
  mismatch: [
    '路线和玩家文件的版本不相同。请选择保存路线时的网页。',
    'The route and player differ. Pick the original HTML used to record it.',
    'バージョンが一致しません。記録時の HTML を選んでください。',
  ],
  unsupported: [
    '请选择从「一幕剧场」导出的玩家 HTML 文件，大小不超过 64 MiB。',
    'Choose a player HTML file exported by the editor, up to 64 MiB.',
    'エディターから書き出した 64 MiB 以下のゲーム用 HTML を選んでください。',
  ],
  badRoute: [
    '无法读取路线。请使用保存的 JSON 文件。',
    'Cannot read the route. Choose the saved JSON file.',
    'ルートを読み込めません。保存した JSON を選んでください。',
  ],
  script: [
    '网页没有正常响应。请检查版本和插件。',
    'Player failed to respond. Check the version and plugins.',
    '応答がありません。バージョンとプラグインを確認してください。',
  ],
  limit: [
    '本条路线已经达到上限。请先保存。',
    'Recording limit reached. Save this route first.',
    '記録の上限です。ルートを保存してください。',
  ],
  modal: [
    '当前弹窗在画布之外。先保存已记录的部分，再重演并选其他操作。',
    'This dialog is outside the canvas. Save the recorded part, replay it and choose a different action.',
    '画面外のダイアログです。いったん記録を保存し、再現して他の操作を選んでください。',
  ],
  secure: [
    '本浏览器无法计算文件摘要。请在桌面浏览器中打开本地文件。',
    'File hashing is unavailable. Open the local file in a desktop browser.',
    'ファイル照合が使えません。デスクトップのブラウザーでローカルファイルを開いてください。',
  ],
  noLocale: [
    '作品不支持这个游戏语言。',
    'The game does not support this language.',
    'このゲームではその言語を使用できません。',
  ],
  error: ['操作未完成', 'Could not finish', '操作できませんでした'],
  required: ['请填写名称', 'Please enter a name', '名前を入力してください'],
  busy: ['正在打包', 'Preparing files', '書き出し中'],
  continueShot: [
    '正在替换稍后输入。已保存的文件不变。',
    'Only the active take will change. Downloaded files stay unchanged.',
    '現在の記録のみ変更されます。ダウンロードしたファイルはそのままです。',
  ],
  app: ['试玩录制', 'Playtest recorder', 'プレイ記録'],
  language: ['界面语言', 'Interface language', '表示言語'],
  help: ['使用说明', 'Guide', '使い方'],
  local: ['本地录制', 'Local session', 'ローカル記録'],
  lead: ['玩一遍，留下走过的路', 'Play once. Keep the route.', '遊んだ道のりを残す'],
  intro: [
    '照常玩自己的游戏。在想留住的瞬间按 F8，写下当时的选择。',
    'Play your own game. Press F8 to mark a moment and add a note about your choice.',
    '自分のゲームを遊びながら、残したい場面で F8 を押してメモを付けます。',
  ],
  choose: ['选择玩家网页', 'Open player HTML', 'ゲームの HTML を開く'],
  sample: ['体验随附短篇', 'Try the sample', '同梱の短編を試す'],
  trust: [
    '只打开自己导出或完全信任的玩家 HTML。打开后会在本机运行其中的脚本和插件。',
    'Open only a player HTML file you made or fully trust. Its scripts and plugins will run on this device.',
    '自作または信頼できる作品の HTML のみ開いてください。スクリプトとプラグインがこの端末で実行されます。',
  ],
  supported: [
    '支持「一幕剧场」导出的单页游戏。也可以把 HTML 拖到这里。',
    'Use a single-file game exported from the editor. You can drop its HTML here.',
    'エディターで書き出した単一 HTML ファイルをここにドロップできます。',
  ],
  languageGame: ['游戏语言', 'Game language', 'ゲーム言語'],
  auto: ['跟随作品', 'As exported', '作品に合わせる'],
  other: ['换一个游戏', 'Change game', '作品を変更'],
  restart: ['从头开始', 'Start over', '最初から'],
  off: ['待命', 'Ready', '待機中'],
  waiting: ['正在打开', 'Opening', '読み込み中'],
  running: ['录制中', 'Recording', '記録中'],
  pause: ['暂停', 'Pause', '一時停止'],
  paused: ['已暂停', 'Paused', '一時停止中'],
  go: ['开始录制', 'Record', '記録開始'],
  resume: ['继续录制', 'Resume', '再開'],
  step: ['前进一帧', 'One frame', '１コマ進む'],
  mark: ['留图', 'Mark shot', '画面を残す'],
  time: ['分 · 秒 · 帧', 'Min · sec · frames', '分・秒・フレーム'],
  frames: ['帧', 'Frames', 'フレーム'],
  steps: ['步', 'Steps', 'ステップ'],
  shots: ['张原图', 'Stills', '画像'],
  nav: ['操作', 'Controls', '操作'],
  store: ['存档', 'Save', 'セーブ'],
  load: ['读档', 'Load', 'ロード'],
  menu: ['主菜单', 'Main menu', 'メニュー'],
  positions: ['额外录制的按键', 'Extra keys to record', '追加で記録するキー'],
  positionsHelp: [
    '改过键时，暂停后只选实际使用的位置。所选按键会写入路线文件。换游戏后清空，导入路线不会自动勾选。',
    'Pause to choose only the keys needed for custom bindings. Their presses will appear in the shared route. Opening a game clears this list. Importing a route never enables keys.',
    'キーを変更した場合、停止中に必要な分だけ選びます。押したキーは共有するルートに残ります。ゲームを開くと解除され、ルートの読込では追加されません。',
  ],
  touch: ['触屏按键', 'Touch keys', 'タッチキー'],
  pad: [
    '录制时可直接用方向键、Z、X 和 C。无声时点一下画面。',
    'Use the arrows, Z, X and C while recording. Click the picture if you hear no sound.',
    '記録中は方向キー、Z、X、C で操作。音が出ない場合は画面を押してください。',
  ],
  left: ['左', 'Left', '左'],
  right: ['右', 'Right', '右'],
  up: ['上', 'Up', '上'],
  down: ['下', 'Down', '下'],
  route: ['试玩路线', 'Input route', 'プレイルート'],
  name: ['路线名称', 'Route name', 'ルート名'],
  record: ['记录', 'Notes', '記録'],
  room: ['房间', 'Room', '部屋'],
  stage: ['界面', 'Screen', '画面'],
  chooseRoute: ['读入路线', 'Load route', 'ルートを開く'],
  check: ['重演', 'Replay', '再現'],
  retake: ['从此处接手', 'Resume here', 'ここから引き継ぐ'],
  continue: ['从这里继续', 'Continue here', 'ここから続ける'],
  proving: ['正在重演', 'Replaying', '再現中'],
  stop: ['取消', 'Cancel', 'キャンセル'],
  primary: ['保存路线', 'Save route', 'ルートを保存'],
  album: ['导出相册', 'Export album', 'アルバム出力'],
  lng: ['语言', 'Language', '言語'],
  gallery: ['画面标记', 'Marked frames', '記録した画面'],
  empty: [
    '按 F8 暂停，给当前画面取个名字。可以从留图的位置重新接手。',
    'Press F8 to pause and name this frame. You can replay up to a marked frame and take over.',
    'F8 で止めて画面に名前を付けます。後からその場面まで再現して操作を引き継げます。',
  ],
  manual: ['画面标题', 'Shot title', '画像の名前'],
  note: ['附注（选填）', 'Note (optional)', 'メモ（任意）'],
  newChapter: ['从这一帧开始新章节', 'Start a chapter on this frame', 'このフレームから新しい章を開始'],
  edit: ['编辑', 'Edit', '編集'],
  accept: ['保留标记', 'Keep shot', '保存'],
  delete: ['删除标记', 'Remove shot', '画像を外す'],
  caption: ['画面', 'Frame', '場面'],
  goBack: ['返回', 'Back', '戻る'],
  protect: [
    '继续会替换当前路线。需要保留时，请先保存路线。',
    'This will replace the current route. Save a copy first if you need it.',
    '現在のルートが置き換わります。残したい場合は先に保存してください。',
  ],
  clear: ['清空并重开', 'Reset session', 'リセット'],
  pick: ['选择接手位置', 'Choose a point to take over', '引き継ぐ場面を選択'],
  complete: ['全程', 'End of route', '最後まで'],
  verify: [
    '将从没有进度的标题页开始，按输入重演到选定位置。确认后会替换当前记录。',
    'Replay from a fresh game to the selected point. Success replaces the current recording.',
    '初期状態から選んだ場面まで再現し、成功すると現在の記録を置き換えます。',
  ],
  ready: [
    '已核对输入。按 F7 从这里接手。',
    'Inputs verified. Press F7 to take over.',
    '入力を確認しました。F7 で引き継げます。',
  ],
  done: [
    '已准备下载。请保管好原始玩家 HTML。',
    'Download ready. Keep the original player HTML.',
    'ダウンロードを開始しました。元の HTML も保管してください。',
  ],
  play: [
    '录制时只收集游戏控制。暂停后可填标题。按 F7 暂停或继续，F8 留图，句点键逐帧前进。',
    'Only game controls are recorded. Edit titles while paused. F7 toggles recording, F8 marks a shot and the period key steps one frame.',
    '記録するのはゲーム操作のみです。停止中に名前を編集できます。F7 で開始と停止、F8 で撮影、ピリオドキーでコマ送り。',
  ],
  limits: [
    '每条路线最多 30 分钟、5,000 步、300 张图。存读档只用本次临时空间。不要在录制中打开系统文件选择器、制作名单或其他独立弹窗。',
    'Up to 30 minutes, 5,000 steps and 300 shots. Saves are temporary. Avoid system file pickers, credits and other dialogs while recording.',
    '最大30分、5,000ステップ、300枚。セーブはこの記録中のみ有効です。ファイル選択、クレジットなどの別画面は開かないでください。',
  ],
  files: [
    '路线 JSON 保存操作和标记。用原来的 HTML 载入即可重演。相册 ZIP 另含原图、网页、校验表和 CSV，不含玩家程序或存档。分享前请核对剧透、隐私和授权范围。',
    'The JSON contains inputs and marks. Replay with the original HTML. The album adds PNGs, a viewing page, checksums and CSVs. It omits the game and saves. Check spoilers, privacy and permissions before sharing.',
    'JSON は入力と印を保存します。元の HTML で再現してください。アルバムは画像、閲覧ページ、チェックサム、CSV を含みます。ゲーム本体とセーブデータは含みません。共有前にネタバレ、個人情報、許諾範囲を確認してください。',
  ],
  movie: [
    '需要有声录像时，在引擎仓库里用原网页和下载的路线生成 MP4。',
    'For a video with audio, run this in the engine repository with your game HTML and saved route.',
    '音声付き MP4 は、元の HTML と保存したルートを使い、エンジンのリポジトリで生成します。',
  ],
  license: ['许可', 'Licenses', 'ライセンス'],
} satisfies Record<string, Text>
export const locales = ['zh-CN', 'en', 'ja'] as const
export type Label = keyof typeof message
let index = 0
export const t = (name: Label) => message[name][index]
export const locale = () => locales[index]
/** @brief 更新现有节点，不因切换语言重启正在录制的会话。 */
export function use(tag: string) {
  index = Math.max(
    0,
    locales.findIndex((x) => x === tag),
  )
  document.documentElement.lang = locale()
  document.title = t('app') + ' · ProjectUltra'
  for (const node of document.querySelectorAll<HTMLElement>('[data-t]'))
    node.textContent = t(node.dataset.t as Label)
  for (const node of document.querySelectorAll<HTMLElement>('[data-a]'))
    node.setAttribute('aria-label', t(node.dataset.a as Label))
}
