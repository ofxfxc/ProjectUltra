/** @file 工具包的入口说明。录制页和作品的语言独立，地区办理表当前仅提供简体中文。 */
export const languages = ['zh-CN', 'en', 'ja']
export const labels = {
  title: ['试玩和发行工具', 'Playtest & release tools', 'テストプレイと公開準備'],
  sampleHeading: [
    '在同一个选择前，试两种回答',
    'Try both answers to a question',
    '同じ場面で、違う答えを試す',
  ],
  heading: ['在选择之前留一帧', 'Mark the moment before a choice', '選択の直前に目印を残す'],
  intro: [
    '把一幕剧场导出的玩家网页放进录制器。记录按键、标记画面，再从分歧点接手。',
    'Open a game exported by Pocket Stage. Record inputs, mark a frame, then take over at a fork in the story.',
    'ひと幕シアターで書き出したゲームを開き、操作を記録します。分岐の直前に目印を付ければ、そこから違う選択を試せます。',
  ],
  demo: [
    '打开示范录制器，点「体验随附短篇」。在「随附路线」中选一条，点「重演」，停在一张截图，再按 F7 接手。',
    'Open the demo recorder and choose “Try the sample”. Pick a sample route and replay to a marked frame. Press F7 to take over.',
    '実演版の「同梱の短編を試す」を選びます。「同梱ルート」を一つ選んで、目印まで再現したら、F7 で操作を引き継げます。',
  ],
  included: [
    '打开示范录制器，点「体验随附短篇」，按 F7 开始记录。也可以单独玩随附游戏。',
    'Open the demo recorder, choose “Try the sample” and press F7 to record. You can also play the game on its own.',
    '実演版で「同梱の短編を試す」を選んで F7 で記録を開始します。ゲーム単体でも遊べます。',
  ],
  sample: ['打开示范录制器', 'Open demo recorder', '実演版を開く'],
  play: ['单独试玩', 'Play the game', 'ゲームで遊ぶ'],
  record: ['录制自己的游戏', 'Record your game', '自分のゲームを記録'],
  start: ['打开录制器', 'Open recorder', '記録ツールを開く'],
  keys: ['按键与操作', 'Controls', '操作方法'],
  controls: [
    '方向键移动，Z 确认，X 返回，C 打开菜单。触屏可用录制器的虚拟按键。',
    'Move with the arrow keys. Z confirms, X goes back, C opens the menu. Touch controls are available in the recorder.',
    '方向キーで移動、Z で決定、X で戻る、C でメニューを開きます。記録画面にはタッチ操作もあります。',
  ],
  pause: ['开始或暂停录制', 'Record or pause', '記録と一時停止'],
  mark: ['留图并填写标记', 'Capture and label a frame', '場面を保存して名前を付ける'],
  step: ['暂停时前进一步', 'Step one frame when paused', '停止中に 1 フレーム進める'],
  preserve: [
    '保存路线 JSON，并保留对应的原始 HTML。相册 ZIP 存放截图、事件记录和校验表。交给同伴前先检查备注和剧透。',
    'Save the route JSON with its original HTML. An album ZIP holds screenshots, event logs and checksums. Review notes and spoilers before sharing.',
    'ルートの JSON と元の HTML を一緒に保管します。アルバム ZIP には画像、記録、照合用の一覧が入ります。共有前にメモやネタバレを確認してください。',
  ],
  choices: ['路线文件', 'Route files', 'ルートのファイル'],
  captions: [
    '路线使用录制时的游戏语言。切换本页或录制器的语言不会翻译路线内容。',
    'A route uses its recorded game language. Changing the tool language leaves the recording intact.',
    '再現時は記録した言語でゲームが進みます。ツールの表示言語を変えても記録は変わりません。',
  ],
  launch: ['发行准备', 'Release checklist', '公開前の確認'],
  about: [
    '按产品、地区和渠道整理署名、授权与办理入口。保存进度后，用「打开记录」读回。此工具只整理资料，不会提交申请。',
    'The Simplified Chinese planner lists credits, permissions and official resources by product and market. Progress stays local. It does not file applications.',
    '簡体字中国語のチェックリストです。作品と地域に応じてクレジット、許諾、公的窓口を整理します。申請は行いません。',
  ],
  one: ['核对创作贡献与许可', 'Check authorship and permissions', '制作への寄与と許諾を確認'],
  two: ['按市场核算费用', 'Estimate fees for each market', '地域ごとの費用を試算'],
  three: [
    '起草中英文询问信',
    'Draft inquiries in Chinese and English',
    '中国語と英語の問い合わせ文を下書き',
  ],
  launchLink: ['新建清单', 'Open planner in Chinese', '中国語の確認表を開く'],
  trusted: [
    '只打开自己制作或信任的游戏。玩家 HTML 可以运行脚本。工具包里的文件可以离线使用，外部办事链接需要联网。',
    'Only open trusted games. Player HTML can run scripts. Tools work offline. External agency and store links require an internet connection.',
    '信頼できるゲームだけを開いてください。ゲームの HTML はスクリプトを実行できます。ツールはオフラインで使えます。外部リンクは通信が必要です。',
  ],
  legal: ['工具许可', 'Tool license', 'ツールのライセンス'],
  check: ['文件摘要', 'Checksums', 'ハッシュ一覧'],
  gameRights: [
    '随附作品的授权与署名见游戏内说明。对外分发前另行确认。',
    'Check in-game notices and rights for the included game before redistribution.',
    '同梱作品のクレジットや利用条件はゲーム内で確認し、再配布の許可を別途確認してください。',
  ],
}
