# ProjectUltra · 一幕剧场

本目录是游戏的可编辑工程。双击 `index.html` 就能玩。方向键移动，按 Z 交谈和确认，X 快进和返回，C 打开背包。标题左侧的「i」在游戏内显示署名、引擎和字体许可。

触屏可沿十字键滑动，靠近斜角会同时按住两个方向，回到中心就停下。右手仍可按 X 切换速度。窄横屏会把方向键排成一行。按钮和布局在 `src/page.html`，触控映射在 `src/touch.ts`。更换键位时一起修改读屏标签 `data-label`。

### 先认清要发的文件

只玩游戏就发单页。工程里还有可读的剧本、素材和源文件。平台若要求 ZIP，用创作页的「网页上传包」，让 `index.html` 位于根目录。单页也能被重新读取，请把合同、证件和未发表材料留在私有档案。

- `CREDITS.txt` 是主语言公开署名。其他发布语言使用 `CREDITS.en.txt` 等同名译本。手动修改工程后也要更新相应文本并重建。直接改游戏里的署名，建议在创作页「导出 → 作品信息与署名」完成。
- `LICENSE-ProjectUltra.txt` 是引擎与模板许可。`vendor/NOTICES.txt` 包含引擎与字体声明。请保留适用的声明。你新增的剧情、素材、插件和翻译由各自权利人决定许可，改工程名不会改变权利归属。发行前参看[权属与登记](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/PUBLISHING.md)。
- 改作品版本时同步更新 `package.json` 和 `package-lock.json` 的根工程版本。不要为此修改存档编号。换一款独立游戏时再分配新编号。

### 开场、选档和迁移

在创作器的「导出 → 标题画面和存档」选择图集、片段、菜单方向和 1 至 12 个存档位。工程内的 `src/opening.ts` 读取这份配置，`src/front.ts` 连接标题，`src/transfer.ts` 处理玩家选中的文件。普通网页和插件版的存档编号分开。载入 JSON 不覆盖本地进度，想保留这次游玩请再存档。

网页内嵌试玩时，若不能直接下载，选「存档文件 → 文本」，在下方点「当前进度」。手动复制到私人位置。同一作品可粘贴后检查摘要再读入，关闭窗口会清空文字。`src/save-text.ts` 只负责界面切换和选择，文件与文本共用同一套验证。

### 范例路线

《少了一寸的影子》从灯芯裁缝铺出发。先和伞下的一寸说话。在左下拿红线，向店主打听一寸，再选加工，做一枚活扣给栎装备。也可以直接去右上的纸样间，调查断桥前的踏板。战斗中先拉住卷先生的线头、与小裁比剪刀，然后打活结、剪线尾，最后分别饶恕。上天台后试试把伞交给一寸。查找物资和商店可看 `src/supplies/cast.ts`、`src/supplies/front.ts`。行动条件见 `src/acts.ts` 和 `src/flags.ts`。详见[短篇创作课](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/STITCH.md)。

在初始的两人剧本中，先跟向导说话，选左边的选项。第一轮由主角用第一项行动，队友防御。第二轮由主角用第二项行动，队友饶恕。两次请选同一个目标。自编剧本的条件和消耗可能不同。

《多出来的一站》里，到左侧车门按 Z。选择等人，看两名队友分头行动，再上车调查尾厢中央的拉闸。第一轮铃羽对整点先生「对表」，铆钉对剪票燕「修票钳」，微光防御。第二轮两人继续各自的行动，第三轮分别饶恕。再按 Z 下车，调查时钟下方的信号杆。人物路线见 `src/movement.ts`，条件布景见 `src/backdrop.ts`，战后事件见 `src/battle-signals.ts`。

《鲸灯夜市》里，向右走到售票口按 Z，再找摊主。用 `src/mix.ts` 调整每个声部在什么情况下响起。`src/blocking.ts` 控制弹幕期间的站位，`src/circuit.ts` 把弹谱标记交给地图。

《影子放假那天》里，去左侧电梯前按 Z，再站到太阳上。第二张图按 V 放下桥。用 `src/lens/track.ts` 调跟拍，用 `src/logic/runtime.ts` 查看条件和动作的执行顺序。`src/logic/order.ts` 允许插件只改这一次动作。

《散场以后》从检票口开始。先按 Z，过检后向右走到灯牌。打开剧本可以修改每场战斗的阵容、个人结果和画面。

## 在浏览器继续写

在同版本的创作页点「打开」，选这里的 `src/draft.json`，也能选刚导出的 `index.html`。下载的游戏和工程只保留发布所选的译文。单语模式下，其他语言重置成示例。请单独下载完整草稿保留未发布的译文。

## 用 TypeScript 继续开发

安装 Node.js 24。在解压后的目录运行下面两条命令。初次安装开发依赖需要联网，引擎包和字体已放在 `vendor/`。

```sh
npm ci
npm run dev
```

在浏览器打开 [本地游戏](http://127.0.0.1:5174/)。修改后刷新即可。运行 `npm run build` 会检查类型和内容，再用源码生成新的 `index.html`。重新编译的网页不再保留创作页的数据节点，请用 `src/draft.json` 重新导入。

- `src/draft.json` 存放本次导出的剧本和八拍弹幕。每列 8 个字符，从上到下分别表示一条发射道。举盾模式从正上方起顺时针分布。用 `o` 放普通弹，`b` 放只伤移动者的蓝弹，`a` 放只伤静止者的橙弹，`+` 放回复，`*` 放 TP，`.` 留空。
- `src/project.ts` 是引擎读取的入口。`src/game.ts` 负责把剧本组织为房间、角色、遭遇和选令干扰。`src/wave.ts` 负责弹幕。`src/messages.ts` 提供界面文案，剧本文字以 JSON 中的 `lines` 为准。
- `src/main.ts` 负责游戏主机与存档。`src/map.ts` 绘制场景，`src/placement.ts` 把站位和追击设置转成巡逻角色。`src/page.html` 是游戏壳。单页存档按项目 ID 隔离。另开作品请在创作页新建。
- `src/atlas.ts` 校验所有房间，`src/passage.ts` 检查门的条件、出口和落脚位置。`src/conversation.ts` 把多句对白和选项转成游戏事件，`src/climate.ts` 负责房间天气与配乐，`src/attachments.ts` 让物件跟着角色移动。试改《海底气象台》时，先接电话，再往右过桥找纸雨燕。
- 场景物件由 `src/pieces.ts` 定义。`src/fixtures.ts` 负责出现条件和外形，`src/use-piece.ts` 处理领取、掉落、告示和存档灯。试跑时点亮的通道和试跑档不会打包。
- 可选的 `map.ground` 数据由 `src/ground.ts` 验证，`src/ground-story.ts` 把条件图层和踏板接到普通地图事件。地形以 24 像素为一格。基础层不可留空，叠加层中 0 表示继承。用创作页的「地图 → 地面」就能改画或交换 Tiled 文件。
- `src/lineups.ts` 定义场次，`src/settlement.ts` 分别处理整场胜利和个人离场。战斗读取 `src/act-set.ts` 和 `src/phases.ts` 的行动与阶段条件。`src/reel.ts` 校验分镜。让剧情选择镜头，再让镜头发声，快进不会重复发放奖励。
- `src/ensemble.ts` 组合敌人和谱面。`src/members.ts` 维护身份和显示顺序，`src/tuning.ts` 设定 TP、安眠与结算先后。`src/menu.ts` 负责指令干扰。`src/formation.ts` 安排站位，`src/notices.ts` 显示选敌提示。
- `src/tactics.ts` 读取选招规则，`src/reactions.ts` 负责检查条件并生成招式。`src/circuit.ts` 只在实际采用招式后触发信号，剧情胜利后把改动写回地图。开包时可从 `src/draft.json` 找到 `pieces`、`tactics` 和 `look`。未修改的可选字段可以省略。
- `src/costumes.ts` 从 `art` 读取角色与物件的图集绑定。`src/performances.ts` 把交谈和战斗事件送给动作轨。`src/motion-events.ts` 规定哪些帧标记输出可以播放音效或写入开关。可用「剧本 → 角色与图集」导入自己的 PNG 和 Aseprite 标签。
- 手工修改的 TypeScript 不会写回创作页。再次从页面导出时请解压到新目录，按需合并 `src/draft.json`，保留手写代码。

## 发行插件

导出窗口明确选择的脚本位于 `plugins/`，`plugins.json` 列出加载次序，原文件名见 `plugins/README.txt`。没有附带脚本时这几项不存在。自行添加时把可信且可再分发的独立模块放到 `plugins/` 下，并在根目录建立 `plugins.json`，例如 `["afterglow.mjs"]`。运行 `npm run build`，断网试玩生成的 `index.html`。插件具有页面脚本权限。导回编辑器的仅是剧本数据。

## 发布体积

`npm run build -- --outdir=dist/web --inline=auto --report` 输出独立网页和模块体积报告。只需分发 `dist/web/index.html`。自动内嵌压缩仅在加上解码器后文件仍然更小时启用，需要浏览器支持 `DecompressionStream`。兼容老浏览器请保留默认的 `--inline=plain`。调试可用 `--minify=off --shaking=off`。依赖类名和函数名的插件可选 `--minify=safe`。所有开关见 [构建指南](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/BUILD.md)。

## English

Use **Title screen & files** in the export dialog to choose cover art and save slots. The player can import or export a JSON save through **Continue → Save files**. Save again after loading on another device. Keep the game ID and bundled plugin IDs stable across compatible updates. Save the internal review ZIP privately and open `Review.html` to compare web packages.

Open `index.html` to play. Click the “i” next to the title to see credits and license notices. Share the page or the web upload ZIP with players. The editable project includes source and assets. Keep private records elsewhere.

`CREDITS.txt` is the primary public credit list. Update translations such as `CREDITS.en.txt` and rebuild when editing by hand. Keep the engine and template license in `LICENSE-ProjectUltra.txt` and the notices in `vendor/NOTICES.txt`. The authors of your additional work decide its licensing. Check each component and region separately. A new version can keep the same save ID.

In A Stitch Short, speak to the shadow under the umbrella. Take the red thread, ask Tuft about Inch and craft the clasp for Roan. Or use the plate by the gap upstairs. Hold the thread and play scissors, then tie a slipknot and snip the tail. Spare each tailor. At dawn, see who wants the umbrella.

In One Stop Further, go left to the train door, press Z and wait for Wick. Board when he arrives. Pull the brake in the middle of the rear car. Have Pip act on Mr. Sharp and Rivet on Snips for two turns, then spare both. Press Z at the door and check the signal under the clock. Edit routes in `src/movement.ts`, layers in `src/backdrop.ts` and battle events in `src/battle-signals.ts`.

In Whalelight Fair, walk right and press Z at the ticket booth. Visit the stall next. See `src/mix.ts` for conditional music, `src/blocking.ts` for positions during a wave and `src/circuit.ts` for links to the map.

In A Day Off, press Z at the lift, step onto the sun, then use V on the second roof. See `src/lens/track.ts` for camera tracking, `src/logic/runtime.ts` for room triggers and `src/logic/order.ts` for action hooks.

In One More Frame, press Z to meet the heron, then walk right to the exit light. Open `src/lineups.ts` for encounters, `src/settlement.ts` for individual outcomes and `src/reel.ts` for storyboards.

In The Weather Below, pick up the phone, then head right across the gallery. See `src/atlas.ts` for rooms, `src/passage.ts` for exits, `src/conversation.ts` for choices, `src/climate.ts` for weather and music, and `src/attachments.ts` for the umbrella.

In a group, choose the same opponent for both turns. Repeat for each performer in Applause for Two. Start with `src/ensemble.ts` for the cast, timing and overlapping waves. Change TP and action order in `src/tuning.ts`, positions in `src/formation.ts` and status hints in `src/notices.ts`.

For art and animation, start with `src/costumes.ts` and `src/performances.ts`. Open the character panel in Pocket Stage to change the sprite sheets, cues and event bindings.

Paint the ground under Map → Ground in Pocket Stage, or edit the exported TMJ file in Tiled. See `src/ground-story.ts` for the plate events and conditional tile changes.

Use `src/draft.json` to edit the data. Check `src/use-piece.ts` for object actions, `src/reactions.ts` for enemy decisions and `src/circuit.ts` for signals between the map and a battle. Test saves and input recordings stay in the editor.

Extract the ZIP and open `index.html`. Move with the arrows. Z confirms, X skips or cancels and C opens the bag. For a peaceful ending, use the first ACT and defend on turn one. Use the second ACT and spare on turn two. Your own rules may change this route. Import `src/draft.json` in the same version of the editor. A single-language export resets unselected translations to the sample. Keep a separate draft to save all your writing.

For TypeScript, install Node.js 24 and run `npm ci` followed by `npm run dev`. Visit [the local game](http://127.0.0.1:5174/). Edit the scene in `src/map.ts`, patrols in `src/placement.ts` and battles in `src/game.ts` and `src/wave.ts`, then run `npm run build`. Only the JSON is editable in the browser. Keep your manual code changes separate.

To check size and optionally compress the single HTML file, run `npm run build -- --outdir=dist/web --inline=auto --report`. Use the default plain build for older browsers. Select `--minify=safe` if an extension relies on function names.

## 日本語

書き出す前に「タイトルとセーブ」で背景やファイル数を選べます。「つづきから → セーブファイル」で進行データを読み込んだ後は、移動先でもう一度セーブしてください。同じ作品の更新では作品 ID と同梱プラグインの ID を保ちます。内部確認用 ZIP は公開せず、`Review.html` で配信用 ZIP を照合します。

`index.html` を開くと遊べます。題名の左にある「i」でクレジットと利用条件を確認できます。プレイヤーには HTML または Web 公開用 ZIP を渡します。編集用プロジェクトにはコードと素材も含まれます。契約書などは別に保管してください。

手作業で変更した場合は `CREDITS.txt` と `CREDITS.ja.txt` などの翻訳を更新し、ビルドし直してください。`LICENSE-ProjectUltra.txt` はエンジンと雛形に適用されます。`vendor/NOTICES.txt` の表示を残し、追加した物語・素材・プラグインの権利は個別に確認しましょう。更新時にはセーブ ID を維持できます。

『影をひと縫い』では、まず傘の下のイッスンに話しかけます。左下で赤い糸を拾い、モコさんにイッスンの話を聞いて留め具を加工し、ロアンに装備します。上の階で足場の手前の踏み板を使っても渡れます。まず糸を持ち、チョキを出します。次にほどける結びと糸切りを選び、二人とも逃がしたら屋上へ。

『もうひと駅』では左の扉で Z を押し、灯のおじさんを待ちます。乗車後は車両中央のブレーキを調べましょう。リンは時報さんに、リベットは切符ツバメに二回ずつ行動してから、二人を逃がします。降りたら時計の下の信号機へ。移動経路は `src/movement.ts`、背景は `src/backdrop.ts`、戦闘イベントは `src/battle-signals.ts` にあります。

『鯨灯夜市』では右に進み、切符売り場で Z を押してから屋台に向かいます。条件付きの編曲は `src/mix.ts`、弾幕中の立ち位置は `src/blocking.ts`、マップとの連携は `src/circuit.ts` にあります。

『影の休日』ではエレベーターの前で Z、太陽の上に立ち、隣の屋上で V を押します。カメラの追跡は `src/lens/track.ts`、部屋の条件判定は `src/logic/runtime.ts`、個々の処理の変更は `src/logic/order.ts` を参照してください。

『エンドロールのあとで』は Z でもぎりサギと話し、右の出口へ。戦闘ごとの編成は `src/lineups.ts`、個別の結果は `src/settlement.ts`、絵コンテは `src/reel.ts` です。

『海底気象台』ではまず電話に出て、右の観測回廊へ進んでください。部屋の一覧は `src/atlas.ts`、出口は `src/passage.ts`、選択肢は `src/conversation.ts`、天気と音楽は `src/climate.ts`、傘の追従は `src/attachments.ts` にあります。

『ふたりぶんの拍手』では二ターンとも同じ相手を選び、もう一人にも同じ手順を繰り返します。編成と弾幕は `src/ensemble.ts`、TP と行動順は `src/tuning.ts`、立ち位置は `src/formation.ts`、相手を選ぶときの表示は `src/notices.ts` で変更できます。

原画やアニメの設定は `src/costumes.ts` と `src/performances.ts` を参照してください。エディターのキャラクター画面で画像やフレームの合図、イベントとの対応を編集できます。

「マップ → 地形」で床を描いたり、Tiled 用の TMJ を書き出したりできます。床スイッチと地形の変化は `src/ground-story.ts` を参照してください。

`src/draft.json` で作品のデータを変更できます。マップの仕掛けは `src/use-piece.ts`、技の条件は `src/reactions.ts`、戦闘とマップをつなぐ信号は `src/circuit.ts` を参照してください。テスト用セーブと操作記録はゲームに含まれません。

ZIP を展開して `index.html` を開きます。矢印で移動、Z で決定、X で早送りやキャンセル、C で持ち物を確認します。最初のターンで行動の一つ目と防御、次のターンで行動の二つ目と「にがす」を選ぶと一人を逃がせます。自作の設定によって条件は変わります。同じバージョンのエディターで `src/draft.json` を開けます。単一言語での書き出しでは、他の言語は見本に戻ります。全訳を残すには下書きも保存してください。

TypeScript を使う場合は Node.js 24 を用意し、`npm ci` と `npm run dev` を順に実行します。[ローカル版](http://127.0.0.1:5174/)で動作確認をして、マップの描画は `src/map.ts`、巡回は `src/placement.ts`、バトルは `src/game.ts` と `src/wave.ts` で編集し、`npm run build` で配布用のファイルを作ります。手書きのコードは下書きに含まれません。

単一ページのサイズを調べて必要に応じて圧縮するには `npm run build -- --outdir=dist/web --inline=auto --report` を実行します。古いブラウザーには標準版を使います。関数名に依存する拡張を使う場合は `--minify=safe` を指定してください。

[ProjectUltra](https://github.com/ofxfxc/ProjectUltra) · [API](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/API.md)
