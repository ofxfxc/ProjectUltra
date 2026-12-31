# 把地图的灯串带进战斗

《鲸灯夜市》的摊主还在，摊位前就亮着灯。等鼓手离场，灯串暗下去。这里用编队里的一层原画和两条条件完成，不需要改战斗代码。

![同一个编队里的三张画片。迎客灯同时观察鼓手和剧情开关](images/scene-stack.png)

## 复现这张画面

在「剧本」打开《鲸灯夜市》副本。进入「战斗 → 角色与行动 → 出场名单与战后结算」，选「两枚章」，再点「战斗布景」。空白剧本先加图集，再点「编辑出场名单」。

依次从预览下的图集列表里选一项，点「加一层」。图层由后向前排列。下面的坐标是画面中心点，单位是游戏逻辑像素。没列出的属性沿用默认值。

| 图集编号 | 中心 X、Y | 缩放 | 横移 | 强度 | 平铺与混合 |
| --- | --- | --- | --- | --- | --- |
| `evening` | 384、216 | 200% | 0 | 56% | 单张，正常 |
| `veils` | 384、80 | 200% | −23 px/s | 100% | 横向，滤色 |
| `garlands` | 384、55 | 200% | 0 | 100% | 横向，滤色 |

选中最后一层，选择「选择目标」阶段，未满足强度填 15%。加两个条件，要求第二名对手仍在场且通道 B 打开。试映下拉框可以让选中层按成立或不成立时的强度显示。选择开局状态会恢复实际的首回合读数。去掉通道条件即可让灯光只关心角色和战斗阶段。

- 拖动画面移动当前层，按方向键微调。按住 Shift 每次移动 10 px。整笔拖动可以一次撤销。
- 关闭「显示角色」只看上方 768 × 272 的背景。启用后查看完整战斗 UI，检查头像、气泡和读数对比度。
- 如果只想保留原有的黑底网格，移除所有层再应用。想把网格叠到灯串上方，可把「原有背景」改成「盖在上面」。
- 「应用布景」一次写入当前场次。独看、试映、时间游标、选择位置都不写入。临时副本仍要导出 JSON 或另存。
- 信号表可以跳回对应图层。要移除仍受观察的敌人，先解除条件。要删除原画或裁片，先在引用它的层换图或移除该层。

## 用 TypeScript 接管选中的一层

下面的插件只接管灯串。在躲弹时，灯串以低亮度缓慢漂动。其他时候沿用制作页的强度与运动条件。传入的 `time` 以秒表示。画笔只读状态，游戏事件写在事件监听器里。

```ts
import type { Encounter } from 'project-ultra'
import { drawBackdrop, layers } from 'project-ultra/player'

export function hangingLights(battle: Encounter) {
  return layers.backdrop.wrap(battle.scope, (view, next) => {
    if (view.source !== 'garlands' || view.battle.stage !== 'wave') return next()
    drawBackdrop(view.c, view.asset, {
      ...view.style,
      vx: -12,
      opacity: (view.style.opacity ?? 1) * 0.4,
    }, view.time)
  })
}
```

每层有可靠的 `id`。同一张图用两次时，按 `view.id` 区分。要整体更换背景可用 `layers.background`，直接调用 `drawBackdrop` 也能在地图、标题或过场绘制动画。TS 接口用倍率和零到一的透明度，制作页的缩放、帧速与强度采用百分数。旋转角和角速度都按度计。速度沿屏幕坐标，正值向右、向下。平铺用未裁切帧的尺寸，透明边裁掉后间距保持不变。

## English

Open a copy of Whalelight Fair. Go to Battle → Enemy & acts → Encounters & rewards → Battle backdrop. Add the three layers from the table, select the last layer and choose a battle phase. Use the two preview overrides to check both opacity levels, then apply. The playhead, solo switch and preview overrides stay in the editor.

## 日本語

夜市のコピーで「戦闘 → 敵と行動 → 出場メンバーと戦闘結果 → 戦闘の背景」を開きます。表の順に三層を追加し、最後の層の表示タイミングと条件を選びます。成立時・不成立時を切り替えて不透明度を確認し、「背景を適用」を押します。試映の設定は作品に入りません。
