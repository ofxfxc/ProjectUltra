# 第六课 · 海底气象台

[接电话](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-WeatherBelow.html) · [一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-maker.html) · [TypeScript 工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-WeatherBelow.zip) · [原画与动作](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-Weather.zip) · [四张 Tiled 地图](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-WeatherBelow-Tiled.zip)

一把晾在屋顶的小红伞打了电话。她想请气象台明早下五分钟的雨。

![两个时钟下面，一只螃蟹背着话筒在值班](images/weather-desk.png)

## 先走一遍

1. 在值班蟹面前按 Z，选「我来接你」。往右出门。观测廊有个保温桶，拿完茶记得去捡杯子。在水压表旁踩亮踏板，等桥升起。桥那头有一盏存档灯。
2. 在放球台找纸雨燕，选「请给我们五分钟雨」。澜用「行动 → 纸雨燕 → 画一朵云」，让小烬防御。下一轮选「学雨声」，小烬饶恕。雨燕听到的承诺取决于你刚才怎么接电话。
3. 继续向右走到旧晒衣场。和小红伞说话，选「一起回气象台」。试着转身，再往左走过三扇门。回到电话旁按 Z。
4. 想看看另一份天气预报，可以在存档灯处存好，重新读档后改用攻击。留意菜单顺序、放球台上留下的东西和回程的声音。

| 打开攻击，再按 X 返回 | 电话里的承诺被记住了 |
| --- | --- |
| ![选敌时的状态栏](images/weather-target.png) | ![纸雨燕回应那句我来接你](images/weather-reply1.png) |

## 把雨伞交给另一个人

打开一幕剧场，在「剧本」中找到《海底气象台》，点击「拆开范例」。这样得到一份独立的临时副本。关闭网页前记得下载草稿。

1. 「地图 → 当前地图」切到「旧晒衣场」，选「物件」。列表中有两把同名的伞，选第 3 件，确认用途是「静态物件」。
2. 点亮取景条件 D 和 E。把「挂到对象上」由领队改成同伴。左右偏移填 12，上下偏移填 −24，旋转填 −16，勾上「随朝向翻转」和「跨房间跟随」。也可以直接在画面上拖动伞。
3. 点「按条件试玩」，走到左门。穿过去再折返。试试取消「跨房间跟随」后重复这一步。用「从头试玩」检查玩家是否还要去晒衣场接伞。

![改成同伴撑伞，画面同时显示挂靠关系和当前开关](images/weather-pin.png)

这项改动不需要重画队员。D 关闭时，地面上是能交谈的 `prop-red`。选「一起回气象台」写入 D，原位置留下电话线，`prop-carry` 出现在角色身边。E 决定它用撑开或收起的动作。固定物件也能作宿主，挂在固定物件上的装饰留在那间房。不能把有碰撞的物件挂在移动角色身上。

## 让电话决定另一扇门

在「夜间值班室 → 物件」选值班蟹，打开「编排多句与选项」。找到「我来接你」和「怎么去晒衣场？」所在行。只有第一个选项接通 H，后面那句「东门给你们开了」会接通 A。

- 把第一项回复改成一句新的约定。切换译文，分别写入人名、台词和回答。点「应用到物件」。
- 选右门，把「通行条件」从 A 换成 H，保持「满足时放行」。在「门关着时的对白」写一句提示。从头试玩两次，分别选两种回答。
- 第二次会发现一道剧情死路。原来的接听行只在 A 关闭时出现。把门改回 A，或者给值班蟹加一行补救对白，要求 A 接通且 H 关闭，让玩家再次答应并接通 H。至此再检查另一条路线。
- 点「查看落点」。试着挪动观测廊左门，上一间房的出口仍然指向它。落地位置按门的朝向和间距计算，遇到阻挡会试两侧、背后及地图出发点。没有安全位置就留在原房间。只有真的抵达后才会发出穿门信号。

地图册可以提示孤立房间、单向路和未连接的门。它检查连接方向。锁门条件、选项是否仍会出现、地面和碰撞能否通行，都要自己走一遍。

## 顺着八个开关找原因

| 开关 | 去哪里找 | 观察什么 |
| --- | --- | --- |
| A | 值班蟹最后一句 | 两种回答都能开东门 |
| B | 观测廊踏板与 B 层 | 桥面的图案、碰撞和门锁一起改变 |
| C | 保温桶的掉落 | 纸雨燕怕被热气打湿。优先级更高的规则可能先说话 |
| D | 小红伞的同行选项 | 地上的伞换成电话线，同行者手中出现伞 |
| E | 和平路线的晒衣场对白 | 开伞、音效和降雨同时发生 |
| F | 返回值班室后读到结尾 | 重复交谈不会再次播放结局 |
| G | 纸雨燕第一次回应攻击 | 招式被实际采用时翻转菜单、暂时禁用攻击，触发信号 |
| H | 接电话时的回答 | 纸雨燕的台词、下一轮的菜单动作和小红伞的招呼改变 |

「战斗」中还有擦弹次数、当前饶恕值和使用过的行动等条件。试着保留热茶，把「答应过她」那条的优先级移到热茶下方。两条都满足时，观察哪句先出现。战斗结算前的临时改动和胜利后的场景进度分开处理。

## 换掉回程的天气

在「地图册 → 天气与配乐」中找到条件 E。把雨换成雪，风速改成正数。先试用条件，再走一遍。每间房按列表从上往下检查，最后一条符合的环境生效。雨天回程经过多间房，每间的风量、密度、渐变和色调可以不同。到电话旁完成 F 后，值班室能从 E 的雨转为清晨。若战斗结果是 `quiet`，列表末尾的静音规则仍然优先。

![晒衣场的黄昏，伞跟着角色，地面只剩电话线](images/weather-take.png)

## 用 Tiled 改几间房

![Tiled 按门的方向排出的四层地图。黄色点是定位标记](images/weather-world.png)

解压地图包，用 Tiled 打开 `atlas.world`。先备份，再把 `pier.tmj` 的 `spawn` 移到 (350, 308)，把 `room-gallery.tmj` 的 `prop-west1` 移到 (100, 300)。标识在 `anchors` 层各点的 `key` 属性中。画面上的名称可以改，属性要保留。

保存两份 TMJ，在「地图 → 地面 → 用 Tiled 编辑 → 批量读入」中同时选中。回到原房间检查落点。点一次撤销，两张都还原。想练习查错，把第二个点移到 (136, 300)，压住观测廊出发点。导入会停下并指出房间、对象和冲突坐标。点「在原稿中定位」可以回到原来的门。[交换格式与限制](TILED.md#整本地图册)

## 从工程继续写

| 入口 | 适合改什么 |
| --- | --- |
| [地图配置](../src/maker/examples/depth-map.ts) · [电话](../src/maker/examples/depth-call.ts) · [屋顶](../src/maker/examples/depth-roof.ts) | 在仓库里修改示例的初稿。已导出的工程直接改 `src/draft.json` |
| [房间](../src/maker/project/atlas.ts) · [穿门](../src/maker/project/passage.ts) | 检查目标、寻找落点、拦截 `room:before`，区别门锁和移动失败 |
| [对白](../src/maker/project/conversation.ts) · [编队](../src/maker/project/ensemble.ts) | 把说话人、条件、选项、开关和战斗接到同一段故事 |
| [天气](../src/maker/project/climate.ts) · [挂件](../src/maker/project/attachments.ts) | 把条件翻译成环境变化。游戏读档后按进度重新建立随身物 |
| [动作分配](../src/maker/examples/depth-art.ts) · [战斗规则](../src/maker/examples/depth.ts) | 检查接电话的帧标记、开伞音效、选敌姿势、招式和提示 |
| [故事测试](../tests/maker-depth.test.mjs) · [多图回读测试](../tests/tiled-world.test.mjs) | 改完后回放两种结局，检查角色能否回家 |

## English

Pick up the phone and promise to meet the caller. Go right, raise the bridge, then meet Raincheck. Use **Draw a cloud** and defend. On the next turn choose **Hum like rain** and spare. Keep going right. Invite the umbrella to join you, then return to the phone.

Open **The Weather Below** in Pocket Stage. In the old drying yard, select the third prop and preview D and E. Attach the umbrella to your companion. Test crossing a door. In the night desk, check how A opens a door and H records a promise. In Tiled, edit points in `anchors` without changing their `key`. Import your modified TMJ files together. One undo restores them all.

## 日本語

電話に出て迎えに行くと約束します。右の観測回廊で橋をかけ、放球台でアメツバメに会います。最初のターンは一つ目の行動と防御。次は二つ目の行動と見逃すコマンドです。右の物干し場で傘を誘い、電話まで帰ってきてください。

ひと幕シアターで『海底気象台』を開きます。古い物干し場の三番目の小道具を選び、D と E をオンにして傘を仲間に持たせてみましょう。夜間当直室では A が東の扉を開き、H が約束を記録します。Tiled の `anchors` レイヤーでは `key` を変えずに位置を動かし、変更した TMJ をまとめて読み込みます。取り消しも一度でできます。
