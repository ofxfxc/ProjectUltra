# 把原创素材装进自己的游戏

下载同一版本的 `-resources.zip` 和 `-starter.zip`。分别解压到两个目录。前者是素材库，后者是可以继续写的游戏工程。只想玩完整示例时直接下载单页，省去这两个包。

![素材索引中选择节拍长并逐帧检查待机动作](images/gallery.png)

## 先试一个角色

1. 打开素材库的 `index.html`，选择「敌人 · 棱镜蝶」。在上方列表切换「受击」，拖动下方的滑块查看翅膀动作。画布下方有文件名、标签名、帧尺寸、当前帧时长与预览倍数。素材页会循环预览动作，运行时是否循环由 JSON 的标签决定。
2. 把素材库目录复制为模板的 `src/assets`，检查 `src/assets/moth.ts` 与 `src/assets/sprites/enemy-moth.png` 都存在。
3. 在模板 `src/main.ts` 顶部加入 `import { moth } from './assets/moth.ts'`，把 `createTheme({ drawMap })` 改为 `createTheme({ drawMap, drawEnemy: moth })`。进入模板目录运行 `npm ci` 和 `npm run build`。打开生成的 `index.html`，和向导说话再选择切磋。
4. 参考 [moth.ts](../tools/resources/starter/moth.ts) 替换自己的图片、受击帧、擦弹音和向导音节。为了看清改动，可以先给待机帧换一组颜色。只打包入口实际引用的文件，发布时保留许可公告。

模板自带的美术和声音用代码绘制与合成。上面的例子将其中一部分切换到预先导出的 PNG 和 WAV。两条路径都可以在同一份游戏里使用。在新增声音或图集时保留原坐标、锚点和动作时长，碰撞参数仍由战斗或地图定义。

素材册支持跨语言查找。试着选「角色与物件」，输入 `Tock 冰封`，会留下零点在地图上的那张图集。在「对白音节」输入 `#8` 可以找出退件戳的六个音节。也可以搜完整文件名或动作名。不同分组会分别记住搜索词，按 Esc 清空，按回车预览第一项。

## 素材清单

| 文件夹 | 内容 | 在项目中使用 |
| --- | --- | --- |
| `sprites` | 56 张透明 PNG 与配套 JSON，共 232 段动作、2341 帧。28 张地图角色与物件、3 张队员战斗图、15 张头像、10 张敌人图 | [动画手册](SPRITES.md)里的 `importAseprite` 读取 JSON。把 `meta.anchor` 传给 `drawSprite`。头像、敌人以中心定位，地图角色以脚下定位 |
| `voices` | 16 种声线，每种 6 枚音节，24 kHz 单声道 | `4-0.wav` 表示 4 号声线的第 0 个音节。用 `voiceBank.set` 登记整组，最小起音间隔见 `manifest.json` 中的 `interval` |
| `effects` | 38 个事件音，44.1 kHz 立体声 | 文件名对应 `sfx` 的事件名。用 `decodeAudio` 和 `setEffect` 替换，见[声音手册](SOUND.md) |
| `tracks` | 13 首原创场景曲，44.1 kHz 立体声 | 16 小节为一轮，跨边界的延音叠入开头。整段播放即可循环。打包时只引入实际需要的曲目 |
| `waves` | 45 份 `ultra.wave/1` 输入记录 | 对应版本的完整示例工作台按 F3，选择「录制与回放 → 导入回放」。参考[实战情境](BATTLE.md)制作自己的示范 |
| `locales` | 各语种的 `ultra.locale/1` 翻译文件 | 在 F3「翻译试读」里预览，见[译者说明](I18N.md)。这些文件属于完整示例，独立模板使用自己的 `messages.ts` |

`field-prop-*` 是十三种地图物件。纸灯笼、石井、青瓷碗和小青蛙各有两段 2 秒循环。用 `idle` 和 `active` 切换亮灯、倒影、盛水和探头。搜索 `宝箱 open` 或 `Lever reset` 能直接定位。宝箱用 `idle → open → active`，反向用 `active → close → idle`。拉杆的切换片段叫 `engage` 和 `reset`。切换片段只播一次，读档直接选稳定姿势。各帧共用脚下锚点，金币的上下浮动已画在帧内。

不需要图片文件时，可直接从 `project-ultra/kit` 导入画笔。调用 `drawFixture(c, 'lever', x, y, t, { active: true, changed: 0.08 })` 会画出扳下 80 毫秒后的状态。外形与脚下的碰撞、触发逻辑分开选择。

## 自己导出和验收

在引擎仓库根目录安装依赖。准备 Chromium 或 Chrome，需要时设置 `CHROME_PATH`。下面的命令要求目标目录尚不存在。只想在临时目录复验一次可换成 `npm run resources -- --check`。

```sh
npm ci
npm run resources -- "../My Assets"
```

在 `field-tock` 与 `field-stamp` 中，同一个地图锚点下的 `idle`、`frozen`、`pacified`、`defeated` 可以按存档里的结果切换。`field-courier` 给出夜班、找到信件和天亮三组状态的待机与行走。`enemy-cloche`、`enemy-reel`、`enemy-tock` 和 `enemy-stamp` 的 `cast` 按[每招的实际时长](BATTLE.md#单独调整起手出手和收势)采样，播放一遍后回到待机即可。

[导出器](../tools/resources.mjs)在断网浏览器里采样现有绘制函数，并用离线 Web Audio 生成 WAV。图集按相同锚点采样，合并相邻的相同画面，记录每帧的毫秒时长。程序检查透明边缘、图集尺寸、动画标签、音频声道数、采样率、帧数、循环长度及离线索引。目录中的 JSON 可单独编辑。索引里保留打包时的坐标和下载副本，编辑后请直接在工程或工作台验证。

`npm run verify` 和发行工作流还会用真实的 TypeScript 包构建一个新模板，先通关原版，再跟着上面的步骤接入素材并重新通关。浏览器渲染细节、音频浮点舍入和压缩时间可能造成不同机器的压缩包字节差异。校验下载内容时，请对照同一次发行中的 `SHA256SUMS`。

代码和上述原创素材适用 [MIT 许可](../LICENSE)，分发时请保留版权和许可声明。素材预览页内嵌 Fusion Pixel 字体和上游许可，分发预览页时请保留这些声明。使用自己添加的字体、音频和图片时须分别遵循其许可。

[创作手册](AUTHORING.md) · [三语素材说明](../tools/resources/README.md) · [返回首页](../README.md)
