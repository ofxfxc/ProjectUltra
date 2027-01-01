# 第五课 · 请把掌声分成两份

[开演](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.17.0/ProjectUltra-v0.17.0-ApplauseForTwo.html) · [一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.17.0/ProjectUltra-v0.17.0-maker.html) · [TypeScript 工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.17.0/ProjectUltra-v0.17.0-ApplauseForTwo.zip) · [两个人偶、舞台、座椅和检票匣](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.17.0/ProjectUltra-v0.17.0-Theatre.zip) · [Tiled 地板](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.17.0/ProjectUltra-v0.17.0-ApplauseForTwo-Tiled.zip)

三十年来，昼先生一直等弦小姐转完最后一圈。弦小姐呢？她想等他先放下指挥棒。

![入场时两位演员各站一边，舞台下面有一个检票匣](images/duet-hall.png)

## 两张前排的

1. 往上走到检票匣，按 Z 对话。选「要两张前排的」。想自己找线索，可以先看右边的节目单。左边有一盏存档灯。
2. 打开「攻击」，用上下键换人，注意两个人偶的反应。按 X 返回。澜选「行动 → 昼先生 → 跟节拍鼓掌」，小烬防御。听完两个人各自的话，躲开从两侧靠近的音符。
3. 澜选「行动 → 昼先生 → 喊他谢幕」，花掉 16 TP。让小烬本轮就饶恕昼先生。即使选令时还没满 100%，稍后按顺序结算也能赶上。
4. 剩下弦小姐一个人时，留意她往哪里看。按住 Z 应付新的谱面。照样用两轮请弦小姐谢幕。回到地图后，读读舞台右侧的赠票。

| 各说各的话 | 只剩一位演员 |
| --- | --- |
| ![浅紫色气泡靠近弦小姐，尾尖朝右](images/duet-speech.png) | ![先离场的是昼先生。另一位走到中间，选敌行里出现「等你鼓掌」](images/duet-solo.png) |

再开一局，换成先请弦小姐退场。或者听到「咔嗒」之前，先沿前排通道往左走，按下开场铃。下一次请检票匣开演，用 Z 射击，按住再松手可以蓄力。

## 一处改动，几种结果

在创作页的「剧本」里点《请把掌声分成两份》旁的「拆开范例」。这是临时副本。先按「下载草稿」保留一份。

- **先让两个人踩到同一拍。** 在「战斗」切到弦小姐，展开「编队与弹幕起点」，把 235 毫秒的延迟改成 0。选「试战斗」，两人防御，再试一次。想分别看两个来源，切到「轮流单独出手」。恢复「轮流领奏」就能在共享战场上同时发弹。
- **让一位演员等另一位。** 在弦小姐的「选招规则」里找到检查昼先生已被饶恕或安眠、发出 E 的那条。改下一回合旁白，给选敌行写一句「踮起脚尖」。这条规则只用一次。把条件从「任意」改成「全部」再试。一个演员这时只能以一种方式退场，两个结果不可能同时成立。
- **改成轮到她才动。** 在「结算顺序与 TP」里先看对手自己的疲惫阈值，再看整场的行动分批。让饶恕和行动都在第 0 批，澜先选饶恕，小烬再补满进度。接着把饶恕改到第 1 批，照原顺序再选一次。相同输入会得到不同结果。预支 TP 仍要满足新的执行顺序。
- **试试怎么站。** 在「外观 → 选敌」选弦小姐，展开「立绘站位与换位」。拖动立绘，调左侧留白，切换「只看这一位在场时」。再到「气泡」，检查同一句话在同台和独处时的尾尖、字号与换行。用单人设置换掉她的读数颜色，昼先生会继续使用公共主题。

![站位预览会标出正在编辑的人物。拖动改变位置，下方滑条只改变预览](images/duet-stage.png)

## 假如他没有走到观众席

以下内容会透露另一种结局。先按开场铃，连续两回合让两位队员都攻击昼先生。判定线和光带重合时按 Z。能打出足够伤害的话，第二次进选敌页时他已经疲惫。此时也可选安眠，留意 TP 和队员能用的法术。

| 重新选敌 | 下轮选令 |
| --- | --- |
| ![昼先生头顶出现 Z，列表里有当前生命比例、疲惫和在数拍子](images/duet-tired.png) | ![余下的一位收起笑容，攻击按钮被划掉，并出现封锁原因](images/duet-locked.png) |

如果昼先生战败，弦小姐会等那一拍。她的下一轮规则交换方向控制并封住攻击。左右键仍能选择其他指令。试试让两人都防御，等封锁解除。临时失去攻击不会删掉队伍的技能。

| 谁或什么发生变化 | 传递给谁 | 可以从哪里改 |
| --- | --- | --- |
| 开场铃打开 B，第一回合尚未结束 | 两位的开场招式，领奏者选择射击 | 地图物件、选招规则、弹幕 |
| 搭档被饶恕或安眠 | 留场者微笑、改变常态，出招后打开 E | 角色与图集的事件反应、选招规则 |
| 搭档战败或被冻结 | 留场者吃惊、独舞，出招后打开 G | 同一套输入和规则。冻结需要有相应能力的角色 |
| 战斗胜利 | 结算已发出的信号，分别决定地板、演员与票根 | 地图的条件图层、物件出现条件 |

E 和 G 记录演出经过。`safe` 和 `quiet` 表示整场结局。可以先让一人平安退场，再击败剩下的一人。回到地图，观众席还记得第一次掌声，但票根记下了另一个结局。

## 继续写代码

打开独立工程的 `src/draft.json`。在创作器打开同一个文件仍能改数据。手写的 TypeScript 请放在独立文件里，重新导出时单独保留。

| 入口 | 职责 |
| --- | --- |
| [ensemble.ts](../src/maker/project/ensemble.ts) | 每个角色独立选招。把实际采用的意图合在一个场地里 |
| [reactions.ts](../src/maker/project/reactions.ts) · [menu.ts](../src/maker/project/menu.ts) | 条件、出招、指令干扰与翻译键 |
| [circuit.ts](../src/maker/project/circuit.ts) · [battle-signals.ts](../src/maker/project/battle-signals.ts) | 把已发生的行动交给地图、动作与后续条件 |
| [performances.ts](../src/maker/project/performances.ts) · [notices.ts](../src/maker/project/notices.ts) | 身体动作与选敌文字可以独立替换 |
| [用例](../tests/maker-duet.test.mjs) | 两种离场顺序、混合结局、临时禁令、读档和三种语言 |

## 把画面和结算对上

先看一个人，再看同一件事怎样传给另一个人。下面的顺序可以直接在单页里重现。离线手册里点开文件名能看到带行号的源码。

| 操作 | 观察 | 源码入口 |
| --- | --- | --- |
| 在左侧敲铃再买票 | B 只改变开场。把第一轮的射击改掉，两个演员仍会向铃声鞠躬 | [开场铃](../src/maker/examples/duet-hall.ts) · [动作绑定](../src/maker/examples/duet-art.ts) · [个人选招](../src/maker/examples/duet.ts) |
| 两人都攻击昼先生 | 分开按两次确认。命中越准越容易让他疲惫。再次选敌，蓝色图标与状态短句来自两处 | [判定轨道](../src/engine/encounter/timing.ts) · [疲惫条件](../src/engine/combat/status.ts) · [状态短句](../src/maker/project/notices.ts) |
| 让他战败 | 弦小姐的下一招改写指令顺序、攻击可用性和锁定提示。各项可单独关闭 | [规则](../src/maker/examples/duet.ts) · [菜单合并](../src/maker/project/menu.ts) |
| 重新开始。澜鼓掌，小烬防御 | 16 TP 恰好够下一轮谢幕。两张谱面的弹体仍各自保留来源 | [防御结算](../src/engine/combat/execute.ts) · [合奏](../src/maker/project/ensemble.ts) |
| 同一轮请他谢幕并饶恕 | 用掉 16 TP，补完饶恕进度，再检查能否退场。可以试着交换角色的行动顺序 | [结算组](../src/maker/project/tuning.ts) · [两人的配合](../src/maker/project/ensemble.ts) |
| 陪弦小姐转圈，下一轮献花再饶恕 | 回到地图时能找到赠票。两件物品坐标相同，各自读取不同的结局标记 | [剧情入口](../src/maker/project/game.ts) · [舞台与票根](../src/maker/examples/duet-hall.ts) |

## Applause for Two

Walk up to the ticket machine and press Z. Pick the first option. Use the first ACT on a puppet and have your partner defend. Next turn use the second ACT on that same puppet and have your partner Spare them. Hold Z during the light wave. Repeat with the other puppet, then read the ticket near the stage. Try ringing the bell to the left before you enter.

Open the example in Pocket Stage. Under **Battle**, choose Miss Moon and set her delay to 0. Compare **Together**, **Take turns leading** and **One at a time**. In the appearance tab, drag a performer and compare the group and solo positions. The sample uses the same editable data as your own work.

## ふたりぶんの拍手

上のもぎり機に話しかけ、最初の選択肢を選びます。一人目の人形に一つ目の行動を使い、仲間は防御します。次のターンは同じ人形に二つ目の行動と見逃しを選びます。光の弾幕では Z を押し続けてください。もう一人にも同じ手順を繰り返し、舞台の右にあるチケットを読みます。次は開演前に左のベルを鳴らしてみましょう。

ひと幕シアターで作例を開き、夜の人形の攻撃を 235 ミリ秒から 0 ミリ秒の遅れに変更します。同時攻撃と交代攻撃を比べてください。外観の画面では人形をドラッグして、二人の時と一人の時の位置をそれぞれ確認できます。
