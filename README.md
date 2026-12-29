# ProjectUltra

[English](docs/QUICKSTART.en.md) · [日本語](docs/QUICKSTART.ja.md) · [下载发行版](https://github.com/ofxfxc/ProjectUltra/releases) · [参与开发](CONTRIBUTING.md) · [操作与路线](docs/PLAY.md) · [一幕剧场](docs/MAKER.md) · [创作手册](docs/AUTHORING.md) · [API](docs/API.md)

用 TypeScript 制作《三角符文》风格的同人 RPG。一个项目可以同时包含可探索的地图、角色对白、分支过场、小队回合战和实时弹幕。编译后只要分发一份 HTML，玩家就能离线游玩。

**第一次做游戏，可以直接下载[一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.5.0/ProjectUltra-v0.5.0-maker.html)。** 在浏览器里改对白、摆人物、画弹幕，边做边玩。点「导出 → 单页游戏」就能发给朋友。想继续写代码时，再导出配套的 TypeScript 工程。

跟着[80 秒视频](docs/lesson/README.md)做第一场战斗，或在一幕剧场导入[《小灯蛾的假条》](docs/lesson/NightShift.json)。试试在第 232 帧接手，看看两颗同时擦过的子弹什么时候会伤到你。

仓库带有两章原创示例《借来的明天》。从星灯码头一路走到末班车厢，怪物会记得你是放过了它们，还是用冰封住了车票。工作台可以单独测试某场战斗、某一波弹幕，或直接进入指定房间排查事件。

| 星灯码头 · 分支对白 | 节拍长 · 小队合奏 |
| --- | --- |
| ![三名队员在灯塔前与向导交谈](docs/images/dialogue.png) | ![队员在战斗中选择合奏，查看帮手和指令](docs/images/action.png) |
| **雨线月台 · 巡逻与追逐** | **夜钓灯 · 暗战与净化** |
| ![巡逻的票钳仔、车站和音符开关](docs/images/station.png) | ![在黑暗中用光圈照亮灯籽并收集 TP](docs/images/angler.png) |

## 从哪里开始

| 目标 | 入口 |
| --- | --- |
| 不写代码先做一场战斗 | 打开 `ProjectUltra-v0.5.0-maker.html`。有简体中文、英语和日语。[跟做一遍](docs/MAKER.md) |
| 直接玩 | 下载仓库后打开 [adventure.html](adventure.html)，或在发行版里取 `ProjectUltra-v0.5.0.html`。按 Z 开始 |
| 试战斗与弹幕 | 打开 [index.html](index.html)。下方选择遭遇，上方切到「弹幕练习」。按 F3 可查看判定、放慢速度、逐帧回放、接手示范或试读新译文 |
| 从 TypeScript 模板起步 | 下载发行版的 `ProjectUltra-v0.5.0-starter.zip`，解压后先玩 `index.html`，再改 [src/project.ts](starter/src/project.ts) 和 [src/messages.ts](starter/src/messages.ts) |
| 取动画、音效或翻译模板 | 下载 `ProjectUltra-v0.5.0-resources.zip`，完整解压后打开其中的 `index.html`。[素材接入说明](docs/RESOURCES.md) |
| 接入其他项目 | 安装发行版的 `project-ultra-0.5.0.tgz`。核心包可在 Node.js 中运行，图像、音频和页面入口按需使用 |
| 调试源码 | 在发行版下载 `ProjectUltra-v0.5.0-debug.html`，或本地构建 `debug.html`。带源码映射和自动展开的检查器 |

GitHub 文件页展示的是源码。请先下载原文件再用现代浏览器打开。若本地文件的存储受到限制，可启动下面的开发服务器。单页无需 CDN、外部音频或后端服务。第一次键盘或指针操作会启用声音。

### 让码头的敌人追上来

打开一幕剧场，在「地图」里选「巡逻，发现后追击」。把 ④ 折返点拖到 ① 出发点附近，点「观察路线」。青线显示队友刚走过的路径，黄色扇形是敌人的视野。它看见你时，视野会变红，头顶出现感叹号。按住 X 跑开，或者等它碰到你进入战斗。

![编辑器内的站位、巡逻折返线、视野和跟随延迟](docs/images/maker-map.png)

在「弹幕」里复制第一波，选「举盾」并点「套用预设」。点「无伤示范」，暂停后拖到第一发来弹前，再点「从这里接手」。改过弹速或图样后，点「试弹幕」录下自己的操作。刚才做的地图和战斗可以一起导出。[创作页说明与常见问题](docs/MAKER.md)

### 跟着示范练一次擦弹

工作台按 F3，选「票钳仔甲 / 票钳仔乙」的第 5 波，点「无伤示范」。把滑块拖到第 171 帧，画面右上角会亮起右和上。此时刚从落印旁边穿过，累计擦弹 4 次，获得 8 TP。点「从这里接手」再按 P，就能沿用前面的操作自己躲后半段。详细帧号见[游玩指南](docs/PLAY.md)。

![双敌合击第 171 帧，左侧高亮操作与判定圈，右侧显示命中、时间和回放工具](docs/images/practice.png)

## 用一条命令生成独立项目

准备 Node.js 22.18 或更新版本，推荐 Node.js 24。下载本仓库并在根目录运行以下命令。

```sh
npm ci
npm run create -- "../My World"
cd "../My World"
npm install
npm run dev
```

进入 [http://127.0.0.1:5174](http://127.0.0.1:5174/)。新工程《最后一盏航灯》包含一个房间、一段分支对白、两名队员和一场可和平解决的战斗。引擎与字体已封装在 `vendor/` 中。创建命令会拒绝覆盖已有目录。

1. 在 `src/messages.ts` 里改渡口向导的第一句话。中、英、日用相同的键。
2. 在 `src/project.ts` 找到 `headwind`，改变风的速度或缺口。刷新页面试玩。
3. 运行 `npm run build`。通过类型检查和内容校验后，在新工程目录生成可单独分发的 `index.html`。

[模板使用说明](starter/README.md) · [新增语言](docs/I18N.md) · [制作自己的角色动画](docs/SPRITES.md) · [接入 Tiled 地图](docs/TILED.md)

## 在仓库里开发完整章节

```sh
npm ci
npm run dev
```

打开[工作台](http://127.0.0.1:5173/)、[剧情版](http://127.0.0.1:5173/adventure.html) 或[调试版](http://127.0.0.1:5173/debug.html)，编辑源码后刷新。另有[一幕剧场](http://127.0.0.1:5173/maker.html)，它会在启动时打包源码、模板与引擎，修改后在另一个终端运行 `npm run maker` 再刷新。端口可以通过 `PORT` 指定。地址加 `?lang=en` 或 `?lang=ja` 可以指定初始语言。

- **移动与指令** 用方向键或 WASD。按 Z 确认，X 取消或快速显示文字，C 打开背包。按住 X 可以在地图跑步、在弹幕中精细移动。支持触屏与标准映射手柄。
- **剧情进度** 用 1 保存，2 读取。设置里有三个存档槽，可导入或导出 JSON。战斗存档会从该战的战前检查点重新开始。切换浏览器、域名或本地路径前请先导出。
- **第一场和平解法** 码头找向导切磋。第一、第二名队员各选「行动 → 棱镜蝶 → 模仿振翅」，第三人选「饶恕」。想直接体验弹幕，可以让所有人防御。
- **弹幕练习** 轻按 X 切换波次，或用 `[` 和 `]` 前后切换。试「节拍长 → 间奏」观察同一波中途改变灵魂能力，试「跳音」练习连续踏跳。

[完整按键、隐藏战和结局路线](docs/PLAY.md) · [调试、测试与发布](docs/DEVELOPMENT.md)

## 架构

| 包入口 | 职责 | 相关文档 |
| --- | --- | --- |
| [`project-ultra`](src/engine/index.ts) | `Game` 编排剧情，`World` 管地图、跟随与追逐，`Combat` 结算行动，`Encounter` 编排敌方阶段，`Arena` 独立运行弹幕。导入时无需 DOM | [剧情与存档](docs/CAMPAIGN.md) · [战斗与弹幕](docs/BATTLE.md) |
| [`project-ultra/player`](src/player/index.ts) | 浏览器输入、Canvas 绘制、触屏、音频、动作与逐字对白。自定义主题负责角色和地图的具体画面 | [对白与演出](docs/SCENES.md) · [音频](docs/SOUND.md) |
| [`project-ultra/author`](src/author/index.ts) | 检查引用、词典、遭遇、房间与波次。导入 Aseprite 图集、交换译文、核验回放 | [创作手册](docs/AUTHORING.md) · [动画](docs/SPRITES.md) |
| [`project-ultra/kit`](src/kit/index.ts) | 可替换的像素角色、头像、码头场景、脚底遮挡排序和主题 | [换掉默认绘图](starter/src/map.ts) |

[示例内容](src/example/project.ts)、[一幕剧场](src/maker/main.ts) 和 [F3 工作台](src/workshop/inspector.ts) 位于库外。默认播放器使用 768 × 432 逻辑画布，最多三名队员与三名敌人。逻辑按 60 Hz 推进，弹幕按 120 Hz 计算。大地图用相机和可见格裁剪。复杂波次可组合警告、旋转矩形、激光、折返、定向盾、轨道、平台和动态战斗框。

## 验证与交付

| 命令 | 结果 |
| --- | --- |
| `npm run build` | 类型检查、三语与剧情校验、生成 `dist/` 声明和四个单页 |
| `npm run maker` | 生成独立创作页 `maker.html`，包含可随作品导出的同版本引擎 |
| `npm run resources -- "../My Assets"` | 在新目录导出图集、声音、录像、词典与三语预览页 |
| `npm run validate` | 检查 5 张地图、7 组遭遇、30 个独立波次和 4 个实战情境，重演全部 34 份无伤示范 |
| `npm run demo -- wave.json` | 在本地重新播放导出的输入，核验通过后[登记无伤示范](docs/DEVELOPMENT.md) |
| `npm run locale -- export en fr.json` | 导出完整的 542 个词条，支持[单文件试读、检查与导入](docs/I18N.md) |
| `npm test` | 规则、剧情分支、输入、动画、栅格、音频、回放和存档测试 |
| `npm run smoke` | 对剧情、工作台和调试版执行真实浏览器测试，页面载入后断网 |
| `npm run test:maker` | 断网编辑、预览追击、回放、导出，验收单页和用 ZIP 重新构建的游戏 |
| `npm run test:starter` | 在临时目录安装实际引擎包，编译独立项目并断网通关 |
| `npm run docs` | 从公开声明与 Doxygen 风格的注释生成 [API 手册](docs/API.md) |
| `npm run check:guides` | 编译创作指南中的 TypeScript 示例并检查仓库内链接，需要先构建库 |
| `npm run verify` | 执行格式、构建、文档、测试、浏览器、独立模板和素材接入验收 |
| `npm run bench:game` / `npm run bench:browser` / `npm run bench` | 分别测整页、弹幕加画布和独立模拟。见[实测条件](docs/PERFORMANCE.md) |
| `npm run release:pack` | 在干净的 Git 提交上执行检查并打包，输出到 `artifacts/v版本号/` |

浏览器测试需要 Chromium 或 Chrome，可用环境变量 `CHROME_PATH` 指定可执行文件。提交改动前请运行 `npm run format`、`npm run build` 和 `npm run docs`。请修改 `src/`、`starter/` 和 `tools/` 中的源文件，根目录纳入 Git 的两个 HTML 会自动重建。

## 许可

ProjectUltra 是独立的非官方同人创作工具。引擎、示例剧本、原创绘图与合成音频代码使用 [MIT 许可](LICENSE)。Fusion Pixel Font 及其字形来源的许可见 [src/fonts](src/fonts/)，构建时会随单页嵌入。一幕剧场使用 [fflate](https://github.com/101arrowz/fflate) 在本地打包 ZIP，MIT 许可随创作页附带。项目不包含官方游戏代码、角色贴图、原声或剧情。发布自己的作品前，请核对新增素材的使用与署名要求。
