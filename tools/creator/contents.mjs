/** @file 手册导航共用的三语词条。路径同时是目录项与搜索别名的键。 */
export const languages = ['zh-CN', 'en', 'ja']
const groups = [
  [
    ['开始', 'Start', 'はじめに'],
    [
      ['README', '使用说明', 'Project overview', 'プロジェクト概要'],
      ['docs/QUICKSTART.en', 'English guide', 'English guide', 'English guide'],
      ['docs/QUICKSTART.ja', '日本語ガイド', '日本語ガイド', '日本語ガイド'],
      ['docs/PLAY', '剧情攻略', 'Controls and routes', '操作と攻略'],
      ['docs/TIDEFOLD', '折潮岬制作笔记', 'Inside Tidefold', '潮折り岬の制作ノート'],
      ['docs/NIGHTLINE', '夜间回线制作笔记', 'Inside The Night Line', '夜間回線の制作ノート'],
      ['docs/RESEARCH', '玩法与设计资料', 'Design references', '設計の参考資料'],
    ],
  ],
  [
    ['创作', 'Create', '制作'],
    [
      ['docs/lesson/README', '第一课 · 小灯蛾的假条', 'First lesson', '最初のレッスン'],
      ['docs/MAKER', '一幕剧场', 'Pocket Stage', 'ひと幕シアター'],
      [
        'docs/EIGHTH_BELL',
        '第二课 · 等到第八声',
        'Second lesson · The Eighth Bell',
        '第2課 · 八つ目の鐘を待って',
      ],
      [
        'docs/MOON_BOWL',
        '第三课 · 借一碗月亮',
        'Third lesson · A Bowl of Moonlight',
        '第3課 · お月さまをひと椀',
      ],
      [
        'docs/RETURN_POST',
        '第四课 · 寄给长大的我',
        'Fourth lesson · To Me, All Grown Up',
        '第4課 · おとなのぼくへ',
      ],
      [
        'docs/APPLAUSE',
        '第五课 · 请把掌声分成两份',
        'Fifth lesson · Applause for Two',
        '第5課 · ふたりぶんの拍手',
      ],
      ['docs/WEATHER', '第六课 · 海底气象台', 'Sixth lesson · The Weather Below', '第6課・海底気象台'],
      [
        'docs/FILM',
        '第七课 · 散场以后',
        'Seventh lesson · One More Frame',
        '第7課・エンドロールのあとで',
      ],
      ['docs/DAY_OFF', '第八课 · 影子放假那天', 'Eighth lesson · A Day Off', '第8課・影の休日'],
      ['docs/WHALELIGHT', '第九课 · 鲸灯夜市', 'Ninth lesson · Whalelight Fair', '第9課・鯨灯夜市'],
      [
        'docs/ONE_STOP',
        '第十课 · 多出来的一站',
        'Tenth lesson · One Stop Further',
        '第10課・もうひと駅',
      ],
      [
        'docs/STITCH',
        '第十一课 · 少了一寸的影子',
        'Lesson eleven · A Stitch Short',
        '第11課・影をひと縫い',
      ],
      ['AStitchShort', '修改店铺与裁缝战', 'Edit a shop and a battle', '店と仕立屋のバトルを編集'],
      ['OneStopFurther', '编排人物与场景', 'Direct actors and scenes', '人物と場面の演出'],
      ['Whalelight', '编写条件弹幕与配乐', 'Edit patterns and music', '弾幕とパートを編集'],
      [
        'DayOff',
        '编辑天台的镜头和事件',
        'Edit cameras and rooftop events',
        '屋上のカメラとイベントを編集',
      ],
      ['OneMoreFrame', '改写三场战斗与电影结局', 'Edit the encounters and endings', '戦闘と結末を編集'],
      ['WeatherBelow', '改写气象台的四间房', 'Edit the weather station', '気象台の4部屋を編集'],
      ['ApplauseForTwo', '编辑双人剧场与对手编队', 'Edit the puppet theatre', '人形劇と編成の編集'],
      ['ReturnPost', '编辑夜间邮局与动画', 'Edit the night post office', '夜の郵便局と動作の編集'],
      ['MoonBowl', '编辑夜市地图与剧情', 'Edit the night market', '夜店の地図と物語'],
      ['EighthBell', '修改创作页工程', 'Edit a Pocket Stage export', 'ひと幕シアターの出力を編集'],
      ['MyGame', '修改示例工程', 'Edit the starter', 'ひな形を改造する'],
      ['docs/AUTHORING', '创建完整项目', 'Start a project', 'プロジェクトの作成'],
      ['docs/CAMPAIGN', '连续剧情', 'Chapters and continuity', '連続する章と分岐'],
      ['docs/WORLD', '地图、跟随和追击', 'Maps, followers and pursuit', 'マップと追従・追跡'],
      ['docs/ACTORS', '路线、追击与动作', 'Routes, pursuit and gestures', '経路・追跡・しぐさ'],
      ['docs/ITEMS', '物资、寄存与商店', 'Inventory, storage and shops', '持ち物・預かり・お店'],
      ['docs/CREW', '队伍与魔法', 'Party and magic', '仲間と魔法'],
      ['docs/CAMERA', '相机、三维投影与拾取', 'Camera, 3D and picking', 'カメラ・3D 投影と選択'],
      ['docs/BEHAVIOUR', '状态机与效用 AI', 'State machines and utility AI', '状態遷移と効用 AI'],
      ['docs/SCENES', '对白和过场', 'Dialogue and cutscenes', '会話とイベントシーン'],
      ['docs/BATTLE', '战斗和弹幕', 'Battle and bullet patterns', '戦闘と弾幕'],
      ['docs/PATTERNS', '弹谱与无伤路线', 'Patterns and no-hit routes', '弾幕譜とノーダメージルート'],
      ['docs/ART', '角色、关键帧与事件', 'Sprites, frames and events', 'キャラクターとイベント'],
      ['docs/BUBBLES', '气泡和排版', 'Bubbles and typography', '吹き出しと文字組み'],
    ],
  ],
  [
    ['扩展', 'Extend', '拡張'],
    [
      ['docs/EVENTS', '事件与存档', 'Events and saves', 'イベントとセーブ'],
      ['docs/SIGNALS', '事件索引', 'Event reference', 'イベント索引'],
      ['docs/PLUGINS', '加载第三方插件', 'Load plugins', 'プラグインの読込'],
      ['MyPlugin', '修改回潮插件', 'Edit the Recall plugin', 'プラグインを改造する'],
      ['docs/API', 'API · 按名称检索', 'API reference', 'API 索引'],
      ['docs/HOSTED', '托管会话与暂停', 'Hosted sessions and pauses', 'ホスト連携と一時停止'],
      ['docs/BUILD', '构建与优化', 'Build and optimize', 'ビルドと最適化'],
      ['docs/PERFORMANCE', '性能与开销', 'Performance', '性能と負荷'],
      ['docs/TOUR', '录制、复验与分支接手', 'Record and replay a playtest', 'ルートの記録と再現'],
      ['docs/DEVELOPMENT', '调试与发布', 'Debug and release', 'デバッグと配布'],
      ['docs/LAUNCH', '发行准备页', 'Launch planner in Chinese', '配信準備ツール（中国語）'],
      ['docs/TRADEMARKS', '商标申请与费用', 'Trademark filings and fees', '商標の出願と費用'],
      ['docs/PUBLISHING', '权属、登记和发行', 'Rights and publication', '権利と登録・配信'],
      ['docs/MARKETS', '分地区发行核对', 'Review by market', '地域別の配信確認'],
    ],
  ],
  [
    ['资源', 'Assets', '素材'],
    [
      ['Assets', '素材目录', 'Asset catalog', '素材の一覧'],
      ['docs/RESOURCES', '接入资源', 'Import resources', '素材の組み込み'],
      ['docs/SPRITES', '动画与图集', 'Animation and sprites', 'アニメと画像'],
      ['docs/SOUND', '声音与配乐', 'Sound and music', '音と音楽'],
      ['docs/I18N', '多语言', 'Localization', '多言語対応'],
      ['docs/TILED', 'Tiled 地图', 'Tiled maps', 'Tiled マップ'],
    ],
  ],
]
export const phrases = {
  menu: ['目录', 'Guides', '目次'],
  close: ['关闭目录　×', 'Close　×', '閉じる　×'],
  studio: ['工作台', 'Workshop', 'ワークショップ'],
  maker: ['一幕剧场', 'Maker', '制作'],
  assets: ['素材', 'Assets', '素材'],
  home: ['回到首页', 'Home', 'ホーム'],
  top: ['回到顶部', 'Top', '先頭へ'],
  language: ['界面语言', 'Interface language', '表示言語'],
  search: [
    '搜索标题、事件、API 和文件名　/',
    'Find a heading, event, API or file　/',
    '見出し、イベント、API、ファイル名を検索　/',
  ],
  none: [
    '没有匹配项。试试 menu:open、Arena 或 气泡。',
    'No match. Try menu:open or Arena.',
    '該当なし。menu:open や Arena でお試しください。',
  ],
  'body-zh-CN': ['正文为简体中文', 'Article in Simplified Chinese', '本文は簡体字中国語です'],
  'body-en': ['正文为英文', 'Article in English', '本文は英語です'],
  'body-ja': ['正文为日文', 'Article in Japanese', '本文は日本語です'],
}
export const nav = groups.map(([header, rows], index) => {
  const id = 'section-' + index
  phrases[id] = header
  return [
    id,
    rows.map(([page, ...labels]) => {
      phrases[page] = labels
      return page
    }),
  ]
})
