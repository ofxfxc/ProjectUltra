# 最后一盏航灯

这份小游戏可以单独开发和发行。引擎在 `vendor/` 里，角色、对白、敌人和弹幕都在 `src/` 里。

## 开始游玩

如果包内已有 `index.html`，直接用现代浏览器打开。键盘用方向键移动，Z 确认，X 返回或跑步，C 打开背包。触屏可滑动方向键，同时按住 X 跑步。转屏后如果方向盘换了位置，重新按下即可。第一次输入会开启声音。

手机默认用左侧十字键移动。想用摇杆，在右侧 C、X、Z 上方切换。启用标题菜单后，改在「设置 → 触屏方向」里选择。两种布局都能用一只手斜走、另一只手同时按 X。

靠近渡口向导，按 Z，选「去追它」。和平解法是让岚先用「行动 → 跟着跳」，焰选择防御。在缺口中躲过风，下一回合让岚「吹口哨」，再由焰饶恕。也可以选择攻击，看渡口会有什么变化。

在游戏页眉中选择存档文件按钮，可以备份当前进度或读取同一项目的 JSON 进度文件。读入文件不覆盖浏览器档位。换设备后再保存一次。添加随包插件会单独区分存档。

想显示标题菜单，在 `src/project.ts` 最后一行把赋值的 `undefined` 改为 `{ slots: 3, style: { side: 'left' } }`，重新构建。开场、语言选择和三路音量在 `src/front.ts` 中接入，文件转移由 `src/transfer.ts` 处理。保留 `Project.id` 以继续同一作品，另起新作时改用新 ID。

嵌入页限制下载时选「存档文件 → 文本」，点「当前进度」，手动复制全部内容并私下保存。粘贴时先检查摘要再确认。切换到文件或关闭窗口会清空文本。

## 改成自己的游戏

安装 Node.js 22.18 以上版本，推荐 24。在本目录打开终端，运行以下命令。

```sh
npm ci
npm run dev
```

打开 [本地开发页面](http://127.0.0.1:5174/)，修改源码后刷新页面。首次安装需要下载 TypeScript 和 esbuild。

| 文件              | 可以先试的改动                                                   |
| ----------------- | ---------------------------------------------------------------- |
| `src/touch.ts`    | 挂接十字键、摇杆和玩家偏好。按键布局在 `src/page.html`           |
| `src/messages.ts` | 改写向导第一句话，同步修改三种语言中的文字                       |
| `src/project.ts`  | 修改 `headwind` 的速度、缺口或伤害。用不同项目 ID 分隔浏览器存档 |
| `src/map.ts`      | 调整灯光、角色排序和提示框                                       |
| `src/main.ts`     | 在 `createTheme` 里添加自己的角色、地图或战斗绘制                |
| `src/page.html`   | 改页面外观和触屏按键                                             |
| `build.mjs`       | 配置内联资源和开发端口                                           |

`npm run check` 检查 TypeScript。`npm run validate` 检查引用、语言和波次。运行 `npm run build` 会执行这两项检查并覆盖本目录的 `index.html`。发布时只需分发这份 HTML。浏览器可能限制本地文件存储，跨设备游玩请在固定域名托管。

## 随游戏打包插件

把检查过、允许再分发的独立脚本放进根目录的 `plugins/`。新建 `plugins.json`，内容例如 `["intercom.mjs","afterglow.mjs"]`。运行 `npm run validate` 检查清单和语法，再执行 `npm run build`。只需把新生成的 `index.html` 发给玩家。清单外的脚本不会被读取。保留上游许可和署名。

模块在浏览器里按清单顺序求值，游戏会按依赖顺序安装插件。模块必须提供默认导出，使用单文件 ESM。构建器不运行这些插件。分发前断网打开成品，确认所有模块都能启动。插件拥有页面脚本权限。存档按项目和插件 ID 组合隔离。同一组 ID 更新时请自行保持数据兼容。

## 发布体积

`npm run build -- --outdir=dist/web --inline=auto --report` 输出独立网页和模块体积报告。只需分发 `dist/web/index.html`。自动内嵌压缩仅在加上解码器后文件仍然更小时启用，需要浏览器支持 `DecompressionStream`。兼容老浏览器请保留默认的 `--inline=plain`。调试可用 `--minify=off --shaking=off`。依赖类名和函数名的插件可选 `--minify=safe`。所有开关见 [构建指南](https://github.com/ofxfxc/ProjectUltra/blob/main/docs/BUILD.md)。

## English

If the host blocks downloads, choose **Save files → Text → Current progress**. Copy the full text and keep it private. Paste it into the same game and check the summary before loading. The dialog clears the text when closed.

To ship trusted standalone plugins, put them in `plugins/` and list the filenames in `plugins.json`, for example `["intercom.mjs"]`. Build and verify the offline page. Scripts run with page permissions. Save slots are separate for each set of plugin IDs. Check redistribution rights and retain notices.

Open `index.html` to play a built game. To edit it, install Node.js 24, then run `npm ci` and `npm run dev`. Open [the local server](http://127.0.0.1:5174/?lang=en). Edit `src/project.ts` for combat and rooms, `src/messages.ts` for text, and `src/map.ts` for map rendering. Run `npm run build` to bundle the offline page.

To check size and optionally compress the single HTML file, run `npm run build -- --outdir=dist/web --inline=auto --report`. Use the default plain build for older browsers. Select `--minify=safe` if an extension relies on function names.

## 日本語

ダウンロードできない場合は「セーブファイル → テキスト → 現在の進行状況」を選び、全文をコピーして安全な場所に保管してください。同じゲームに貼り付け、内容を確認してから読み込めます。画面を閉じるとテキストは消えます。

配布許可がある信頼済みの単一ファイルプラグインを `plugins/` に置き、`plugins.json` に `["intercom.mjs"]` のように記入します。ビルド後にオフラインで起動を確認してください。プラグインはページと同じ権限で実行されます。セーブ枠はプラグイン ID の組み合わせごとに分かれます。

ビルド済みの `index.html` はブラウザーで遊べます。編集するには Node.js 24 を用意し、`npm ci`、`npm run dev` の順に実行して[開発ページ](http://127.0.0.1:5174/?lang=ja)を開きます。会話は `src/messages.ts`、戦闘とマップは `src/project.ts`、マップの描画は `src/map.ts` で編集できます。配布用の HTML は `npm run build` で作成します。

単一ページのサイズを調べて必要に応じて圧縮するには `npm run build -- --outdir=dist/web --inline=auto --report` を実行します。古いブラウザーには標準版を使います。関数名に依存する拡張を使う場合は `--minify=safe` を指定してください。

## 许可

引擎和示例采用 MIT 许可。字体采用 SIL Open Font License。构建脚本会将 `vendor/NOTICES.txt` 内的公告嵌入成品。使用其他素材时请一并保留其许可要求。

[项目与文档](https://github.com/ofxfxc/ProjectUltra)
