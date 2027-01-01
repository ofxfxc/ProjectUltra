/** @file 创作页界面用语，与作者正在编辑的游戏字典相互独立。 */
import { publishWords } from '../publish/messages.ts'
import { sceneWords } from './backdrop/words.ts'
import { goodsWords } from './supplies/words.ts'
import { crewWords } from './crew/words.ts'
import { musicWords } from './music/words.ts'
import { cacheWords } from './cache-words.ts'
import { chartWords } from './chart/words.ts'
import { phaseLabels } from './phase-labels.ts'
import { actLabels } from './act-labels.ts'
import { pinWords } from './pin-words.ts'
import { monitorWords } from './monitor/words.ts'
import { wireWords } from './wiring/words.ts'
import { motionWords } from './motion/words.ts'
import { logicWords } from './logic/words.ts'
import { soundWords } from './logic/sounds.ts'
import { lensWords } from './lens/words.ts'
import { climateWords } from './climate-words.ts'
import { reelLabels } from './reel/words.ts'
import { speechLabels } from './speech/words.ts'
import { roomLabels } from './room-labels.ts'
import { tuneLabels } from './tune-labels.ts'
import { lineupLabels } from './lineup-labels.ts'
import { castLabels } from './cast-labels.ts'
import { eventLabels } from './art/event-labels.ts'
import { artLabels } from './art/labels.ts'
import { tiledLabels } from './tiled-labels.ts'
import { floorLabels } from './floor-labels.ts'
import { recordLabels } from './record-labels.ts'
import { pieceLabels } from './piece-labels.ts'
import { tacticLabels } from './tactic-labels.ts'
import { lookLabels } from './look-labels.ts'
import { languages, type Locale } from '../project/draft.ts'

export const labels = {
  ...publishWords,
  ...actLabels,
  ...musicWords,
  ...crewWords,
  ...goodsWords,
  ...sceneWords,
  ...chartWords,
  ...cacheWords,
  ...phaseLabels,
  ...castLabels,
  ...lineupLabels,
  ...tuneLabels,
  ...artLabels,
  ...eventLabels,
  ...roomLabels,
  ...lensWords,
  ...logicWords,
  ...motionWords,
  ...wireWords,
  ...monitorWords,
  ...soundWords,
  ...climateWords,
  ...pinWords,
  ...speechLabels,
  ...reelLabels,
  ...pieceLabels,
  ...floorLabels,
  ...tiledLabels,
  ...recordLabels,
  ...lookLabels,
  ...tacticLabels,
  'trial.load': ['读试玩档', 'Load test save', 'テスト読込'],
  'trial.tip': [
    '仅本页当前版本的临时存档。关闭页面后清除。',
    'For this revision only. Closing the page clears the test save.',
    'この版だけの一時セーブです。ページを閉じると消えます。',
  ],
  'trial.error': [
    '这份试玩档无法读取，原稿已保留。',
    'Could not load that test save. Your draft is safe.',
    'テスト用セーブを読み込めません。下書きはそのままです。',
  ],
  'copy.open': ['拆开范例', 'Open example', '作例を開く'],
  'copy.resume': ['继续副本', 'Resume copy', '作業に戻る'],
  'copy.tip': [
    '进入独立副本。原稿、撤销记录和插件都保留。',
    'Open a separate copy. Your draft, history and plugins stay here.',
    'コピーで開きます。元の台本、編集履歴、プラグインは残ります。',
  ],
  'copy.temp': [
    '临时副本 · 关闭前请下载草稿',
    'Temporary copy · Save draft before closing',
    '一時コピー · 閉じる前に下書きを保存',
  ],
  'copy.back': ['回到原稿', 'Back to draft', '元の台本へ'],
  'copy.reset': ['重置范例', 'Reset example', '作例を初期化'],
  maker: ['一幕剧场', 'Pocket Stage', 'ひと幕シアター'],
  create: ['新建', 'New', '新規'],
  open: ['打开', 'Open', '開く'],
  draft: ['下载草稿', 'Save draft', '下書き保存'],
  share: ['导出', 'Export', '書き出し'],
  undo: ['撤销', 'Undo', '元に戻す'],
  redo: ['重做', 'Redo', 'やり直す'],
  story: ['剧本', 'Story', '台本'],
  map: ['地图', 'Map', 'マップ'],
  location: ['放置位置', 'Place on map', '配置するもの'],
  spawn: ['出发点', 'Start', '出発地点'],
  post: ['向导', 'Guide', '案内人'],
  rover: ['敌人', 'Enemy', '敵'],
  turn: ['折返点', 'Turnaround', '折り返し'],
  behavior: ['地图上的敌人', 'Field enemy', 'マップ上の敵'],
  absent: ['只通过对话交战', 'Battle by talking only', '会話でのみバトル'],
  patrol: ['来回巡逻，碰到就开战', 'Patrol and fight on contact', '巡回し、触れるとバトル'],
  chase: ['巡逻，发现后追击', 'Patrol and chase on sight', '見つけたら追いかける'],
  delay: ['队友跟随延迟', 'Ally follow delay', '仲間の追従間隔'],
  pace: ['追击速度', 'Chase speed', '追跡速度'],
  reach: ['视野半径', 'Sight radius', '視野の半径'],
  mapTest: ['观察路线', 'Test paths', '経路テスト'],
  followHelp: [
    '延迟越长，队友离你越远。按住 X 奔跑，再拐个弯，看看队友怎样跟上。',
    'A longer delay widens the gap. Hold X to run, then take a turn to see how your ally follows.',
    '間隔を長くすると仲間が後ろを歩きます。X を押しながら走り、角を曲がってみましょう。',
  ],
  mapHelp: [
    '选一个位置，点地面放置，或直接拖动角色。用「观察路线」检查队友脚印和敌人视野。',
    'Pick a marker and click the ground, or drag a character. Test paths shows the trail and enemy vision.',
    '項目を選んで地面をタップするか、キャラをドラッグします。経路テストで足跡と敵の視界が見えます。',
  ],
  overlap: [
    '出发点离向导或敌人太近。请再挪开一点。',
    'Move the start away from the guide and the enemy.',
    '出発地点を案内人や敵からもう少し離してください。',
  ],
  pathHelp: [
    '青线是队员跟随的足迹。敌人会沿黄线巡逻，发现玩家时视野变红。',
    'Cyan marks the party trail. Enemies patrol the yellow line. Red means you’ve been spotted.',
    '水色は仲間がたどる足跡、黄色は敵の巡回路です。敵に見つかると視界が赤くなります。',
  ],
  shareResult: [
    '对话与巡逻会触发同一场战斗。战后回去找向导说话。',
    'Both routes lead to the same battle. Talk to the guide again afterwards.',
    'どちらの経路でも同じ戦いになります。戦闘後は案内人にもう一度話しかけましょう。',
  ],
  battle: ['战斗', 'Battle', 'バトル'],
  waves: ['弹幕', 'Waves', '弾幕'],
  title: ['游戏标题', 'Game title', 'タイトル'],
  guide: ['向导', 'Guide', '案内人'],
  hero: ['主角', 'Leader', '主人公'],
  friend: ['队友', 'Ally', '仲間'],
  hello: ['开场对白', 'Opening line', '最初のセリフ'],
  yes: ['应战选项', 'Accept', '挑む選択肢'],
  no: ['离开选项', 'Decline', '断る選択肢'],
  voice: ['向导声线', 'Guide’s voice', '案内人の声'],
  enemyVoice: ['敌人声线', 'Enemy voice', '敵の声'],
  hear: ['试听', 'Listen', '試聴'],
  hearGuide: ['试听向导声线', 'Listen to guide voice', '案内人の声を試聴'],
  hearEnemy: ['试听敌人声线', 'Listen to enemy voice', '敵の声を試聴'],
  noAudio: ['无法播放声音', 'Audio unavailable', '音声を再生できません'],
  rate: ['每秒字数', 'Letters / sec', '文字数 / 秒'],
  effect: ['文字效果', 'Text effect', '文字演出'],
  plain: ['普通', 'Plain', '通常'],
  wave: ['波浪', 'Ripple', '波'],
  shake: ['颤抖', 'Shake', '振動'],
  gold: ['金色', 'Gold', '金色'],
  outcomes: ['战后对白', 'After the battle', 'バトルの後'],
  safe: ['饶恕后', 'After sparing', '逃がした時'],
  quiet: ['击败后', 'After defeating', '倒した時'],
  moth: ['敌人名字', 'Enemy name', '敵の名前'],
  hp: ['生命上限', 'Max HP', '最大 HP'],
  dance: ['行动一', 'First ACT', '行動 1'],
  sing: ['行动二', 'Second ACT', '行動 2'],
  mercy: ['饶恕进度', 'Mercy gain', '逃がすゲージ'],
  flavor: ['选令提示', 'Command text', 'コマンドの説明'],
  taunt: ['攻击前的发言', 'Before the attack', '攻撃前のセリフ'],
  menu: ['敌人如何干扰菜单', 'Enemy menu control', '敵によるメニュー操作'],
  steady: ['保持原位', 'Stay still', '固定'],
  drift: ['上下起伏', 'Sway', '上下に揺れる'],
  attack: ['音符袭击光标', 'Notes target the cursor', '音符でカーソルを攻撃'],
  combo: [
    '先用行动一，队友防御。下回合用行动二花费 16 TP，队友就能饶恕。',
    'Use the first ACT and defend. Next turn, spend 16 TP on the second ACT and spare with your ally.',
    '最初は行動 1 と防御。次のターンに 16 TP で行動 2 を使い、仲間が敵を逃がせます。',
  ],
  rain: ['弹幕组名称', 'Attack name', '弾幕名'],
  pattern: ['波次', 'Wave', 'ウェーブ'],
  waveName: ['本波名称', 'Wave title', 'この弾幕の名前'],
  waveInvalid: [
    '名称过长或含有隐藏控制符。',
    'Title too long or contains hidden controls.',
    '長すぎるか、制御文字が含まれています。',
  ],
  add: ['加一波', 'Add wave', '追加'],
  copy: ['复制', 'Duplicate', '複製'],
  remove: ['删除', 'Delete', '削除'],
  soul: ['灵魂', 'Soul', 'ソウル'],
  free: ['自由', 'Free', '自由'],
  gravity: ['重力', 'Gravity', '重力'],
  guard: ['举盾', 'Shield', 'ガード'],
  shot: ['射击', 'Shoot', '射撃'],
  dash: ['冲刺', 'Dash', 'ダッシュ'],
  rail: ['轨道', 'Rails', 'レール'],
  light: ['光圈', 'Light', '光'],
  restore: ['套用预设', 'Use preset', 'お手本を適用'],
  clear: ['清空', 'Clear', '消去'],
  speed: ['弹速', 'Speed', '弾速'],
  beat: ['间隔', 'Interval', '間隔'],
  damage: ['威力', 'Power', '威力'],
  tilt: ['旋转幅度', 'Rotation', '回転角度'],
  o: ['普通弹', 'Normal', '通常'],
  b: ['动则伤', 'Hurts if moving', '動くと被弾'],
  a: ['停则伤', 'Hurts if still', '止まると被弾'],
  '+': ['回复', 'Heal', '回復'],
  '*': ['TP', 'TP', 'TP'],
  '.': ['擦除', 'Erase', '消しゴム'],
  paint: [
    '从左到右发射。点按或拖动涂色，再点同色可擦掉。',
    'Columns fire from left to right. Drag to paint. Tap the same color to erase.',
    '左から順番に発射。ドラッグで描き、同じ色を押すと消えます。',
  ],
  shieldPaint: [
    '八行对应八个来弹方向。建议每拍只放一颗普通弹。',
    'Rows show incoming directions. Try one normal shot per beat.',
    '各行は弾の来る方向です。1 拍に通常弾 1 発がおすすめです。',
  ],
  language: ['编辑语言与游戏默认语言', 'Writing and starting language', '編集とゲーム開始時の言語'],
  editor: ['编辑预览', 'Preview', 'プレビュー'],
  playing: ['正在试玩', 'Playing', 'プレイ中'],
  listen: ['试听对白', 'Hear dialogue', 'セリフ再生'],
  fight: ['试战斗', 'Test battle', 'バトルテスト'],
  dodge: ['试弹幕', 'Test wave', '弾幕テスト'],
  demo: ['无伤示范', 'No-hit demo', 'ノーダメージ例'],
  run: ['从头试玩', 'Play from start', '最初から遊ぶ'],
  stop: ['返回编辑', 'Back to editing', '編集に戻る'],
  pause: ['暂停', 'Pause', '一時停止'],
  resume: ['继续', 'Resume', '再開'],
  restart: ['重新开始', 'Restart', 'やり直す'],
  step: ['下一帧', 'Next frame', '次のコマ'],
  take: ['从这里接手', 'Take over', 'ここから操作'],
  scrub: ['定位到帧', 'Seek to frame', 'フレーム移動'],
  frame: ['帧', 'frames', 'フレーム'],
  end: ['这一波结束', 'Wave complete', 'ウェーブ終了'],
  controls: [
    '方向键移动或选择。Z 确认，X 快进或返回，C 背包，P 暂停。',
    'Arrows move or select. Z confirms, X skips or goes back, C opens the bag, P pauses.',
    '矢印で移動・選択。Z 決定、X 早送り・戻る、C 持ち物、P 一時停止。',
  ],
  storyHelp: [
    '修改文字后点「试听对白」。另一种语言有自己的剧本，右上角可以切换。',
    'Edit a line and press Hear dialogue. Each language has its own script. Switch at the top.',
    'セリフを書いたら「セリフ再生」を押します。右上の言語を変えて翻訳も編集できます。',
  ],
  waveHelp: [
    '改动预设后，可自行试玩，拖动进度条回看受击位置，再接手。',
    'After editing a wave, play it, scrub back to a hit and take over.',
    '変更後は試しに遊び、被弾の少し前まで戻して操作を引き継げます。',
  ],
  sampleHelp: [
    '试试无伤示范。可以暂停、逐帧看操作，或从中途接手。',
    'Pause the no-hit demo, step through it or take over the controls.',
    'お手本は一時停止してコマ送りや途中からの操作ができます。',
  ],
  saveOk: ['已暂存到此浏览器', 'Saved in this browser', 'このブラウザーに一時保存済み'],
  noSave: [
    '无法暂存，请下载草稿',
    'Storage unavailable. Save a draft.',
    '一時保存できません。下書きを保存してください。',
  ],
  opened: [
    '已打开。撤销可恢复上一个作品。',
    'Opened. Undo restores the previous work.',
    '開きました。元に戻すと前の作品に戻ります。',
  ],
  made: [
    '已新建，使用独立存档。',
    'New game with its own saves.',
    '新規作成。セーブは作品ごとに分かれます。',
  ],
  dropDraft: [
    '松开以打开草稿 JSON 或游戏 HTML',
    'Drop one draft JSON or game HTML',
    '下書き JSON またはゲーム HTML をドロップ',
  ],
  dropDraftHint: [
    '可撤销换稿。插件附件需要重新添加。',
    'Undo restores your draft. Add plugin files again if needed.',
    '台本は元に戻せます。プラグインは追加し直してください。',
  ],
  draftChanged: [
    '打开期间你修改了草稿。已保留编辑，重新打开即可导入。',
    'You edited this draft while the file was opening. Edits kept. Open again to import.',
    '読込中に編集したため変更を保持しました。取り込むにはもう一度開いてください。',
  ],
  failed: [
    '无法打开。请选择本工具的草稿 JSON 或直接导出的游戏 HTML。',
    'Choose a draft JSON or a game HTML exported directly from this editor.',
    '下書きの JSON またはこのエディターから直接書き出したゲームの HTML を選んでください。',
  ],
  empty: ['这里还有空白。', 'Fill in this field.', 'この欄を入力してください。'],
  'reel.missing': [
    '分镜中的图集或动画标签已不存在。',
    'A storyboard sprite or tag is missing.',
    '絵コンテの画像かアニメタグがありません。',
  ],
  'reel.track': ['轨道', 'Track', 'トラック'],
  braces: [
    '请去掉花括号，使用文字效果选项。',
    'Remove braces and use the text effect control.',
    '波括弧を消して、文字演出を選択してください。',
  ],
  error: [
    '下载失败，草稿仍在。',
    'Download failed. Your draft is intact.',
    '保存に失敗しました。下書きはそのままです。',
  ],
  exported: [
    '已生成文件。请查看浏览器的下载记录。',
    'File created. Check your downloads.',
    'ファイルを生成しました。ダウンロードを確認してください。',
  ],
  publish: ['导出作品', 'Export game', '作品の書き出し'],
  multilingual: ['发布全部三种语言', 'Include all three languages', '3 言語をすべて含める'],
  one: [
    '只公开当前语言。另两份译文只保存在完整草稿里。',
    'Only the current language will ship. Save a draft to keep the other translations.',
    '今の言語だけを公開します。他の翻訳は下書きに保存してください。',
  ],
  all: [
    '三份译文都会公开。打开游戏时默认使用当前语言。',
    'All translations will ship. The game starts in the current language.',
    '全言語を公開します。現在の言語でゲームが始まります。',
  ],
  modules: ['随游戏发布的插件', 'Plugins to include', 'ゲームに同梱するプラグイン'],
  moduleHint: [
    '只选可信且允许分发的独立脚本。HTML 和 ZIP 里的游戏会按顺序加载，脚本拥有页面权限。编辑器不运行脚本，草稿不保存脚本。重新打开作品后需要重选。',
    'Choose trusted scripts you can redistribute. Games in HTML and ZIP load them in order with page permissions. The editor never runs them. Drafts omit scripts. Select them again after reopening.',
    '信頼できる再配布可能なスクリプトだけを選んでください。HTML・ZIP のゲームではページ権限で順に読み込みます。編集画面では実行せず、下書きにも残りません。再度開いたら選び直してください。',
  ],
  addModule: ['添加 .mjs 或 .js', 'Add .mjs or .js', '.mjs / .js を追加'],
  removeModule: ['移除', 'Remove', '外す'],
  moduleInvalid: [
    '未添加本批文件。请选择非空的 UTF-8 单文件 JS 模块。',
    'Nothing added. Choose nonempty UTF-8 JavaScript modules.',
    '追加できません。空でない UTF-8 の JS モジュールを選んでください。',
  ],
  html: ['单页游戏', 'Playable HTML', 'ゲーム HTML'],
  playerHelp: [
    '给玩家。下载后打开就能玩，可离线运行。',
    'For players. Open it in a browser, even offline.',
    '配布用。ブラウザーで開くとオフラインで遊べます。',
  ],
  source: ['源工程', 'Source project', 'ソース一式'],
  sourceHelp: [
    '给开发者。附引擎、剧本、源码和游戏单页。',
    'For developers. Includes the engine, script, source and game.',
    '開発用。エンジン、台本、コード、ゲームが入っています。',
  ],
  draftHelp: [
    '保留三语原稿。回到本页点「打开」继续编辑。',
    'Keep all translations. Press Open here to edit later.',
    '全言語を保存。この画面で「開く」を押すと編集を続けられます。',
  ],
  close: ['关闭', 'Close', '閉じる'],
  start: [
    '靠近向导按 Z，选左边开始战斗。',
    'Go to the guide and press Z. Pick the left option to fight.',
    '案内人に近づき Z で話しかけ、左の選択肢でバトルへ。',
  ],
} as const satisfies Record<string, readonly [string, string, string]>

export type Label = keyof typeof labels
/** @brief 字符串只写入文本节点，不将作者稿件解释为 HTML。 */
export function translator(tag: Locale) {
  const index = languages.indexOf(tag)
  return (key: Label) => labels[key][index]
}
