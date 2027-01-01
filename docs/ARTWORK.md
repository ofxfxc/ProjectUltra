# 从游戏画笔制作商店素材

[实机截图](TOUR.md#取出可复查的商店截图)用于展示玩法。这里的封面、标题和图标单独构图。它们不会改变玩家网页、存档或引擎包。上传时分开选择，保留本地核对记录。

## 先看三语样作

在当前仓库运行 `npm ci`，准备 Chromium 或 Chrome。也可以设置环境变量 `CHROME_PATH`。使用 v0.19.0 样作的项目，可以在新版命令行中试用此工具。

```sh
npm run artwork -- --example=AStitchShort
npm run artwork -- --example=AStitchShort --only=small --only=vertical --out=dist/review
```

打开命令行打印的 `Review/index.html`。调整工具语言和图片语言，比较同一画幅的文字长度。点图看原件。小胶囊下方另有 120 × 45、184 × 69 两档预览。图标下方有 16、32、48 像素三档。浏览器缩放和高清屏会影响显示，发布前还要检查平台预览。

样作共 28 张。三语封面使用相同角色与配色，招牌分别排字。[三语入口](../tools/artwork/stitch/index.ts)根据画幅摆放标题、伞和人物。[栈桥和海湾](../tools/artwork/stitch/seaside.ts)复用游戏的像素画笔。[标题](../tools/artwork/stitch/logo.ts)的针线和字形分层绘制，便于替换。

| 命令行画幅名 | 用途 | 输出 |
| --- | --- | --- |
| `header` / `small` | 商店页头、小胶囊 | 920 × 430、462 × 174 |
| `main` / `vertical` | 主胶囊、竖版 | 1232 × 706、748 × 896 |
| `background` | 可选的商店背景 | 1438 × 810，共用 |
| `capsule` / `banner` | 库封面、库页头 | 600 × 900、920 × 430 |
| `hero` / `logo` | 库主图、透明标题 | 3840 × 1240 共用主图，1280 × 720 各语言标题 |
| `app` / `shortcut` | 应用图标、快捷方式 | 184 × 184 JPG、256 × 256 PNG，共用 |
| `cover` | itch.io 封面 | 630 × 500 |

- 核对 [Steam 总表](https://partner.steamgames.com/doc/store/assets)、[商店](https://partner.steamgames.com/doc/store/assets/standard)、[库](https://partner.steamgames.com/doc/store/assets/libraryassets)及[图片文字规则](https://partner.steamgames.com/doc/store/assets/rules)。保持基本封面标题清晰，避免添加评价、折扣、其他产品标志或网址。主图应无文字，把人物面部等关键内容留在中央 860 × 380 安全区内。库标志另传透明 PNG。上传后再调位置。
- 按 [itch.io 说明](https://itch.io/docs/creators/getting-started)选择封面和三到五张有代表性的实机图。检查[质量指南](https://itch.io/docs/creators/quality-guidelines)和生成式 AI 使用标记。不同平台的审核、分级与素材许可请参阅[发行手册](PUBLISHING.md)。
- 这些尺寸是建图时的取值。若平台改变要求，在[画幅表](../tools/artwork/plates.ts)调整，重新检查构图与测试。

## 用自己的 TypeScript 画笔

在仓库根目录保存 `art.ts`。这个练习演示如何给不同语言安排空间。用 `npm run artwork -- --entry=art.ts --only=cover` 试绘。正式作品请替换练习文字和画面。

```ts
import type { Artwork } from './tools/artwork/plates.ts'

export default {
  languages: [
    { locale: 'zh-CN', suffix: 'schinese' },
    { locale: 'en', suffix: 'english' },
  ],
  draw({ id, locale, ctx, width, height }) {
    if (id !== 'logo') {
      ctx.fillStyle = '#110f29'
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = '#ffcc74'
      ctx.fillRect(width * 0.16, height * 0.64, width * 0.68, 6)
    }
    if (!locale) return
    const title = locale === 'en' ? 'Lanterns' : '灯火'
    ctx.fillStyle = '#fff6e5'
    ctx.textAlign = 'center'
    ctx.font = Math.floor(width / (locale === 'en' ? 8 : 5)) + 'px UltraPixel'
    ctx.fillText(title, width / 2, height * 0.53)
  },
} satisfies Artwork
```

- `languages` 是作品实际支持的语言。用唯一的语言标签和文件后缀。后缀以英文小写字母开头，可以带小写字母、数字、短横线或下划线。按目标平台的语言代码填写。
- `prepare()` 可选，每次运行先调用一次，适合异步加载本地资源。工具已装入名为 `UltraPixel` 的项目字体，可以通过打包器直接导入 PNG、WebP 或 WOFF2 的数据地址。确认字体覆盖翻译所需字符。
- 每次 `draw` 都获得新的透明画布，可同步或异步绘制。共用图不传语言。不要改变画布尺寸。除图标 `shortcut` 和透明标题外，画面应完全填满。工具会检查空白、透明度、输出路径和格式，仍需人工检查图上的文字、裁切和权利范围。
- 每次输出到新目录。整批成功才出现 `Review`。失败会清理本次暂存，不影响已有校样。`artwork.json` 和 `SHA256SUMS` 记录规格与摘要。`NOTICES.txt` 收录内置许可。作者自己导入的作品和字体需自行核对授权并保留凭据。
- 画笔在构建时执行。浏览器断网可减少外部变化，不能防御恶意代码。打包器还会读取入口引用的本地文件。只使用可信模块。输出不上传，不替你申请商标或判定作品权属。
