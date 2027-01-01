# 让玩家从标题页出发

![一寸站在雨伞下，左边的红心指向新的旅程](images/stitch-title.png)

[下载《少了一寸的影子》](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.20.1/ProjectUltra-v0.20.1-AStitchShort.html) · [打开一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.20.1/ProjectUltra-v0.20.1-maker.html) · [练习室插件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.20.1/ProjectUltra-v0.20.1-rehearsal.mjs)

## 做一张能动的封面

1. 在一幕剧场选「剧本 → 少了一寸的影子」，先保存自己的草稿。点「导出 → 标题画面和存档」，打开「开场显示标题菜单」。
2. 选「封面图集」和「动画片段」。例作选用了伞下的八帧循环。也可以选内置的月门。选「铺满裁边」会保持比例裁掉边缘，想保留全部画面可改为完整显示。勾选「停在第一帧」可以检查字和光标是否遮住人物。
3. 主标题来自作品名。选择「预览和编辑语言」改副标题，各语种分别写，最多 56 个 UTF-16 码元。副标题留空时会画一条细线。预览不读玩家存档，也不运行待打包的外部脚本。
4. 选择 1 至 12 个档位，改菜单位置和强调色。切到英文，确认最长的标题和头像之间还有余地。设计满意后导出单页，再断网实际启动一次。

编辑时关闭开场，私有稿保留这套设置。正式包会舍弃停用的设计以及只在这里用到的原画。旧稿默认直接从场景开始，保留原来的一格存档。编辑器的「从头试玩」便于直接改场景，最终开场以导出的游戏为准。

## 保存、换设备和旧稿升级

| 操作 | 结果 |
| --- | --- |
| 方向键、Z、X | 移动红心、确认、返回。可直接点选一行。上下翻行，左右翻页或调节当前值。点击空白不执行选中项 |
| 设置 | 选十字键或摇杆，切换语言，分别调节音乐、音效和对白声。M 切换总静音 |
| 顶栏的保存和读取 | 保存页选档，已有进度要再次确认。读取页每组三个档位，选择时显示地点、生命值和持有金钱 |
| 标题页「继续旅程 → 存档文件」 | 备份已有档位或选择设备上的 JSON 文件。没有本机存档也可从文件开始 |
| 游戏中「读取进度 → 存档文件」 | 还可以下载当前进度。未开启标题页的作品使用顶栏文件按钮 |
| 游戏中打开菜单，选新的旅程或读档 | 首先选中「保留当前进度」。取消后可继续原来的旅程。开始新游戏不会自动删除已有存档 |

**实际换机时**，在旧设备下载备份，确认文件存在，再在新设备打开**同一款、同一组插件**的游戏。选择这份 JSON，核对地点、生命值和持有金钱后按「载入这份进度」。载入成功后主动存到想要的档位。试读和取消都不改写存档。浏览器无痕窗口、清理站点数据、更换文件位置或域名，都可能让原来的本机进度不可见。

- 第一格沿用旧的本机键。作者要保持 `Project.id` 稳定，改作品版本号不会自动迁移删去的房间或技能。需要更改存档结构时，为旧稿添加 `Project.migrations` 并实际回读。给衍生作品另设编号。
- 随包插件的逻辑 ID 集合参与作品编号。同一模块改文件名或调整加载顺序不会改变该编号。增加、删除或改插件 ID 会隔离存档。普通版和另加练习室的版本应分别保存。
- 文件上限 4 MiB，使用 UTF-8。预览先检查大小和基本字段，最终按游戏规则恢复。源工程、草稿、训练录像和角色图集都不能当作存档。剧情存档在战斗中回到战前检查点。浏览器拒绝存储时仍可开局和用文件迁移。
- 进度是明文。请自行保管，避免公开上传或用作排行榜凭据。文件不安装脚本，导入不绕过现有版本和迁移校验。

### 网页试玩时下载受限

从 v0.20.1 起可选择「文本」。v0.19.0 可用文件。如果游戏嵌进其他网站，第三方存储可能被浏览器隔离，下载也可能被宿主禁用。即使玩家页已请求下载，也要看到设备上的文件才算完成备份。

1. 在游戏中点「读取进度」，选「存档文件 → 文本」。没有标题页的模板可直接点页眉的存档文件按钮。
2. 点「生成存档文本」下面的「当前进度」或已有档位。将选中的全部文字手动复制到自己的私人文本文件中，确认粘贴完整再离开。切换模式、清空或关闭窗口时页面会清除文字。
3. 在另一台设备打开同一作品和插件组合，从「继续旅程 → 存档文件 → 文本」粘贴，点「检查进度」。确认地点、体力、金币相符再载入。修改文本会撤回旧摘要。正式保存前依然需要自己选档。
4. 如果浏览器仍不允许存储，在离开之前再备份当前进度。页面不访问系统剪贴板。进度是明文，可能含玩家名称和剧情记录，避免把它贴到公开论坛。

[受限嵌入测试](../tests/embedded-save.mjs)使用不同站点的父页和游戏页。框架只允许脚本。测试同时检查备份、取消、读档、再次导出和关闭制作名单后的输入恢复。实际平台还需检查网页来源变化、键盘、触摸、音频和全屏政策。

## 在手机上测试自己的游戏

默认方向区是十字键，旋转手机后仍保持十字形。打开「设置 → 触屏方向」，点这一行或左右箭头切换摇杆。游戏中可由顶栏的菜单进入设置。编辑器试玩和没有标题页的游戏在 C、X、Z 上方直接切换。

![标题设置第一屏的触屏方向选择](images/touch-settings.png)

| 十字键 | 摇杆 |
| --- | --- |
| ![左上方向与 X 同时按下](images/touch-dpad.png) | ![摇杆推向左上，同时按住 X](images/touch-joystick.png) |
| 按住一个方向再滑向外角，能连续斜走。正中间留空。 | 从中心往外推，或直接按下想去的方向。手指滑出底座后仍可转向。 |

两种布局都支持八向移动。左手走动，右手同时按住 X，角色可以跑步，在自由移动的弹幕中则会减速。左手回到中心或松开，角色停下，右手按键保持高亮。失焦、取消触摸或转屏使方向区移动时，方向会自动释放。

按作品和浏览器记忆布局。老版本没有这项偏好时使用十字键，原来的键盘和手柄设置保留。禁用网页存储时可以在本次游玩中切换。编辑器试跑单独记忆，导出的作品不会继承作者的选择。

工程的 `src/page.html` 包含布局和样式，`src/touch.ts` 负责挂接控件。改动动作名时同步检查 `data-key` 和给读屏器使用的 `data-label`。自制宿主可看[接入方法](PLAY.md#在自己的页面使用十字键和摇杆)。发布前用[浏览器检查](../tests/embedded-controls.mjs)和真机试一下斜走、双指、切后台、转屏与三种语言。

## 更换操作键

![设置里的手柄方位图。这里选择了下方 B、右方 A、左方 Y、上方 X](images/controls-choices.png)

用当前源码导出带标题的版本。进入「设置」，向上走一行就能到最后的「操作设置」。也可以在地图上从页眉菜单进入同一处。

- 选择「键盘」或「手柄」，选定操作并确认。按新键后立即生效。已占用的位置会互换，两边都能继续使用。键盘支持字母、数字行、左右方括号，读取的是物理位置。非美式布局的键帽文字可能不同。
- 手柄需要浏览器提供标准映射。支持四个面键、两个肩键和两个扳机。「面键标记」一行会显示四键方位图，读屏文字按照下、右、左、上的顺序排列。只改标记时，确认键不会自动跑到右边。想让右边的键确认，在手柄设置里选中「确认 / 互动」再按右面键。
- 正在等待输入时，Esc、退格、手柄 Start 或点击画面可取消。方向键、Enter、空格、退格、Shift、Esc、十字键和 Start 不参与重绑。「恢复默认按键」多一层确认，保留游戏进度。
- 偏好按作品保存在当前浏览器，禁用存储时本次会话仍可用。存档文件不带走设备偏好。浏览器会话间需采用相同网页来源和作品编号。切换语言、重开游戏或载入旧存档不重置偏好。

### 给创作者

页面依次使用 `titlePages.controls`、`keyboard`、`gamepad` 和 `defaults`，均接受 `game.panels.patch`。可以用 `panel:before` 拦下某行。玩家实际选择新按键后，还有可取消的 `controlEvents.before`。提交后 `controlEvents.after` 带有是否记住的 `remembered`。触屏切换的目标是 `touch`，数据包含 `device: "touch"` 和 `layout: "dpad" | "joystick"`。键位详情可从 `player.controls.scheme` 主动读取。

离线插件的工厂参数也提供 `controlEvents`、`keyLabel`、`buttonLabel`、`faceLabels` 和 `paintFaceButtons`。覆盖 `layers.titleRow` 可以改掉整行。用 `paintFaceButtons(c, x, y, "BAYX")` 在逻辑坐标 `(x, y)` 居中绘制 66 × 42 的按键图。默认标题页会在左右箭头间留出位置。插件收窄可用区域时改用文字。

```ts
import type { GameScope } from 'project-ultra'
import { controlEvents } from 'project-ultra/player'

export function keepBindings(scope: GameScope) {
  scope.on(controlEvents.before, event => {
    if (event.target === 'defaults') event.cancel()
  })
}
```

普通场景需要接管操作时，用可撤回的 [输入映射和提示](PLAY.md#玩家偏好和动态提示)。预览没有实体输入或玩家档案，不显示操作设置。动作名称由游戏决定，例如地图需要实现镜头切换才会响应 `view`。第三方插件中的操作说明应使用有缺省值的文本变量。

## 控制动效和闪烁

在标题页或主菜单的「设置」里按上下键移动到第二页，也可以点右下角的翻页箭头。左右切换「系统」「减少」「标准」，确认键循环切换。两项单独保存。没有系统偏好接口时「系统」使用标准效果。浏览器提供 `prefers-reduced-motion` 时，两项的「系统」都会跟随它。

- **动效**　静止封面和文字晃动，收小受击位移与粒子运动，减弱默认战斗背景、选敌标记与过场。地图移动、攻击节拍、弹道和战场转动仍按相同逻辑运行。
- **闪烁**　把敌人受击和灵魂无敌期间的快速闪动改为稳定显示，去掉擦弹心形外沿的白闪。警告仍有颜色、虚线或符号。命中、擦弹、无敌与 TP 规则不变。

游戏偏好和进度分开保管。旧版偏好缺少新字段时采用系统设置。连接 `StoryProfile` 的各游戏模式共享视觉选择。清除站点数据或换设备后需重新选择。没有使用标题页时，可由宿主直接调用 `profile.visual('motion', 'reduced')` 或在作用域内用 `useVisuals` 绑定自己的设置。

```ts
import { styles, visualEffects, type VisualPreferences, useVisuals } from 'project-ultra/player'
import type { GameScope } from 'project-ultra'

export function quietScene(scope: GameScope, prefs: VisualPreferences) {
  // 没有 StoryProfile 的宿主可以维护这一份对象。
  const release = useVisuals(scope, prefs)
  const stop = styles.visuals.patch(scope, (v, { area }) =>
    area === 'text' ? { ...v, reduceMotion: true } : v,
  )
  return {
    // 一组弹幕绘制前读取一次，避免逐弹查找。
    arena: () => visualEffects(scope.events, 'arena'),
    close() {
      stop()
      release()
    },
  }
}
```

样式可以按 `title`、`text`、`battle`、`arena`、`world` 或 `interface` 进一步收敛动效。插件也可从 `pluginKit()` 获取 `visualEffects`。引擎不会在合成后分析或过滤画面。自定义画笔、视频、图集帧、作者编写的镜头和插件都需要逐项适配。上线前应检查高亮、反差、面积和连续闪动，并用目标设备复测。减少效果无法保证作品适合所有光敏感玩家。

## 给标题页添自己的分支

下面的代码放进工程，作为普通插件注册到 `Project.plugins`。打开设置可以选标题高亮色。按 Z 或左右调整。页面再次出现时由插件重新提供当前值，卸载插件会一并撤去菜单和样式。此例只在当前实例保留偏好。

```ts
import type { Plugin } from 'project-ultra'
import { styles, titlePages } from 'project-ultra/player'

export const torch: Plugin = {
  id: 'pier/torch', api: 1,
  setup(api) {
    let i = 0
    const colors = ['#ffd288', '#9afceb', '#f4b6fc']
    api.game.panels.patch((base, { page }) => {
      if (page !== titlePages.options) return base
      return {
        ...base,
        items: [...base.items, {
          key: 'torch', label: '灯色', meta: String(i + 1),
          adjustable: true,
          accept({ step = 1 }) {
            i = (i + step + colors.length) % colors.length
          },
        }],
      }
    }, api)
    styles.title.patch(api, layout => ({
      ...layout, style: { ...layout.style, accent: colors[i] },
    }))
  },
}
```

`game.panels.patch` 也能插入、删掉或重排一行。返回新的数组，保持键唯一。求值可能发生在绘制、输入和最后一次确认时，发物品、写进度或切换镜头放在 `accept` 或事件处理里。

| 需要的行为 | 使用的接口 |
| --- | --- |
| 从任意现有入口打开新页面 | 在 `accept(nav)` 里调用 `nav.open('user:gallery', 'print')`，给新页提供 `title` 和 `items`。`nav.back()` 恢复父页，`nav.close()` 关闭整组 |
| 监听或拦截 | `panel:open`、`panel:focus`、`panel:before`、`panel:after`、`panel:close`。在 `before` 中用 `event.cancel()`。键丢失、行变成禁用或调节能力撤销时，不执行替代项 |
| 自制列表 | `PanelStack` 提供无 DOM 的导航。`move` 循环，`seek(-1)` 直接去末行。作用域销毁后导航失效。`view()` 不确认操作。嵌套上限 64 层 |
| 改图、行或整页 | `layers.titleArt`、`layers.titleRow`、`layers.title`。用 `styles.title` 同时修改文字和命中矩形。只替换画笔时保持原来的点击区域 |
| 自建宿主 | `StoryProfile.connect(player.extensions)`，随后 `titleScreen(player, options)`。`mode` 可选 `start`、`menu`、`load`。用 `titlePanel(player.activity)` 更新辅助文字。预览用独立游戏上的 `titlePreview`，结束后调用 `dispose()` |
| 自己接文件服务 | `writeSaveFile(game, slot?)` 和 `readSaveFile(game, text)`。后者在 `state === 'ready'` 时提供只读摘要和 `load(player)`。用 `checkpoint:transfer` 按 `import` 或 `export` 拦截。已换场的预览需重选文件 |

[最小模板](../starter/src/project.ts)里将 `opening` 从 `undefined` 改成 `{ slots: 3, style: { side: 'left' } }` 即可打开标题页。对照[浏览器连接](../starter/src/front.ts)、[文件窗口](../starter/src/transfer.ts)和[自定义页面](../src/engine/panel-stack.ts)继续改。

## 把自己的弹幕做成练习室

[下载独立脚本](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.20.1/ProjectUltra-v0.20.1-rehearsal.mjs)或在创作套件里打开 `Plugins/rehearsal.mjs`。读过代码并确认可分发后，在创作页「导出」里选中该文件，下载单页并打开。普通版《少了一寸的影子》没有启用此脚本。

![第一组四张弹谱在同一页，当前正在选扣子排成行](images/stitch-practice.png)

1. 在标题页或游戏中的背包找到「弹幕练习室」。目录来自各场遭遇的标准波次和额外情境，允许选到尚未遇见的攻击。想避免剧透，可在[脚本](../addons/rehearsal.mjs)的 `exercises` 里按自己的进度条件筛选，再排一次编号。也可把入口放到通关后。
2. 在「弹幕」里给每张谱写「本波名称」。切换语言可分别改名。留空时显示弹幕组名称。作者分享整波文件时会带上全部已写的波名，单独分享轨道时不会。玩家版只保留已发行语言。
3. 选「扣子排成行」，用左右或 Z 选择 0.5、0.75、1 或 1.25 倍速。打完按 X 看回放，按 Z 从当前帧开始接手。按 C 回到选谱页，X 回上一级。手机可用游戏底部的方向键和 C、X、Z。

![按钮擦过红心，回放时按 Z 接手](images/stitch-replay.png)

练习按 60 Hz 输入录制，每个物理步仍按原时长计算。慢速只减少单位真实时间内处理的步数。练习脚本使用 `WaveRun` 单独建场，在运行时加载的扩展只会在该工程显式传入或作为项目插件时参与演练。每个剧情实例保留最近十二个不同条目的末次完成记录，退出途中保留上一份。记录只用内存，重开、卸载和关闭页面会释放。要保留录像文件、逐帧审看或把无伤路线发给朋友，用[创作页试跑](MAKER.md)。

插件通过 `user:rehearsal` 报告 `start`、`takeover`、`finish`，目标是遭遇编号，数据含选中的波次、速度、帧数、回放标志和受击、擦弹、TP 等摘要。可以在 `activity:before` 按 `rehearsal` 阻止进入。要改键位、评分、排行或视觉风格，直接改插件。练习结果默认不发道具，不改变剧情队伍，也不联网。
