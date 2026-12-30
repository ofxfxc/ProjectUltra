# ProjectUltra 创作素材

完整解压，保留目录结构，打开 `index.html`。可以切换界面语言，预览每个动作、逐帧拖动、试听或下载。图集下显示脚本使用的文件名和动作名。音乐会循环，音效和对白单个播放。`manifest.json` 记录发行版本、资源文件、锚点、声音参数与练习编号。

地图物件使用 `field-prop-*`。搜索 `宝箱 open` 查看开盖。宝箱和拉杆各有两段循环和两段一次性动作。用 `idle` 表示初始状态，用 `active` 表示触发后。

输入 `Tock 冰封` 查找零点的战后形态，输入 `#8` 查找退件戳的六个音节。名称、文件与动作可以混用。按 Esc 清空，回车预览第一项。

Search across languages by name, action, file or voice ID (e.g. `#8`). Press Enter to preview, Esc to clear.

名前・動作・ファイル名・声の番号（例 `#8`）を組み合わせて検索できます。Enter で試聴やプレビュー、Esc で検索を解除します。

| 目录       | 使用方法                                                                                                                                     |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `sprites/` | 同名 PNG 和 JSON 配套。通过 `importAseprite` 读取动作，使用 `meta.anchor` 作为 `drawSprite` 的锚点。行走图每行依次是静止、四帧走路、四帧跑步 |
| `effects/` | 音效文件名对应 `sfx` 事件。44.1 kHz 立体声                                                                                                   |
| `voices/`  | 文件名为「声线编号-音节编号」。每位角色六个不同音节，24 kHz 单声道。`interval` 是最小起音间隔，单位为秒                                      |
| `tracks/`  | 四首原创循环曲，44.1 kHz 立体声。从文件开头到结尾循环，保留跨小节延音                                                                        |
| `waves/`   | 工作台按 F3，在「录制与回放」点「导入回放」。引擎使用相同版本的示例脚本来还原操作，文件名中的序号从 1 开始，JSON 的 `wave` 从 0 开始         |
| `locales/` | 对应版本的译文模板。保留键名、变量、演出标签和 `project`，修改 `locale` 和译文后用「翻译试读」检查                                           |

预览页内嵌了原始图集坐标、翻译和录像的发布副本，编辑这些文件后请直接在工程或工作台验证。引擎使用程序化绘制和合成，采样图集是可单独复用的动作片段。运行游戏无需加载此包。

## 在独立模板中接入

1. 把解压后的素材目录复制到独立模板的 `src/assets/`，确保能找到 `src/assets/moth.ts`。
2. 在 `src/main.ts` 顶部加上 `import { moth } from './assets/moth.ts'`，把 `createTheme({ drawMap })` 改为 `createTheme({ drawMap, drawEnemy: moth })`。
3. 在模板目录运行 `npm install` 和 `npm run build`，打开新生成的 `index.html`。向导使用六个音节，棱镜蝶使用带受击和饶恕动作的 PNG，擦弹时会播放 `effects/graze.wav`。打包器只嵌入引用的文件。

## English

Extract the entire archive, then open `index.html`. Pick a language, select a sprite and animation, drag the timeline or audition a sound. Keep each PNG and its JSON side by side. Use `meta.anchor` when drawing the sprite. Import the wave and translation JSON files in the corresponding version of the workshop with F3. The gallery shows the original exports. Test edits in your own game or the workshop.

To try the assets in the starter, copy this directory to `src/assets/`, import `{ moth }` from `'./assets/moth.ts'` in `src/main.ts`, then change `createTheme({ drawMap })` to `createTheme({ drawMap, drawEnemy: moth })`. Rebuild to embed the Prismoth sprite, six Guide syllables and the graze sound.

## 日本語

すべて展開してから `index.html` を開いてください。日本語を選び、アニメーションや音を確認できます。PNG と同名の JSON を一緒に使い、`meta.anchor` を描画の基準点に設定してください。リプレイと翻訳の JSON は同じバージョンのワークショップで F3 を押して読み込めます。変更したファイルは自分の作品やワークショップで確認してください。

テンプレートの `src/assets/` にこのフォルダの中身をコピーし、`src/main.ts` で `import { moth } from './assets/moth.ts'` と記述します。`createTheme({ drawMap })` を `createTheme({ drawMap, drawEnemy: moth })` に変更してビルドすると、敵の動き、案内人のセリフ音、かすり音を確認できます。

## License

The original sprites, audio, scripts and data in this pack use the MIT license. Include the copyright and permission notice in `LICENSE` when sharing them. The gallery embeds Fusion Pixel Font and its license notices in `index.html`. Keep those notices when redistributing the gallery.
