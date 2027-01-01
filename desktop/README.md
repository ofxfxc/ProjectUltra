# ProjectUltra Desktop

从一幕剧场导出的**网页上传包**制作 Windows 或 Linux 离线目录。作者在自己的机器上打包，玩家不需要 Node.js。游戏仍然是一份 HTML。引擎、编辑器和网页版的构建不依赖本工具。

[English](#english) · [日本語](#日本語) · [运行时安全](https://www.electronjs.org/docs/latest/tutorial/security) · [桌面签名](https://www.electronjs.org/docs/latest/tutorial/code-signing)

## 第一次制作

准备 Node.js 22.18 或更新版本，建议使用当前的 Node.js 24。**进入含有本文件和 `build.ts` 的目录**。安装依赖时不运行第三方安装脚本。首次构建默认从 Electron 官方发行渠道获取固定版本，下载完成后再核对摘要。

```sh
npm ci --ignore-scripts
npm run check
npm test
node build.ts --help
```

把已核对的网页包另存为这个目录下的 `game.zip`。把下面的应用 ID 和发布者换成自己实际使用的名称。`org.example.harbor` 只用于演示。让每款游戏独占一个长期稳定的 ID。

```sh
node build.ts --web=game.zip --id=org.example.harbor --version=1.0.0 --target=win32-x64 --publisher="Example Studio" --executable=Harbor
node build.ts --web=game.zip --id=org.example.harbor --version=1.0.0 --target=linux-x64 --executable=Harbor
```

命令会打印可执行文件的位置。每次输出都进新的目录，可保留多个构建。将其上两层的 `package` 文件夹整体交给测试者。Windows 保留 `Game/Harbor.exe` 旁的所有运行文件。Linux 传送建议使用 tar.gz，保留可执行位。目标系统需要支持对应的 Electron 运行时和系统沙箱。不要以 root 身份运行，也不要禁用沙箱。受限系统应由管理员按发行版说明解决运行时依赖和沙箱配置。

## 输入选择

| 参数 | 作用 |
| --- | --- |
| `--web` | 首选。根目录恰好有 `index.html`、`CREDITS.txt`、`NOTICES.txt`。不要选源工程、草稿或内部核对包。 |
| `--html` | 与 `--web` 二选一。使用自带全部代码和素材的玩家单页，许可和署名也须随作品提供。支持起步工程的纯文本或内联 gzip。 |
| `--id` | 反向域名形式。使用小写英文字母、数字和连字符。不使用设备名。 |
| `--version` | 三段数字，分别为 0 至 65535。填写作品版本，和提交商店的版本记录一起保存。 |
| `--target` | `win32-x64`、`linux-x64`，也可生成 `win32-arm64`、`linux-arm64`。每个目标单独构建和实测。 |
| `--publisher` | Windows 必填，填写有权使用的发布者名称，写入 EXE 公司名称栏。 |
| `--name` | 可选窗口标题。默认取 HTML 标题，窗口标题和实际游戏语言独立。 |
| `--executable` | 可选英文文件名，不含扩展名，默认取 ID 的最后一段。 |
| `--icon` | 可选。256 × 256、8 位 RGBA、非交错 PNG。清除私有元数据后导出，工具保留原 PNG 字节。 |
| `--notice` | 可选的版权说明，默认指向制作名单与随附许可。不会代签或生成权属声明。 |
| `--runtime` | 可选本地目录，只读 `electron-v版本-目标.zip`。校验使用锁定的 npm 包内 `checksums.json`。指定后不会改从网络下载。 |
| `--out` | 默认 `dist/desktop`。建议放在私人构建目录。 |

网页包和单页上限各 64 MiB，包中每份说明不超过 2 MiB。对内联压缩脚本，额外展开的内容总共不超过 64 MiB。需要联网、读外部资源或跨页面工作的定制播放器请保留独立的部署流程。

## 测试与交付

桌面程序会在文档加载完成并绘制首帧后显示。验收时也要试一次刚出现窗口就关闭，然后再次启动。检查进程确实结束，第二次启动可以打开窗口。

每次打包的 `package` 里有 `Play.txt`、`Game`、`build.json` 和 `SHA256SUMS`。`Game` 是完整的运行目录。`build.json` 标出源文件、玩家 HTML、运行时、图标和归档的摘要。编译器只打包明确列出的文件，构建后重新打开 ASAR，核对文件和运行时开关。对 Windows 再读回 EXE 的架构、版本、公司名、版权文字、图标与归档校验记录。Linux 核对 ELF 架构。

```sh
node verify.ts "实际输出路径/package"
```

核验脚本只使用 Node.js 内置功能。把上一步输出的清单摘要另存到可信的发行记录。收件人可在命令末尾追加这个 64 位十六进制摘要。单独核对同目录中的清单只能发现内容不一致。检查名称和签名、在目标系统打开并试玩仍由发布者负责。

1. 从干净用户目录首次运行。检查文字、声音、手柄、窗口缩放。F9 切换整数像素，F10 切换纯画面，F11 全屏。再次按同一个键恢复。较小屏幕会等比缩小。自定义 HTML 应保留标准主画布才能使用 F9、F10。
2. 玩到可存档的场景，保存并备份文件，再退出。改安装目录、更新程序版本、保留应用 ID 和游戏项目 ID，再用同一系统账户启动。确认旧档可以继续。
3. 网页和桌面版的存档位置分开。用「继续旅程 → 存档文件」迁移 JSON。请用新账户或单独的测试 ID 尝试损坏的备份与取消导入，不要拿唯一的进度做测试。
4. 单独审核插件、剧本、声音和标志。保留 `ProjectUltra-LICENSE.txt`、`LICENSE`、`LICENSES.chromium.html`、游戏许可与署名。签名、渠道集成和分级按目标平台另行办理。原始构建未签名，签名后要为成品重新生成和保存校验表，原始构建记录另存。

存档在系统应用数据目录的应用 ID 子目录中。Windows 通常是 `%APPDATA%`，Linux 通常是 `$XDG_CONFIG_HOME` 或 `~/.config`。ID 是本机隔离标识，不能证明权利归属。选择相同 ID 的两个安装共享同一数据目录。更换版本前请先备份。

## 重新构建与核对

从 0.1.1 起，桌面宿主的构建基准固定在本工具目录。无论从仓库根目录、独立源码目录还是其他工作目录启动，宿主注释均使用相同的相对路径。核对同一份网页包时还要保留图标、ID、应用名称、版本、目标架构、发布者、许可文本及依赖锁文件。更改这些值或完成签名会影响最终字节。使用独立存放的 `SHA256SUMS` 摘要复查每次交付的目录。

## 边界与维护

从 0.1.4 起，窗口和默认会话都关闭拼写检查，并清空这个游戏会话的词典语言。只在窗口关闭拼写检查时，运行时仍可能尝试下载词典。在全新配置目录启动游戏，分开核对游戏页和宿主的网络记录。这个设置不修改其他浏览器或系统词典。

- 只打包有权限且可信的页面和插件。脚本在页面内仍可使用游戏数据。签名前审查源码，尤其是嵌入的动态模块。ASAR 可以读取，不适合放密钥和合同。
- 主进程只响应固定的内部玩家地址。不安装预载桥，关闭网页的 Node 集成和开发者工具。使用上下文隔离、渲染器沙箱、内容安全策略、请求过滤和权限拒绝。下载仅放行本游戏同源且符合约定的 JSON 备份。系统另存为对话框由用户选择路径。
- 打包器无自动更新、商店 SDK、联网账号、实名防沉迷或购买验证。Electron、系统组件、设备和第三方插件应分别核验。首次上线和每次补丁前都要检查 [Electron 支持状态](https://www.electronjs.org/docs/latest/tutorial/electron-timelines)、依赖审计和安全公告。升级时在本目录更新锁文件，重复测试每个发行目标。
- 生成目标架构仅说明打包器接受该目标。应在对应设备上复测可启动、保存、音频、控制器和性能。Windows、Linux 的 x64 与 ARM64 分别验收。

## English

Run `npm ci --ignore-scripts` in this directory, then `npm run check` and `npm test`. Use the commands above with your own stable ID, version, publisher and trusted player ZIP. Keep the entire Game folder and all notices. Check a copy with `node verify.ts "path/to/package"` and an optional trusted SHA-256 of its checksum file. F9 toggles integer scaling, F10 hides the web controls, and F11 toggles fullscreen. Back up your saves first and retain both IDs across upgrades. Test the unsigned build on every target device. Code signing, publishing rights, ratings and store integration are separate steps.

## 日本語

このディレクトリで `npm ci --ignore-scripts`、`npm run check`、`npm test` の順に実行します。上記の例を参考に、確認済みの配布用 ZIP、固有の ID、バージョン、発行者名を指定してください。Game フォルダーと各ライセンスを残します。`node verify.ts "path/to/package"` でコピーを確認できます。F9 で整数倍、F10 で操作パネルの表示切替、F11 で全画面にします。更新時はセーブをバックアップし、アプリとゲームの ID を維持してください。未署名のため、対象端末での実機確認、署名、権利処理、ストア手続きが別途必要です。
