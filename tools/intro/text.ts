/** @file 三语导览。各语言必须有同样的界面词条和故事段落。 */
export type Language = 'zh-CN' | 'en' | 'ja'
export type Scene = 'thread' | 'bridge' | 'battle'
type Example = { label: string; title: string; story: string; rule: string; alt: string }
type Copy = {
  subtitle: string
  description: string
  play: string
  edit: string
  sample: string
  scene: string
  intro: string
  help: string
  mobile: string
  desktop: string
  keep: string
  keepText: string
  keepPlayer: string
  keepMaker: string
  learn: string
  external: string
  src: string
  docs: string
  kit: string
  back: string
  editor: string
  mode: string
  ask: string
  corrupt: string
  guide: string
  chapters: Record<Scene, Example>
}
export const copy = {
  'zh-CN': {
    subtitle: '开源 TypeScript 像素 RPG 引擎',
    description:
      '用「一幕剧场」搭建地图、写分支对白、编排小队战斗和弹幕。写好故事，导出一个 HTML 文件，离线也能玩。',
    play: '立即试玩',
    edit: '打开编辑器',
    sample: '少了一寸的影子',
    scene: '一枚活扣，三个场景',
    intro: '捡起一根红线，看看它怎样改变这段故事。',
    help: '怎么操作',
    mobile:
      '手机默认使用十字键。游戏内打开「设置 → 触屏方向」就能换成八向摇杆。编辑器试玩时，在 C、X、Z 上方切换。',
    desktop: '键盘用方向键移动。按 Z 确认，X 返回，C 打开菜单。',
    keep: '保存到本机',
    keepText: '这两份网页已经包含在介绍页里。保存后可以单独打开，不需要联网。',
    keepPlayer: '保存示例游戏',
    keepMaker: '保存编辑器',
    learn: '继续创作',
    external: '下面的链接需要联网。',
    src: 'TypeScript 示例工程',
    docs: '创作手册',
    kit: '完整离线套件',
    back: '返回介绍',
    editor: '一幕剧场',
    mode: '语言',
    ask: '浏览器没有安全保存这份草稿。请先在编辑器里下载工程文件。仍要关闭吗？',
    corrupt: '这份介绍页没有下载完整，请重新下载后再打开。',
    guide: 'AUTHORING.md',
    chapters: {
      thread: {
        label: '裁缝铺',
        title: '用红线换一枚活扣',
        story:
          '在裁缝铺左下角拾起红线，再到柜台听茸师傅讲完「少的一寸」。选择「加工」，请他做一枚活扣。',
        rule: '听完故事，商店就多了一张配方。你可以在编辑器里改动解锁条件。',
        alt: '铺子左下角，栎和铃拾起红线。',
      },
      bridge: {
        label: '断桥',
        title: '把断桥缝好',
        story: '给栎戴上活扣，再上楼。纸样间的断桥会在脚下接好。过桥前摘下活扣试试，桥还在。',
        rule: '桥会记住自己已经修好。你也可以让它随装备的变化重新断开。',
        alt: '纸样间里，红线跨过裂缝，织成了一座桥。',
      },
      battle: {
        label: '战斗',
        title: '在战斗中亮出活扣',
        story:
          '戴着活扣，可以对卷先生使用「亮出活扣」。摘下后，这条指令就会消失。轮到对方时，用方向键移动红心，擦过飞来的扣子来积攒 TP。',
        rule: '战斗菜单会检查队员的装备。过桥前的选择，到了战场上仍然算数。',
        alt: '倾斜的战斗框里，红心擦过弹幕，亮起心形护盾。',
      },
    },
  },
  en: {
    subtitle: 'Open-source TypeScript RPG engine',
    description:
      'Build maps, write branching dialogue and choreograph party battles and bullet patterns in Pocket Stage. Export a single HTML file that plays offline.',
    play: 'Play the demo',
    edit: 'Open the editor',
    sample: 'A Stitch Short',
    scene: 'One clasp, three scenes',
    intro: 'Pick up a spool of red thread. Follow it through the story.',
    help: 'Controls',
    mobile:
      'Touch controls start with a D-pad. Choose Settings → Touch movement for an eight-way joystick. During an editor playtest, switch above C, X and Z.',
    desktop: 'Use the arrow keys to move. Press Z to confirm, X to go back and C for the menu.',
    keep: 'Save a local copy',
    keepText: 'Both pages are included here. Save either file to open it separately, even offline.',
    keepPlayer: 'Save the demo',
    keepMaker: 'Save the editor',
    learn: 'Make your own',
    external: 'These links require a connection.',
    src: 'TypeScript project',
    docs: 'Creator guide',
    kit: 'Offline creator kit',
    back: 'Back to overview',
    editor: 'Pocket Stage',
    mode: 'Language',
    ask: 'The draft could not be saved safely in this browser. Download the project in the editor before leaving. Close anyway?',
    corrupt: 'The local copy is incomplete. Please download the overview again.',
    guide: 'QUICKSTART.en.md',
    chapters: {
      thread: {
        label: 'The tailor',
        title: 'Make a clasp',
        story:
          'Collect the red thread in the lower left of the shop. Hear the tailor’s story at the counter, then ask him to craft a clasp.',
        rule: 'A conversation unlocks a recipe. The shop remembers what you heard.',
        alt: 'Roan and a companion find the spool of red thread in the shop.',
      },
      bridge: {
        label: 'The bridge',
        title: 'Mend a bridge',
        story:
          'Equip Roan with the clasp and head upstairs. The gap in the pattern room closes. Even if you take the clasp off, the bridge holds.',
        rule: 'The map can remember past events and check what the party has equipped right now.',
        alt: 'Red stitches form a bridge in the pattern room.',
      },
      battle: {
        label: 'The battle',
        title: 'Show the clasp',
        story:
          'Keep the clasp on to unlock “Show clasp” in battle. Take it off and the command disappears. On the enemy turn, steer the heart past the flying buttons. A close dodge earns TP.',
        rule: 'The command menu responds to the party’s current gear. Decisions can carry over into later scenes.',
        alt: 'A heart-shaped shield lights up after a close dodge inside a tilted battle box.',
      },
    },
  },
  ja: {
    subtitle: 'オープンソースの TypeScript 製 RPG エンジン',
    description:
      '「ひと幕シアター」でマップを描き、会話を分岐させ、仲間との戦闘や弾幕を組み立てます。HTML ファイルひとつで、オフラインでも遊べます。',
    play: '短編を遊ぶ',
    edit: 'エディターを開く',
    sample: '影をひと縫い',
    scene: '留め具がつなぐ三つの場面',
    intro: '赤い糸を拾って、その先の物語をたどってみましょう。',
    help: '操作方法',
    mobile:
      'スマートフォンの初期設定は十字キーです。「せってい → タッチ移動」で 8 方向のスティックに変更できます。エディターの試遊中は C、X、Z の上で切り替えます。',
    desktop: '方向キーで移動、Z で決定、X で戻る、C でメニューを開きます。',
    keep: '端末に保存',
    keepText: 'どちらのページもこのファイルに含まれています。保存すると、オフラインでも単独で開けます。',
    keepPlayer: '短編を保存',
    keepMaker: 'エディターを保存',
    learn: '自分で作ってみる',
    external: '以下のリンクにはインターネット接続が必要です。',
    src: 'TypeScript プロジェクト',
    docs: '制作ガイド',
    kit: 'オフライン制作キット',
    back: '紹介に戻る',
    editor: 'ひと幕シアター',
    mode: '言語',
    ask: '下書きを安全に保存できませんでした。エディターでプロジェクトをダウンロードしてください。このまま閉じますか？',
    corrupt: 'このファイルは完全に保存されていません。もう一度ダウンロードしてください。',
    guide: 'QUICKSTART.ja.md',
    chapters: {
      thread: {
        label: '仕立屋',
        title: '留め具を作る',
        story:
          'お店の左下で赤い糸を拾い、カウンターでモコさんの話を最後まで聞きます。そのあと、赤い糸で留め具を作ってもらいましょう。',
        rule: '話を聞くとレシピが増えます。話した内容をお店が覚えています。',
        alt: 'お店の左下で二人が赤い糸を拾う場面。',
      },
      bridge: {
        label: '壊れた橋',
        title: '橋を縫い直す',
        story:
          '留め具を装備して上の階に行くと、型紙の部屋に橋がかかります。渡る前に留め具を外しても、橋は残ります。',
        rule: 'マップには過去の出来事を記録でき、現在の装備も確認できます。',
        alt: '型紙の部屋で赤い縫い目が橋になる場面。',
      },
      battle: {
        label: 'バトル',
        title: '留め具を見せる',
        story:
          '留め具を装備したままなら、戦闘で「留め具を見せる」を選べます。外すとこのコマンドは消えます。相手の番ではハートを動かし、飛んでくるボタンをぎりぎりでかわして TP をためます。',
        rule: '装備に応じてコマンドが変わります。選んだ行動は次の場面にも反映できます。',
        alt: '傾いた枠の中で弾をかわすと、ハート形の盾が光ります。',
      },
    },
  },
} satisfies Record<Language, Copy>
