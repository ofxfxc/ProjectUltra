# 开发、排错与发布

## 本地开发

使用 Node.js 22.18 或更新版本，推荐 Node.js 24。仓库保留 npm 锁文件。首次进入执行 `npm ci`，运行 `npm run dev` 后按页面用途选择入口。

| 地址 | 用途 |
| --- | --- |
| [一幕剧场](http://127.0.0.1:5173/maker.html) | 离线可用的[冒险创作页](MAKER.md)，带剧本、地图、战斗和弹幕编辑 |
| [工作台](http://127.0.0.1:5173/) | 剧情、独立战斗和弹幕练习。加 `?debug=1` 自动打开 F3 |
| [剧情版](http://127.0.0.1:5173/adventure.html) | 从标题开始，去掉调试面板，适合发给试玩玩家 |
| [夜间回线](http://127.0.0.1:5173/nightline.html) | 直达中继站，使用独立的标题画面和本地进度 |
| [折潮岬](http://127.0.0.1:5173/tidefold.html) | 直达灯塔，按 V 切换视角，独立读写三个存档槽 |
| [调试版](http://127.0.0.1:5173/debug.html) | 未压缩并内联源码映射，F3 默认展开。可在开发者工具给原始 TS 下断点 |

工作台、三种剧情版和调试版在收到请求时打包。修改文件后刷新即可。一幕剧场需要把独立模板与实际的引擎 TGZ 封在一起，开发服务器启动前生成一次。更新引擎、编辑器或模板后，在另一个终端运行 `npm run maker`，完成后刷新创作页。可设置 `PORT` 更换端口。开发模式不执行完整内容校验。准备分享前先运行 `npm run build`。工作台和剧情版保存在 Git 中，`debug.html`、`nightline.html`、`tidefold.html`、`maker.html`、`dist/`、`artifacts/` 由构建生成。调试源码映射可能包含整个剧本，发出前请考虑剧透。

## 复现一次失败

1. 在 F3 中选择遭遇与波次，再点练习。勾选判定显示，观察受击核心、擦弹距离、弹体边界和预警。选令阶段可查看光标与按钮实际位置。
2. 选择 0.25、0.5、1、2 或 4 倍速。N 单步推进一帧并保持暂停。每个逻辑帧对应 1/60 秒。关闭检查器会恢复 1 倍速。
3. 展开输入录制，开始录制后从波次起点操作。播放或导出 JSON，再用相同版本导入复查。记录仅包含当前练习波次，剧情状态和音视频不在里面。脚本变动后如果摘要不同，面板会报告差异。
4. 对地图问题，选择房间跳转，在临时剧情里设置或移除标记。打开几何显示检查障碍物、跟随轨迹、巡逻视野和事件区。在测试副本中保存、读取和导入会禁用。点恢复或关闭面板返回原有进度。
5. 提交问题时附上版本号、操作系统、浏览器、房间或波次、输入方式、复现步骤、预期与实际结果。如果是弹幕判定问题，最好附上最短的录制文件。若是存档问题，请先检查文件中是否有不希望公开的内容。

### 扩展与故障

「事件索引」列出所有具名的 `GameEvents`。选择一种事件就能跟踪或生成计数插件。见[分步示例](EVENTS.md)与[事件表](SIGNALS.md)。新增事件时，请在声明前写 `@brief` 并在 [tools/signals.json](../tools/signals.json) 补充英文、日文、目标及取消标记。只有显式监听才会派发的事件需标记 `direct`。执行 `npm run docs` 后重新生成手册。

按 F3 打开事件与错误诊断。打开跟踪后再执行一次按键，选择合适的目标、事件名或插件名筛选。导出的 JSON 保存有界事件链、取消原因和重复异常。涉及单弹时才开启高频记录。分享前检查调用栈和消息。宿主最后一层保护会在帧错误后暂停，定位错误、撤掉出错扩展后可以尝试单步或按 P 继续。逻辑回调不支持 Promise。离线插件的信任边界见[插件指南](PLUGINS.md)。

录制在创建时锁定本地扩展列表。分享录像时注明引擎、项目和扩展版本。播放文件不会从中读取任何插件脚本。核对画面以外，也要确认命中次数和结束摘要。

把游戏嵌入渠道或网站时，请看[宿主会话与窗口暂停](HOSTED.md)。

## 重演导出后的完整作品

要复现某个打击时机或结局，可把[录制器](TOUR.md)生成的 `route.json` 和同一版的玩家 HTML 一起留给测试者。网页端能从标记接手。命令行能让同一组输入每次都落在确定的逻辑帧，分歧时留下停止位置。

## 把一次成功操作交给其他创作者

1. 在 F3 中选遭遇和波次，展开「录制与回放」。从头录制，也可以先播放「无伤示范」，拖到要改的位置后点「从这里接手」。用 P 继续，N 单步。部分片段也能导出，适合报告问题。
2. 完成整波且没有受击后，点「导出 JSON」。在仓库根目录执行以下命令。请将文件名换成自己的路径。

```sh
npm run demo -- wave.json
npm run validate
npm test
```

`demo` 接受一个或多个文件。工具用当前项目重新执行每个按键，要求帧数与结果相符、自然结束且受击为 0。输入或登记表中任意一份不通过时，原登记表保持不变。成功后，仅替换 [demos.json](../src/example/demos.json) 中同一项目、遭遇与练习序号的录像。工作台刷新后可以直接播放。发布剧情页不会把工作台面板一起带入。

完整示例的[目录测试](../tests/demos.test.mjs)检查所有练习都有示范。[连战测试](../tests/live-waves.test.mjs)用指定队伍和选令在正式战斗中重演它们，逐帧比较事件类型、弹体 ID、时间和数值，最后检查 TP、发射总数与零伤害。改动敌方策略、队伍数值或波次顺序后，记得更新对应的操作路线与示范。在自己的工程可以只引入 `reviewWave` 做检查，无需沿用示例的全目录覆盖要求。

### 复查受击帧

录像记录输入。下面的函数用当前工程重新演算，按发生顺序收集碰撞。第 1 帧是第一次 `step()` 刚结束的画面。将 `frame` 传给 `WaveRun.replay` 即可停在碰撞发生后，传入 `Math.max(0, frame - 30)` 可以提早半秒接手。直接用 `WaveRun` 时记得在退出练习后调用 `dispose()`。

```ts
import type { Project, Plugin } from 'project-ultra'
import { reviewWave } from 'project-ultra/author'

export function checkRoute(game: Project, data: unknown, extensions: readonly Plugin[] = []) {
  const hits: { frame: number; bullet: number }[] = []
  const result = reviewWave(game, data, {
    extensions,
    onContact(frame, contact) {
      if (contact.kind === 'hit') hits.push({ frame, bullet: contact.id })
    },
  })
  const clear = result.complete && result.verified && result.actual.hits === 0
  return { clear, hits }
}
```

`onContact` 只接收只读快照，回调必须同步。只有调用者列入 `extensions` 的可信扩展会参与额外校验。若录制时使用过玩家插件，回放时要传入同一组合。格式错误会抛出异常，内容不同会得到 `verified: false`。摘要相同也可能只跑了开头，判断通关还要看 `complete`。

## 代码边界

- `src/engine` 负责可独立运行的规则与时间轴。游戏数据由调用方创建。避免在这里读取当前页面、设备时钟或站点存储。
- `src/player` 对接 Canvas、输入、Web Audio 和浏览器图像。`src/kit` 提供可选主题。`src/author` 包含独立的导入器和校验器。
- `src/example` 放完整示例，`src/workshop` 放调试面板。`starter` 只引用实际发出的引擎包，避免模板依赖仓库里未发布的内部文件。
- `src/maker/project` 把一幕剧场的剧本数据编译成 `Project`，`src/maker/editor` 只负责编辑与预览。`tools/maker/kit.mjs` 复用独立模板的入口，扫描剧本编译模块，跳过由独立工程另行提供的入口。发布前会用待上传的引擎包重建创作页并逐字节比对。
- 一个改动聚焦一个任务，测试和文档跟随功能提交。公共符号写 Doxygen 风格的 `@brief`，必要时补充 `@param`、`@return`、`@throws`、单位和边界。`tools/docs.mjs` 根据 TypeScript 声明追踪四个包入口，对缺少说明的导出报告错误。

## 验收

```sh
npm run format
npm run verify
git diff --check
```

`npm run verify` 包括格式检查、严格类型检查、词典与内容预检、库和单页构建、API 文档生成、手册检查、规则与连续通关测试、浏览器断网测试，以及新建独立项目的演练。随后还会[导出素材](RESOURCES.md)，把图集和声音装入这个独立项目，再次编译并通关。`npm run verify:core` 省去单独的标准模板和素材演练，仍然运行 `npm run test:maker`。后者模拟离线编辑和三语布局，先玩导出的单页，再解压、安装开发依赖、构建并重玩一次。要单独验证下载的创作页可执行 `node tests/maker.mjs 路径/创作页.html`。`npm run check:guides` 单独检查本地 Markdown 链接，并按构建出的库声明编译指南中的 TS 片段。单独运行它之前先执行 `npm run lib`。

浏览器测试使用 Playwright Core，支持手动指定 `CHROME_PATH`。找不到浏览器时可以用 `node node_modules/playwright-core/cli.js install chromium`。首次安装开发依赖需要联网。单页运行时无需联网。性能测试单独运行，详见[测量方法](PERFORMANCE.md)。

`npm run test:addons` 验证本地模块、工作台气泡编辑与诊断导出。`npm run test:nightline` 验证菜单夺取与恢复。`npm run test:tidefold` 验证三种镜头、跳跃、取信、双敌挑战、返航和读档。`npm run test:compact` 在压缩版重复两个短篇的主要操作。已安装 Playwright 的 Firefox 时可设置 `USE_FIREFOX=1` 对这四项复测。压缩和优化都是构建工具的选项，见[构建方式](BUILD.md)。

### 验证第三方 TypeScript 插件

单独运行 `npm run plugin`，或使用完整的 `npm run verify`。打包器把[回潮](../addons/recall/README.md)和引擎库装入独立目录，编译为单个 ES 模块，封装带锁文件的 ZIP。接着在新的空目录解压，执行 `npm ci` 和 `npm test`，比较生成文件。成功后产物在 `dist/plugins/`。主分支的调试附件同时保留样例和工程。标签发布流程使用即将分发的同一份引擎包做这项检查。

## GitHub 工作流

| 事件 | 工作流 | 结果 |
| --- | --- | --- |
| 推送到 `main`、发起 PR、手动运行 | `.github/workflows/ci.yml` | Ubuntu 与 Node.js 24 上运行验收，比较 Git 中的成品和文档，生成保留 14 天的调试附件 |
| 推送 `v主版本.次版本.修订号` 标签 | `.github/workflows/release.yml` | 调用同一套校验，打包对应提交，再由独立发布作业检查 SHA-256 并创建 GitHub Release |
| 在 `main` 更新 `.github/tool-release.json` 或手动运行 | `.github/workflows/tools.yml` | 从已验证的工具标签和原始短篇生成单独预览，不替换稳定版 |

独立工具预览只打包公开的空白工具和指定的原版示例。先在通过测试的提交上创建 `tools-版本` 标签。取原版 `AStitchShort.html`，按[录制器说明](TOUR.md)构建两种 ZIP。逐项核对内容与再分发范围。从包中原样提取录制页、示范页和空白准备页，按文件名排序，在 `.github/tools-files.sha256` 登记两个包及三个网页的摘要。同次提交更新 `.github/tools-notes.md` 和 `.github/tool-release.json` 的版本、完整提交与原始玩家 SHA-256。只读作业会重建附件。发布作业再次核对清单摘要和五个文件的摘要，随后创建独立预览。重新运行不会覆盖已有发行版。

空白工具包 `-Tools.zip` 与单独下载的 `-Recorder.html`、`-Planner.html` 保持一致。教学包 `-Tools-Demo.zip` 另附本次发行的《少了一寸的影子》、五条固定输入和 `-Recorder-Stitch.html` 的内容。两种包都不读取用户目录。独立录制器支持自带作品，构建前先核实网页、脚本、输入与备注的分发范围。

完整创作套件保留两个 ZIP 和三个页面。断网浏览器会确认空白版没有游戏或预填记录，并从教学版打开随附游戏，核对它与套件中独立玩家页的 SHA-256，重演第一条路线至第一个标记。

验证作业只读仓库。写入发行版权限只交给发布作业。工作流固定到 action 提交，升级时一并更新旁边的版本注释。发布使用 GitHub 自带的作业令牌。库作为本地安装包随发行版交付，不会上传到 npm 注册表。

## 交付离线创作套件

[组装入口](../tools/creator.mjs)在发布阶段读取刚通过验证的附件。模板、插件、范例、素材和引擎源码来自各自的 ZIP，游戏页保持原字节。手册工具使用开发依赖 `marked` 解析本仓库受信任的文档，TypeScript 负责声明、源码定位与着色。`Manual/manual.js` 中的查找索引和静态跳转可在本地文件协议下使用。手册不依赖远程字体、CDN 或站点后台。

发布前会重新解压套件，逐项核对内部校验表、图片、目录、脚本、文档和源码行号，再用断网浏览器验证三语首页、窄屏、搜索、事件跳转和短篇启动。外部资料链接需要联网。套件的 `Engine` 是当前 Git 提交的源码快照，日常开发和发版应在克隆的 Git 仓库中进行。若新增手册，请在[三语目录](../tools/creator/contents.mjs)登记。手册的界面语言随本地链接传递，按 `/` 可以用三种语言的目录标题检索同一篇正文。测试从英语版的事件索引进入源码，切到日语再用全角关键词查找相机手册。

## 发版清单

1. 在干净的 Git 分支上运行 `npm version 0.20.1 --no-git-tag-version`。这里用 0.20.1 举例。准备 `docs/releases/0.20.1.md`，更新 README 的示例文件名与迁移说明。
2. 用 `npm run example` 导出本次短篇候选页。在替换旧路线前，用 `npm run tour:compare -- --before=../previous.html --after=../candidate.html --stitch` [检查上一版的全部回放](TOUR.md)。保留历史网页和路线。确认剧情、时序和截图后，才将通过检查的候选输入更新到 `docs/tours/`，同步对应测试。写入的摘要必须是本次玩家页实际的 SHA-256。打包会拒绝错误绑定。更新后再用 `npm run tour:verify -- --html=../candidate.html --stitch --words` 核对整组新记录，检查断言、未执行项和画面。
3. 运行 `npm run verify`，确认新生成的 `index.html`、`adventure.html`、`docs/API.md` 和 `docs/SIGNALS.md` 已提交。工作区应当干净，包括未跟踪文件。
4. 在具有 Git 的开发环境执行 `npm run release:pack`。它会重跑核心验证，并测试准备发布的同一份 tar 包。产物写到 `artifacts/v0.20.1/`。在其中执行 `sha256sum --check --strict SHA256SUMS`。源码压缩包来自当前 Git 提交。
5. 合并到 `main` 后确认该提交的 CI 成功。用 `git tag -a v0.20.1 -m "ProjectUltra v0.20.1"` 标记已验证的提交，再运行 `git push origin v0.20.1`。标签和包版本不一致时打包会停止。
6. 打开 [Actions](https://github.com/ofxfxc/ProjectUltra/actions) 检查发布作业。从[发行页](https://github.com/ofxfxc/ProjectUltra/releases)下载该版本的全部附件。附件集合应与本地 `SHA256SUMS` 列出的文件名加上清单本身一致。对下载的附件执行 `sha256sum --check --strict SHA256SUMS`，逐一核对 GitHub 记录的摘要。已发布版本若需修复，递增补丁号并保留旧版本。

[创作手册](AUTHORING.md) · [操作指南](PLAY.md) · [返回首页](../README.md)

## 桌面实机测试

测试只使用仓库里的《少了一寸的影子》。从当前主分支的 GitHub Actions 选择 **Engine CI → Run workflow**，勾选 **Run the Windows desktop exercise only**。该次手动运行使用 Windows x64，其余推送、拉取请求和版本发布仍执行原有的验证。运行时不接触发行凭据。默认只上传这次测试的七张画面和测试报告。

勾选 **Test v0.20.1 and upgrade an actual v0.19.0 save** 会额外验证存档升级。它从本仓库的 [v0.19.0 发行页](https://github.com/ofxfxc/ProjectUltra/releases/tag/v0.19.0) 和 [v0.20.1 发行页](https://github.com/ofxfxc/ProjectUltra/releases/tag/v0.20.1) 取得两份 `AStitchShort-Web.zip`。启动前核对压缩包和游戏页的内容摘要。正常测试和升级测试各有独立的临时存储。

在本机可设置两个指向文件的环境变量。路径支持空格。只接受[测试清单](../tests/desktop/reference.mjs)中的原始 ZIP。

- `ULTRA_REFERENCE_WEB` 选择主要测试和留存的版本。可以固定在上述任一版，便于单独检查宿主变化。留空时直接从当前源码导出。报告的 `input` 分别记录对应标签或 `source`。
- `ULTRA_UPGRADE_FROM` 只接受 v0.19.0。用这个游戏写第三档，再由 v0.20.1 或当前源码读回。单独用同一版做两端会报错。移除这个变量后跳过升级测试。

升级检查保持应用 ID 和当前桌面宿主不变，在独立测试副本中替换内嵌网页、署名、许可和相应的脚本清单。先让游戏 1.1.0 走完开场并备份，再进入新版把菜单从 C 换成 L，读取旧档，确认 L 能打开背包。再重启一次，复核按键和第三档，确认读档没有改写原始记录。升级测试仅覆盖这条路线。发布自己的游戏前，还要用不同进度和插件组合做兼容性检查。

在本机测试需要 Node.js 22.18 或更新版本、桌面环境和专门的测试会话。Windows 需要 PowerShell 7。Linux 需要 X11、`xwininfo`、`xprop` 和 Electron 的系统依赖，可以使用独立的 Xvfb 会话。不要在同一用户会话中同时手动操作测试窗口。运行时首次下载后按固定版本核验。

```sh
npm ci
npm ci --prefix desktop --ignore-scripts
npm run desktop:check
npm run desktop:smoke
```

1. [测试入口](../tests/desktop/exercise.mjs)默认通过正式导出器生成网页 ZIP，调用[桌面打包工具](../desktop/README.md)生成带示例图标的原始包，核对清单、源页面和应用归档的摘要。
2. 启动刚生成的程序，读系统窗口标题，并检查第二次启动能否交还第一份实例。Linux 同时核对窗口是否可见和进程 ID，再次启动后要求原窗口仍可见。Windows 还要求主窗口能正常退出。
3. 单独取出同一份宿主、图标、内嵌玩家页和声明，在临时目录用开发运行时驱动按键。先分别在首个页面开始载入和窗口刚显示时关闭，确认两次都能正常退出。再核对标题、显示模式、三句开场、第三档存档与导出、同一 ID 更换标题和版本后的读档，以及页面权限边界。测试驱动和测试记录不会写入玩家包。结束后复核原包目录没有改变。
4. 查看 `dist/desktop-proof/check-…` 下的七张实机画面及 `test.json`。额外测试会保留五张 `upgrade-` 开头的画面及报告的 `migration` 栏。GitHub 的手动运行保留这些结果 14 天。本地测试用独立 ID，可能在系统应用数据目录留下该 ID 对应的测试目录。测试流程只删除自行创建的临时工作目录。

如需在自己的 Windows 设备上复核同一份构建，手动运行时同时勾选 **Retain the tested unsigned demo for one day**。测试通过后会把启动过的原始目录复制到独立位置，再按初次清单摘要复核。以 `unsigned-demo-win32-x64-` 开头的临时附件仅保留一天。解压后找到含 `SHA256SUMS` 的目录，在仓库根目录运行 `node desktop/verify.ts 路径 清单摘要`。第二个参数取自同次报告 `test.json` 的 `verified.sha256`。请先确认来源。复制模式仅用于内置样作测试，不会建立公开发行版本。

这项测试不涵盖发行签名、商店服务、ARM 设备、游戏手柄、音频设备或安全软件的实际提示。正式版本按目标系统另行验收。
