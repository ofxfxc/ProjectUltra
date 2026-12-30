# 选择构建方式

需要兼容不同电脑时，直接用普通版。只分发一份 HTML，玩家无需安装 Node。字体、授权、脚本与美术音效都跟着文件走。作者使用的构建工具只在开发机和 CI 上运行。

## 第一次操作

在下载的独立工程、创作页导出的 TypeScript 工程中运行以下命令。初次安装开发依赖需要网络。

```sh
npm ci
npm run build
npm run build -- --outdir=dist/web --inline=auto --report
```

首条构建命令会先检查类型、剧情和弹幕，再生成兼容版 `index.html`。第二条把优化版单独写到 `dist/web/`。只发 HTML 即可。`index.html.report.json` 包含各模块打包后的字节数和生成的文件大小，供开发时排查体积。拷走前请断网打开 HTML 检查字体、音乐、图集和存档。

在引擎仓库中使用 Node.js 24 和 `npm ci`。完整构建用 `npm run build`。只重打单页时用 `npm run bundle`，这一步不会重新校验项目或生成创作页。

```sh
npm run bundle -- --edition=tidefold --outdir=dist/web --inline=auto --report
npm run bundle -- --edition=nightline --outdir=dist/web --inline=auto --report
npm run bundle -- --edition=game --outdir=dist/inspect --minify=off --shaking=off
npm run bundle -- --edition=workshop --outdir=dist/site --precompress=both
```

## 按需组合

| 参数 | 默认 | 用法 |
| --- | --- | --- |
| `--edition` | 全部 | 仓库可选 `game`、`workshop`、`nightline`、`tidefold` 或 `debug`。独立工程只有 `game` |
| `--outdir` | 当前目录 | 向指定目录写入结果。重复构建会替换同名文件，保留其他文件 |
| `--minify` | `full` | `full` 压缩标识符、空白和语法。`safe` 保留函数名和类名。`off` 关闭三类压缩 |
| `--shaking` | `on` | 由 esbuild 分析可移除的导出。`off` 关闭这个步骤，便于检查副作用 |
| `--inline` | `plain` | 普通脚本，或选 `gzip` 将打包后的脚本压进页面。`auto` 只在算上 Base64 和解码器之后更小时才内嵌压缩 |
| `--precompress` | `none` | 可选 `gzip`、`br`、`both`。额外输出适合静态服务器的文件 |
| `--report` | 关闭 | 输出字节数和从大到小排序的模块清单。模块贡献来自 esbuild，HTML、字体和许可等额外内容计入文件总大小 |

调试版保留完整变量名和内联源码映射，忽略脚本压缩与内嵌 gzip 开关。开发服务器与独立项目的校验命令不使用发行开关。

### 哪些操作是无损的

内嵌 gzip 针对打包后的脚本。网站的 Brotli 和 gzip 针对整份 HTML。每次压缩后都在本机解压，逐字节比对。压缩不会重新采样音频、重编码图像、缩减字库或改变物理步长。代码精简和移除未使用的导出会改写代码。对反射、标识符或模块副作用有要求时，先分别关闭这些步骤，逐项比较。

内嵌压缩会增加启动时的 CPU 和临时内存开销，依赖浏览器原生 `DecompressionStream('gzip')`。对浏览器版本没有把握时请分发普通版。站点已支持 HTTP 压缩时，通常直接用 `--inline=plain --precompress=both` 就够了。服务器应根据请求的 `Accept-Encoding` 返回对应内容，设置 `Content-Encoding: br` 或 `Content-Encoding: gzip` 与 `Vary: Accept-Encoding`，并保留 HTML 媒体类型。不要直接双击 `.br` 或 `.gz`。

若同一个目录先后使用过不同选项，请只发布本次报告中的文件，或使用新目录，避免将上次的旁路文件与本次 HTML 混用。

### 如何复验

`npm run test:compact` 用真实浏览器断网通关压缩版《夜间回线》和《折潮岬》。前者在菜单中接线、躲避弹幕、投递并返回码头，后者切换视角、跳台取信、挑战双敌、播放结局再读档返航。`npm run test:starter` 在临时目录安装本地引擎包，构建并通关两种独立模板。无损压缩、选项组合、错误开关与结束标签转义另有 [构建测试](../tests/output.test.mjs)。

## 核对发行附件与本地重建

下载同一版本的附件和 `SHA256SUMS`，放在空目录再校验。只下载部分附件时，GNU coreutils 可用 `sha256sum -c --ignore-missing SHA256SUMS`。确认目标文件显示 `OK`。完整下载用 `sha256sum -c SHA256SUMS`。在 macOS 可用 `shasum -a 256 -c SHA256SUMS`。如果下载文件的校验失败，请停止使用，先核对版本、来源与下载完整性。清单能检测内容变化，同一来源的清单本身无法证明发行者身份。

本地重建要区分三件事。

- **源码和依赖。** 用同一 Git 标签和锁文件，记录 Node、npm、操作系统、浏览器及架构。运行 `npm ci`、`npm run release:pack`，从空输出目录开始。比较 `source.zip` 和引擎包内各文件的路径与内容，检查项目里的本地 tgz 是否与该次打包的引擎完全相同。
- **打包元数据。** v0.8.0 曾在两台机器复验。22 件公开附件的大小和 SHA-256 都与发布记录相符，21 件通过同版本清单。独立重建有 14 件与下载文件逐字节一致。其余差异之一来自 tar 文件权限。引擎内 457 份文件内容相同，权限分别为 `0600` 与 `0644`。tgz 变化也会改变模板锁文件的 `integrity` 和内嵌它的创作页。当前构建用 [packTo](../tools/npm.mjs) 在私有临时目录中将发布副本设为 `0644`，不改源文件和调用进程的 umask。可用 `node --test tests/pack.test.mjs` 复验。
- **图像、音频和压缩包。** v0.10.1 在两个环境从同一提交重建，模板内容相同，归档的时间和顺序不同。134 份 WAV 中 10 份有少量差异，13664950 个 16 位采样中有 743 个相差 1。v0.11 起[发布模板和素材 ZIP](../tools/maker/archive.mjs)固定排序和时间。[文件合成器](../tools/resources/pcm.ts)逐声部累加，浏览器仍会把每个导出文件解码并检查。运行 `node --test tests/archive-build.test.mjs tests/pcm.test.mjs` 可验证主要约束。开发机与发行机的兼容性还受工具和平台版本影响。对下载件要逐字节核对 SHA-256，不给微小差异设置例外。
