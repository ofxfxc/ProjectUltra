# 第四课 · 寄给长大的我

[直接试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.11.0/ProjectUltra-v0.11.0-ReturnPost.html) · [打开一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.11.0/ProjectUltra-v0.11.0-maker.html) · [下载 TypeScript 工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.11.0/ProjectUltra-v0.11.0-ReturnPost.zip) · [Tiled 地图](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.11.0/ProjectUltra-v0.11.0-ReturnPost-Tiled.zip) · [信使图集](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.11.0/ProjectUltra-v0.11.0-Iris.zip) · [角色与事件手册](ART.md)

去年，澜还差一点就够高了。今年，夜班信使愿意把那封信交给澜吗？

![夜里的邮局。左边是自行车和存档灯，右边是刻度牌和邮筒](images/post-initial.png)

## 第一次去邮局

1. 方向键移动，Z 交谈，X 快进或取消。先去左下角的灯存档，再看右边那块刻度牌。
2. 向上找鸢尾，选「今年我来签收」。选一次「攻击」。光标停在信使身上时，等她举起信封，听见高钟，按 X 退回。**不要确认攻击。**
3. 澜选「行动 → 画条小鱼」，小烬选「防御」。读完台词，按住 Z 发光。下一轮澜选「行动 → 签上名字」，小烬选「饶恕」。
4. 回到广场，读右侧的红邮筒。最后去按左边的车铃。

| 攻击选敌时还可以回头 | 认出了小时候的记号 |
| --- | --- |
| ![鸢尾拿起信封，下面是独立的体力与饶恕条](images/post-target.png) | ![鸢尾认出澜，气泡指向说话者](images/post-speech.png) |

## 让人来得及看清信封

从一幕剧场的「剧本」里拆开这部作品。临时副本有自己的历史。点「角色与图集」，使用位置选夜班信使的战斗角色，进入「事件反应」。选「攻击选敌」，播放标签为 `guard`。

![帧标记 address 同时连接高钟和 F，移开目标会中止动作](images/post-panel.png)

- 点「编辑帧标记」，把原始帧 2 的时长从 125 改到 750 毫秒。按「应用并返回」。保持第 3 帧的 `address` 不变。
- 先选「从头试玩」，攻击选敌后稍等半秒就取消。第二次等到高钟响再取消。对比她的台词和获胜后的邮筒。
- 想让信封多停一会儿，改第 3 帧的时长。铃声发生在**进入**第 3 帧的那一刻，只有前面两帧的总时长能推迟它。编辑时用暂停、单步和进度条看姿势，试听事件要进入试玩。
- 把「提前中止条件」改成「不中止」，立刻返回并停在指令栏等一秒。只要还没有另一段动作接管这里，信使就能把这一封信举完。
- 喜欢这一版时点「下载草稿」。返回原稿或关闭页面前先保存副本。

## 自己拆开线路

地图和战斗可以共用一个约定。例如 F 表示看清地址。这里没有「读到信件」专用引擎指令。

| 起因 | 中间发生什么 | 结果 |
| --- | --- | --- |
| 走进广场 | 地图上的鸢尾展开信纸，`unfold` 接通 A | 邮局窗前的灯亮起 |
| 调查自行车 | 车铃动作进入 `ding`，接通 B | 车旁长花。只要没触发优先级更高的回答，信使认得刚才的铃声 |
| 打开攻击选敌 | `targetAttack` 启动 `guard`。`address` 发出高钟和 `switch/F/on` | 本场战斗记住 F。此时移开目标只中止余下动作 |
| 画鱼且 F 已接通 | 敌人的第 2 条选招规则生效 | 她认出了澜，进入光照弹幕 |
| 实际打伤信使 | 第 1 条规则优先级更高 | 她会去找邮票，改用冲刺弹幕 |
| 带着 F 回到地图 | 剧情胜利才把战斗中改变过的开关写回 | 红邮筒从提示变为信件，地面有一排灯 |
| 饶恕后走到左上角 | 包裹已出现，调查它 | 茶落在附近能走到的地方，还得自己去捡 |

拿「选敌停留」和「是否受伤」做两个独立选择。开战前的车铃、最终怎样结束战斗，又是另外两个条件。单独试战、重试、失败和逃走均不把这场战斗的临时开关写给地图。

![光照弹幕。按住 Z 发光，X 精确移动](images/post-wave.png)

## 给信使加一个招呼

可选的[问候插件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.11.0/ProjectUltra-v0.11.0-salute.mjs)是单文件 ES 模块。先[查看源码](../addons/salute.mjs)。在一幕剧场里打开本作的副本，从「导出」添加这份可信的插件，导出 HTML 并打开。向上走一小步，停一停，先别按 Z。走远再回来试试。插件在导出的游戏里执行，编辑器内的试玩不会执行附件。重新导入一份 HTML 也不会自动加载里面的脚本。

只要地图角色的图集含 `greet` 标签，或别名表指定了 `greet`，这份插件也能用于自己的角色。鸢尾把它映射到 `victory`。作者还能监听 `user:salute` 改选别的片段，或在紧急场景用 `cancel()` 取消。看[插件与作用域](PLUGINS.md)了解卸载行为。

## English · To Me, All Grown Up

Walk north and speak to Iris. Choose Attack once, wait for the bell on the target screen, then press X. Choose Act → Draw a fish and have Ember defend. Hold Z during the light wave. On the next turn sign your name and have Ember spare the courier. Read the red postbox on the right, then ring the bicycle bell.

In Pocket Stage, open a copy of this story. Choose Characters & sprites → Events → Aim attack. Select `guard`, then Edit cues. Change source frame 2 to 750 ms. The two outputs on frame 3 fire as soon as the animation reaches `address`. Compare backing out before and after the bell. Apply & return and save the draft before closing.

## 日本語 · おとなのぼくへ

北にいるアイリスに話しかけます。攻撃を選んで、相手を選ぶ画面でベルが鳴ったら X で戻ります。「魚をかく」を選び、エンは防御。光の弾幕では Z を押し続けます。次のターンで「名前を書く」を選び、エンは相手を逃がします。右の赤いポストで手紙を読んでから、左の自転車のベルを鳴らしてみてください。

ひと幕シアターでこの作品のコピーを開き、「キャラと画像 → イベント → 攻撃対象を選ぶ」に進みます。`guard` の「合図を編集」で、元のコマ 2 を 750 ミリ秒に変更。3 コマ目の `address` に入った瞬間にベルが鳴ります。その前と後で X を押し、結果を比べてください。「適用して戻る」を押し、閉じる前に下書きを保存します。
