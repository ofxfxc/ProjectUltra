# 敌人气泡与场景对白

[创作手册](AUTHORING.md) · [可加载插件](PLUGINS.md) · [逐字演出](SCENES.md) · [语音](SOUND.md)

| 同一段话 · 默认章节外观 | 装入对讲机组件 |
| --- | --- |
| ![索影的青色细框和短尾尖，左边保留整列队伍](images/line-speech3.png) | ![替换为圆角切边、音量指示灯和插头尾尖](images/com-3.png) |

## 先在工作台试排

1. 打开 `index.html` 或发行版的 `-workshop.html`。按 F3，展开「敌人气泡设计」。指定一名敌人或全体敌人。选择器里的编号只用于区分同一场遭遇里的同名敌人。
2. 输入一段长短混合的对白。修改字号、行高、内边距、最大宽度、每页行数、尾尖长度、对齐和颜色。翻到最后一页，检查最后几个字。上下文已经手动断行时会保留原稿。
3. 勾选「在战斗里试用」。选一场战斗，全员防御，翻过战报。敌方发言时可继续调参数。先确认气泡朝向和实际占位，再在不同语言间切换。工作台提示文字和底色的对比度过低时，试试深色文字加亮底。
4. 「导出插件」生成一个可编辑的 `.mjs`，只记录目标和样式参数。用「还原」清除试用，再从「本地插件」加载这个文件验证。分享字体前先确认授权并随作品打包。这里仅保存字体名称，不会传出字体文件或预览台词。

![气泡设计面板。短句在句末断行](images/panel-zh.png)

## 为一句台词指定组件

`Speech.bubble` 选择 `Skin.bubbles.variants` 中的样式。合并顺序是基础样式、组件、按当前说话者解析的样式、插件覆盖层。安装时复用同一个 `BubbleTheme`，不同战斗和语言都可重新求值。

```ts
import type { Speech } from 'project-ultra'
import type { BubbleTheme } from 'project-ultra/player'

export const whisper: Speech = {
  text: '听见了吗？那是潮汐。', bubble: 'radio', voice: 2, speed: 23, hold: 1.6,
}

export const bubbles: BubbleTheme = {
  base: { size: 18, lineHeight: 22, rows: 3, maxWidth: 212 },
  variants: {
    radio: {
      background: '#10142b', border: '#77eadb', color: '#fffdeb',
      tail: 15, padding: 12, align: 'center', balance: true,
      draw(c, view) {
        view.drawBody()
        const { x, y, w } = view.body
        c.fillStyle = view.line.talking ? '#00ffc8' : '#22786b'
        c.fillRect(x + w - 10, y + 5, 5, 4)
        view.drawText()
      },
    },
  },
  resolve(battle, line) {
    if (battle.combat.enemies[line.source]?.tired) return { size: 16, offset: { y: 6 } }
  },
}
```

`drawBody()` 绘制壳与尾尖，`drawText()` 绘制本页已显示的字，`drawDefault()` 包含两者。可以只留 `drawText()`，自己画外壳，或利用 `view.letters`、`view.line`、`view.page` 重做全部内容。真正替换外框的文件见 [intercom.mjs](../addons/intercom.mjs)。拥有多个角色组件的例子见[夜间回线](../src/example/relay/art.ts)。

| 参数 | 含义 |
| --- | --- |
| `font`、`size`、`lineHeight` | 字体族、字号和行高。字体后接默认内嵌字库与系统字体。逻辑画布为 768 × 432 |
| `maxWidth` 与 `width` | 前者按最长一行收缩，后者指定固定宽度。尾尖另占空间。过大时被安全区约束 |
| `height`、`rows`、`padding` | 固定高度、每页行数上限与内边距。设置过大时先限制到可读范围，再分页 |
| `area`、`offset`、`tail` | 安全矩形、相对偏移与尾尖长度。默认避开队伍、下方菜单和说话者。自定义安全区后由作者检查遮挡 |
| `balance`、`align` | 手动换行固定位置。默认在各段内均衡行宽，限同一页内不超过六行、128 个字素的小段。跨页段落仍逐行填满。可关闭。对齐可选 `left`、`center`、`right` |

排版使用实际字体测量，尽量保留拉丁单词和中日标点组合。过长的单词按字素折行。按钮短标签使用 `fitLabel`，先缩小字号，仍放不下才省略。不要把整段译文塞进按钮，把解释放进提示或对白。

## 场景对白与触摸区域

`Skin.dialogue` 可使用样式或接受当前对白的函数。`portraitSize`、`nameSize`、`choiceSize` 和 `choicesPerRow` 分开处理头像、名字和选择项。默认布局把头像列一直保留到窗口底部。绘制器与触屏共用 `layout.buttons`，不会因为点击头像下方的空白选中选项。

```ts
import type { Plugin } from 'project-ultra'
import { styles } from 'project-ultra/player'

export const readable: Plugin = {
  id: 'reader/dialogue', api: 1,
  setup(api) {
    styles.dialogue.patch(api, base => ({
      ...base, size: 22, lineHeight: 28, nameSize: 17,
      portraitSize: 80, choiceSize: 19, choicesPerRow: 2,
    }))
  },
}
```

一幕剧场和 `createTheme()` 默认会避开队长、队友和发起对白的物件。《借一碗月亮》的路牌在南岸，窗口在上。过桥后碰到摊主，窗口自动移到下方。头像列的下方依然不会安放按钮。自定义主题时可从第二个参数读当前游戏。独立排版时这个参数可为空。传入 `dialogue: { avoid: [] }` 可关闭自动选边。

如果镜头会转动，可以用 `castAreas(world, project)` 把每个脚底坐标转换成**屏幕矩形**，镜头外的角色返回 `undefined`。将结果放进 `avoid`。排版会比较上下两种位置遮住的面积，同分时选上方。显式的 `bounds.y` 优先。地图脚本可以用 `world.interlocutor` 查找发起对话的物件，不必依赖翻译后的发言人名字。

```ts
import type { GameScope } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function protectParty(scope: GameScope) {
  styles.dialogue.patch(scope, (style, { game: { world } }) => ({
    ...style, bounds: { h: 146, ...style.bounds },
    avoid: [world.hero, ...world.followers].map(a =>
      ({ x: a.x - 24, y: a.y - 72, w: 48, h: 74 })),
  }))
}
```

这里假定场景与屏幕一一对应。相机滚动时先减去视口偏移，透视镜头使用 `Projection.project`。空的 `speaker` 或 `nameSize: 0` 会让出姓名行。默认分别均衡手动断行之间的短段，保留页界、原有行数与字素在原稿中的序号。需要逐行填满时可设 `balance: false`。

自制宿主使用 `prepareSpeech` 把页界交给打字机，绘制时调用 `balloon`。只绘制不推进逻辑。更换字库后调用 `invalidateBubble(context)` 和 `DialogueBox.invalidate()`，下一次布局会重新测量。标准播放器会响应浏览器的字体加载完成事件。

[测量与页界测试](../tests/bubbles.test.mjs) · [头像、触控与标签测试](../tests/typography.test.mjs) · [三种语言的换行测试](../tests/i18n.test.mjs)
