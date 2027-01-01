# ProjectUltra

[简体中文](#简体中文) · [English](#english) · [日本語](#日本語) · [GitHub](https://github.com/ofxfxc/ProjectUltra) · [MIT](../LICENSE)

## 简体中文

![ProjectUltra 项目介绍图。灯影湾的月亮下，一寸撑着红伞](images/ProjectUltra-zh-CN.png)

ProjectUltra 是开源 TypeScript 像素 RPG 引擎与可视化编辑器。制作分支剧情、小队回合战和实时弹幕，支持插件与多语言，可导出离线单页游戏。

在示例《少了一寸的影子》里，先听店主讲完故事，再用红线做一枚活扣。给栎戴上活扣，再上楼，断桥就会接好。这时摘下活扣，桥还在，但下一场战斗中的「亮出活扣」会消失。打开「一幕剧场」，你可以分别改掉制作活扣的条件、桥的外观和行动出现的时机。想试自己的规则时，还可以用 TypeScript 编写插件。

[下载互动介绍](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Intro.html) · [试玩与创作](../README.md) · [手机操作](OPENING.md#在手机上测试自己的游戏) · [下载中文配图](images/ProjectUltra-zh-CN.png)

下载后用浏览器打开。使用离线创作套件时，也可以从首页点「互动介绍」，沿用套件当前的语言。点「裁缝铺」「断桥」「战斗」，看一枚活扣如何改变三个场景。可以直接试玩或打开编辑器。右上角下载的是原版网页，自己改过的工程要在编辑器里保存。

## English

![ProjectUltra. A small shadow holds a red parasol on a moonlit pier.](images/ProjectUltra-en.png)

ProjectUltra is an open-source TypeScript engine and visual editor for pixel RPGs. Build branching stories, turn-based party battles and real-time bullet patterns, then export a single HTML file for offline play.

In *A Stitch Short*, listen to the tailor and make a clasp from red thread. Equip Roan with it, then go upstairs. The broken bridge mends. Take the clasp off and the bridge stays put, but “Show clasp” disappears from your next battle. Open Pocket Stage to change the shop rules, the bridge or the conditions for that command. You can also write your own rules as TypeScript plugins.

[Play or create a game](QUICKSTART.en.md) · [Download the English artwork](images/ProjectUltra-en.png)

In the offline creator kit, choose **Interactive tour** to start in the language you selected. [Download the interactive introduction](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Intro.html) to explore the shop, bridge and battle offline. Play the short or open the editor in the same file. The top bar downloads the original pages. Save your own changes inside the editor.

## 日本語

![ProjectUltra の紹介画像。月明かりの桟橋で、イッスンが赤い傘を差している。](images/ProjectUltra-ja.png)

ProjectUltra は、ドット絵の RPG を作れるオープンソースの TypeScript 製ゲームエンジンです。付属のビジュアルエディターで会話の分岐やパーティーバトル、弾幕を作り、オフラインで遊べる HTML ファイルをひとつ書き出せます。

短編『影をひと縫い』では、仕立屋の話を聞いて、赤い糸で留め具を作ります。装備して上の階に行くと、壊れた橋が直ります。ここで留め具を外しても橋はそのままですが、次の戦闘では「留め具を見せる」を選べなくなります。「ひと幕シアター」でお店のルールや橋の見た目、コマンドが現れる条件を変えてみましょう。TypeScript で独自のプラグインを書くこともできます。

制作キットのトップページで「体験ガイド」を選ぶと、選択した言語で開きます。[体験版付きの紹介ページをダウンロード](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Intro.html) · [遊び方と作り方](QUICKSTART.ja.md) · [日本語の紹介画像をダウンロード](images/ProjectUltra-ja.png)

ダウンロード後、ブラウザーで開くと、仕立屋・橋・バトルの仕組みをオフラインで確かめられます。上部のボタンから保存できるのは元のページです。編集中の作品はエディター内で保存してください。

## 从源码构建

安装 Node.js 24 后，在仓库根目录执行 `npm ci` 和 `npm run intro`。生成文件位于 `dist/ProjectUltra-v版本号-Intro.html`。页面与游戏、编辑器分别打包，运行游戏时无需加载导览代码。正式发行时，导览读取与 Release 中单独下载的两份 HTML 完全相同的内容。

- 在 `tools/intro/text.ts` 修改三语说明，在 `tools/intro/index.html` 和对应的 CSS 中调整版面。
- 题图取自 `src/maker/art/stitch/cover.ts` 的第一帧。三组实机截图对应[第一条试玩路线](tours/01-canopy.json)中第 5、13、23 张截图。更新样作后，先按[录制与复测说明](TOUR.md)复测三种语言，再将选定截图放进 `docs/images/intro/`。各语言的对白时长可以不同，按截图顺序选取。
- `npm run test:maker` 在浏览器中验证离线切换、实机配图、触屏操作、返回导览和两份下载的内容。
