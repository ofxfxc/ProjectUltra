# 参与 ProjectUltra

[English](#english) · [日本語](#日本語) · [开发与发布](docs/DEVELOPMENT.md) · [讨论问题](https://github.com/ofxfxc/ProjectUltra/issues)

## 怎样复现问题

- 判定问题可在工作台按 F3，选中遭遇与波次。点「从头录制」，重现问题后立刻暂停并导出 JSON。提交问题时写清版本、浏览器、输入方式和出错帧号。录制仅包含练习动作。涉及剧情时可以只提供地图、选择和可复现的前置条件。
- 译文问题可直接提交当前句子、语种和建议。用「翻译试读」在原位置检查改稿。字体缺字、换行或触控偏移请附截图和屏幕尺寸。
- 报告里只放适合公开的信息。请勿附带账号凭据、私人存档或无法公开的素材。

## 改动与检查

准备 Node.js 22.18 或更新版本和 Chromium 或 Chrome。首次运行 `npm ci`，接着用 `npm run dev` 启动工作台。一个提交处理一个任务，在说明里写出复现和验收方法。

| 想改什么 | 建议先看 | 本地复验 |
| --- | --- | --- |
| 一幕剧场、草稿或导出工程 | [创作页手册](docs/MAKER.md) | `npm run maker` 和 `npm run test:maker`。保留旧稿导入测试，确认单语导出不含作者未发布的译文 |
| 战斗、弹幕、擦弹或回放 | [战斗手册](docs/BATTLE.md) | `npm run validate` 和 `npm test`。改动示例的可玩路径时复查[连战输入](tests/live-waves.test.mjs) |
| 剧本、追逐、地图或新动画 | [世界](docs/WORLD.md)、[过场](docs/SCENES.md)、[动画](docs/SPRITES.md) | 试走触发区、跳过、读档与失败重试。检查旧进度需要的迁移 |
| 插件和事件 | [生命周期、计时和存档](docs/EVENTS.md) · [插件协议](docs/PLUGINS.md) | `npm run test:addons`，覆盖中途安装、资源清理、异常、读档和重试 |
| 气泡与排版 | [气泡工作台](docs/BUBBLES.md) | 核对三语、最大队伍、长词、分页、手动换行和触控命中 |
| 夜间回线 | [玩法与源文件对应表](docs/NIGHTLINE.md) | `npm run test:nightline` 和 `npm run test:compact` |
| 新增语言或修订三语词典 | [翻译说明](docs/I18N.md) | `npm run validate`，在窄屏上检查最长选项与战报 |
| 公共 API | [引擎入口](src/engine/index.ts) | 补上 Doxygen 风格的 `@brief` 与相关参数说明。保持核心可在无浏览器环境运行 |

修改可选的桌面工具时，另运行 `npm ci --prefix desktop --ignore-scripts` 和 `npm run desktop:check`。用可信网页在目标系统验收启动、备份和升级。不要提交安装包、个人存档和签名材料。

准备 PR 时运行 `npm run format` 与 `npm run verify`，检查 `git diff --check`。提交由源代码重新生成的 `index.html`、`adventure.html` 和 `docs/API.md` 的相关改动。新素材请说明来源、许可和必要的署名。把自己的长篇作品放在独立工程里，给引擎的回归测试尽量只保留复现所需的小场景。

## English

Report bugs in the language you prefer. Include the build, device, inputs and the earliest failing frame. In the workshop, F3 can record an input clip and preview a translation. Keep private save data out of reports. Follow the [English guide](docs/QUICKSTART.en.md) to set up a copy. Use focused commits, document public APIs, and include licenses for contributed assets. Run `npm run format` and `npm run verify` before submitting changes. Commit any regenerated game pages and API documentation that changed with the source.

## 日本語

不具合の報告にはバージョン、端末、操作手順、問題が起きたフレームを添えてください。ワークショップの F3 で入力の記録や翻訳の確認ができます。公開したくないセーブデータは投稿しないでください。[日本語ガイド](docs/QUICKSTART.ja.md)で開発環境を準備できます。変更は目的ごとにコミットし、公開 API の説明や素材のライセンスも記載してください。`npm run format` と `npm run verify` を実行し、更新されたゲームの HTML と API 文書も一緒にコミットしてください。
