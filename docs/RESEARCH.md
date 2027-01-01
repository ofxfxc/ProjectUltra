# 从玩法观察到可改的规则

[折潮岬](TIDEFOLD.md) · [夜间回线](NIGHTLINE.md) · [战斗](BATTLE.md) · [地图](WORLD.md) · [事件](EVENTS.md) · [创作手册](AUTHORING.md)

做一场双人首领战时，可以先问三件事。如果同伴先退场，另一人还会照常出招吗？如果玩家先让它们冷静下来，谁会撤去菜单干扰？如果再回来，现场还能看出发生过什么吗？

这类设计常称为**系统驱动式游戏设计**（systemic game design）。把攻击、观察、关系、状态和物件各自写成规则，让它们在运行时互相影响。组合出现了作者没有逐条写好的解法时，称为**涌现式玩法**（emergent gameplay）。固定剧情仍可以精心排练。Juul 的 [The Open and the Closed](https://www.jesperjuul.net/text/openandtheclosed.html) 讨论了涌现和既定进程的混合。[MDA](https://users.cs.northwestern.edu/~hunicke/MDA.pdf) 给出了另一种检查方式，从规则，经由运行时行为，追到玩家实际感受到的节奏、压力或惊喜。

## 能从资料确认什么

章节范围参照[游戏官网](https://deltarune.com/)。下表的操作与数值来自社区整理，可能随版本、遭遇与路线变化。表中右列是 ProjectUltra 自己的实现和取舍。读到这里会看到少量机制剧透。

| 资料和观察                                                                                                                                                                               | 在这里怎么做                                                                                                                                                               | 验证                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [TP](https://deltarune.wiki/w/TP) 在左侧显示整数百分比。参考作品内部有 0 至 250 的刻度，防御与部分道具收入可以在当回合支出。                                                             | 战斗层使用 0 至 100 的整数百分比。弹幕层在同一波保留小数，攒满整点再发放。分别跟踪结算量、可用量、光标消费预览和屏幕上的尾迹。防御默认 16，邮航挑战改为 8。                                              | [读数与撤销](../tests/readout.test.mjs) · [画笔](../src/player/battle/gauge.ts)                                                      |
| [战斗与选敌](https://deltarune.wiki/w/Encounter) 中，可饶恕与疲惫能同时成立。攻击条允许多人同时确认。                                                                                    | 同一个目标行提供 HP、饶恕、星标、睡眠标志和临时效果。靶心、全队时序、逐人成绩和视觉方向可分开换。                                                                          | [选敌](../tests/targets.test.mjs) · [判定](../tests/strike-hooks.test.mjs)                                                           |
| [Undertale 的战斗](https://undertale.wiki/w/Encounter#MERCY)把 Flee 放在 MERCY 下。[Deltarune 的常规遭遇](https://deltarune.wiki/w/Encounter)没有通用逃跑按钮。                          | 《夜间回线》的「仁慈 → 逃跑」是作者定义的分支。打开父级时有机会撤去子项，动画读取按钮此刻的真实位置。                                                                      | [菜单树](../src/example/relay/encounter.ts) · [拦截演出](../src/example/relay/intercept.ts) · [操作测试](../tests/commands.test.mjs) |
| [第三章](https://deltarune.wiki/w/Chapter_3)在棋盘与短游戏间切换。[第二圣殿](https://deltarune.wiki/w/2nd_Sanctuary)中，其他地点的角色和雕像有对应关系。                                 | 活动栈允许临时接管输入、时钟和绘制。物件有独立身份和保存数据。队伍离开后再回来，场景可以按各个敌人的结果重建。                                                             | [校时](../src/example/tide/calibrate.ts) · [场景留物](../src/example/tide/remnants.ts) · [回访测试](../tests/tide-story.test.mjs)    |
| [花园](https://deltarune.wiki/w/Garden)和[平台移动](https://deltarune.wiki/w/Platforming)描述俯视探索转为横向跳台、离地宽限、按住时长与同伴动作。                                        | 将移动、相机和渲染分开。角色不换存档坐标，切换横版时可加重力和平台跟随。另有正交和透视投影、深度遮挡和拾取。这是本引擎额外提供的 3D 能力，资料没有说明原作的底层渲染方案。 | [镜头](CAMERA.md) · [移动测试](../tests/platforms.test.mjs) · [像素遮挡](../tests/pixels.test.mjs)                                   |
| [第五章的组合战](https://deltarune.wiki/w/Flowery)涉及分批加入的敌人、防御收入改变、冲刺、战场变化与特殊失败处理。                                                                       | 进出场、个体出招、合击、场地、操作模式和失败援助由独立接口管理。退件戳只在场时翻转判定条。                                                                                 | [阵容](../tests/lineup.test.mjs) · [形状](../tests/outline.test.mjs) · [干预](../tests/tide-stamp.test.mjs)                          |
| [宝箱](https://deltarune.wiki/w/Chest)可在满足条件后出现，背包装满时仍有后续机会。[存档点](https://deltarune.wiki/w/SAVE_Point)的回复有例外，[存档](https://deltarune.wiki/w/SAVE)分槽。 | 投放、拾取与入账可以分开。回复、存档点激活、选择槽位和实际写入可以分别配置和拦截。                                                                                         | [掉落](../tests/drop.test.mjs) · [拾取](../tests/loot.test.mjs) · [存档](../tests/save-point.test.mjs)                               |

### 为什么两个对手需要两份状态

[官方战斗说明](https://deltarune.com/cheatsheet/)区分攻击、行动、饶恕与安眠，也提到不同结果会在之后的场景产生影响。[遭遇机制](https://deltarune.wiki/w/Encounter)对伤害时机、疲惫、早期饶恕、黄星和蓝色标记有更细的描述。社区资料随版本更新，下面的数字是范例的设计值。

- [双人剧场](APPLAUSE.md)只在这部作品里设置提前饶恕加 10%、两个行动分别增加互补进度。由各自的 `Enemy` 决定接受条件和拒绝反应。作者还可以独立指定疲惫阈值。
- 一人离场后，另一个人的选招能区分饶恕、安眠、战败和冻结。两个独立来源共享一颗心和一个战场，发射方向、起拍、子弹和伤害归属分别保留。[编队测试](../tests/ensemble.test.mjs)
- 结局和路径分别保存。战后读取谁实际出了什么招、触发了哪些信号。范围更大的招募、关系或声望系统由作品定义。[混合结局和读档](../tests/maker-duet.test.mjs)

### 同一条行动为什么要检查两次

[团队行动](https://deltarune.wiki/w/ACT)会占用同伴的回合。[查看](https://deltarune.wiki/w/Check)只需要展示某一位对手的情报。[安抚](https://deltarune.wiki/w/Pacify)还要看目标是否疲惫、施法者与可用 TP。选令时看过的条件会在其他人行动后改变。这里分开处理预览、预约和执行三个时刻。预览可以告诉玩家缺谁，预约时保留反悔需要的余额，执行时重新读取对象。见[行动条件](../src/engine/combat.ts)和[从菜单到执行](BATTLE.md)。

[疲惫和清醒会改变弹幕配合](https://deltarune.wiki/w/Mizzle)。一个总的「能不能攻击」开关无法表达这种组合。让敌人分别决定疲惫、暂停、可饶恕、可安抚和本轮意图，把当前状态交给队伍组合器。队友离场后仍能根据它的结局改写下一次的独奏。创作页用[选招规则](../src/maker/project/tactics.ts)描述常用条件，程序可直接读取其他对象。

## 四份代码的阅读位置

以下是用于查阅结构的版本与文件位置，保留提交号便于复核。参考仓库不参与安装、构建和发行。项目中的剧情、人物、像素画、音色和音乐另行创作。公开可见的代码、代码的许可证与其中每份素材的再分发权需要分别判断。自备素材时请一并保留授权说明。

| 仓库与提交                                        | 查阅位置                                                                                                                                                                                                                                                                                                                                                                   | 关注的区别                                                                                                                   |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `ThatsYar/Deltarune-Source-Code` · `1ae7964`      | `Scripts/Gml/gml_Object_obj_tensionbar_Draw_0.gml`、`gml_Object_obj_battlecontroller_Draw_0.gml`                                                                                                                                                                                                                                                                           | 观察画面滞后于实际数值、目标名称状态和数字取整。独立实现里把读数快照与画布分开。                                             |
| `DanOlson/deltarune-engine` · `ea3e138`           | `objects/ui/Step_0.gml`、`Draw_0.gml`、`objects/soul_graze/Step_0.gml`                                                                                                                                                                                                                                                                                                     | 比较 TP 更新、叠层绘制与擦弹去重。把「是否擦过」「能否再次获得收益」「显示多长时间」分开。                                   |
| `Animeliqite/DELTARUNE-Battle-Engine` · `cd511b6` | `objects/ui/Step_0.gml`、`Draw_0.gml`、`objects/soul/Step_0.gml`                                                                                                                                                                                                                                                                                                           | 与上一项目有相似的绘制结构，不能当作两份独立的规则证据。帧步长和输入回调分开测试。                                           |
| `KristalTeam/Kristal` · `1331666`                 | [战斗 UI](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/battle/ui/battleui.lua)、[TP](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/battle/ui/tensionbar.lua)、`battle/bullet.lua`、`battle/enemybattler.lua`、`world/follower.lua`、`world/chaserenemy.lua` | 参考按实例分工、标志同时显示、擦弹与命中分流、受击生命周期、跟随历史和巡逻切换。这里由插件作用域、组件画笔和独立时间轴组合。 |

### 低血量要给哪些数字变色

[队员读数](https://github.com/KristalTeam/Kristal/blob/1331666/src/engine/game/battle/ui/actionboxdisplay.lua)把当前生命、上限与槽长分别处理，[选择框](https://github.com/KristalTeam/Kristal/blob/1331666/src/engine/game/battle/ui/actionbox.lua)还会随选令状态移动。这样玩家可以同时看出队伍轮到谁、伤得有多重和大约还能挨几次攻击。这里把头像与生命文字排进互不重叠的区域。队员变多时留住每个当前值，护盾在条的上沿独立显示，数字读取正在播放的那一击。临时效果在回合结算完成后可能看起来相互抵消，因此逐击保留前后两份读数。见[实际布局与时序](BATTLE.md#给一名队员换生命条)。

### 一个标记为什么要量两次范围

两份 GameMaker 战斗引擎的 `objects/ui/Draw_0.gml` 都把血条、斜线和数字分开画，一个按全局变量取值，另一个分别取各个角色的值。原始脚本的 TP 显示还区分了当前数值、追赶中的数值和待使用量。Kristal 的 `battleui.lua` 里，疲惫与饶恕可同时成立，图标位置跟着名字长度走。由此可以把**真实读数、状态、绘制和点击**拆开。战斗读数改变时通知一次，字形、指示器和色条则能重画多次。

[选敌标记](BATTLE.md)会先量立绘的稳定占区，再量指示器整个摆动周期占用的空间。只看当前帧，边缘的指示器会反复跳边。把头部留白算成固定值，高帽和大翅膀又容易被遮住。现在导入的角色按图集、锚点和缩放取样，手绘角色也能直接提交自己的占区。

### 巡逻被打断之后

Kristal 的 [Character](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/world/character.lua) 可以转向、走到目标或走路径。[ChaserEnemy](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/world/chaserenemy.lua) 区分警觉、追逐、平时走动和返回路径。创作时还得知道「刚才在哪儿停的」和「哪个动作已经发生过」。这里每个角色分别保存路点索引、剩余停留时间、方向和追击记忆。路点与动画标记都带对象身份。可以用[船梯交班](ACTORS.md)检查追击、换场和读档有没有跳过或重复发出信号。

### 一颗子弹能触发多少件事

`Deltarune-Source-Code` 的 `obj_dbulletcontroller` 按攻击 ID 调度。`scr_bullet_create` 和 `scr_bullet_inherit` 让弹体沿用伤害、擦弹等参数。`scr_monsterattackidcount` 会统计某个攻击 ID 对应的敌人。DanOlson 和 Animeliqite 的 `objects/attack_parent/Step_0.gml` 把接触、音效、表现和退场放在父对象里。Kristal 的 [Wave](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/battle/wave.lua) 有攻击者查询、生成弹体与战斗框操作，[Bullet](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/battle/bullet.lua) 能决定目标和擦弹回报。

ProjectUltra 把一次攻击的来源、接触、表现分成三件事。即使两名敌人选了同一张谱，也能各自倒计时和抽签。母弹上的一次接触可以同时令子弹分裂、发送剧情标记、改变边界。画笔只有外观职责，换掉图案不改变已录制的按键。对照[时钟](../src/chart/clock.ts)、[轨道执行](../src/chart/runtime.ts)和[弹体造型测试](../tests/chart-image.test.mjs)。

[BulletML 的 fireRef 和 actionRef](https://www.asahi-net.or.jp/~cs8k-cyu/bulletml/bulletml_ref_e.html) 展示了复用动作的做法。[Godot 方法轨](https://docs.godotengine.org/en/stable/tutorials/animation/animation_track_types.html)通过动画时间点触发函数。[Phaser 时钟](https://docs.phaser.io/phaser/concepts/time)让暂停和速度跟随场景。这里用独立的模拟步执行引信和事件。拖动预览会从同样的输入重新算到指定时刻，试听和剧情提交分开处理。[照着编一发烟花](PATTERNS.md)可以观察定时、擦弹和击破三种来源。

### 为什么捡得到、拿得出和能使用要分开

[背包资料](https://deltarune.wiki/w/Inventory)和[合成条件](https://deltarune.wiki/w/Fusion)给了一个有用的反例。玩家拥有某件物品，但它现在不在可交付的位置。程序需要先判断这项服务实际能拿到什么。四份代码有不同的适用范围。

| 复核位置 | 可以观察到什么 | 在这里怎样试 |
| --- | --- | --- |
| `Deltarune-Source-Code` 的 `scr_itemget`、`scr_itemget_anytype`、`scr_itemcheck_inventory_and_pocket` | 获得、归类和跨位置查询是不同步骤。第一次放不下时还有另一处可试 | 保留一格寄存空间，随身栏塞满再去买一件东西。读 [stock](../src/engine/stock.ts) 的 `plan`，对照[自动转存与拒绝](../tests/inventory-storage.test.mjs) |
| Kristal 的 [Inventory](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/common/inventory.lua) 和 [Shop](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/shop.lua) | 是否允许换储位、购买确认、卖出和话题替换有各自的入口。`registerTalkAfter` 把后续话题接到记录上 | 让玩家只读半段就退出，再回来读完。比较两次配方栏的差别，见[店主测试](../tests/storefront.test.mjs) |
| `deltarune-engine` 和 `DELTARUNE-Battle-Engine` 的 `objects/ui/Draw_0.gml`、`objects/soul_graze/Step_0.gml` | 这两个项目提供了局部战斗行为的对照。两处擦弹都先查子弹的 `grazed` 再给 2 点 TP，同一次贴近不能逐帧重复加分。不能从这段逻辑推算地图物品容量与合成方式 | 比较第一次擦过、停留、离开再接近和更换弹体。这里让装备改变收益，弹体自己保留接触记录，见[擦弹](BATTLE.md#擦弹与暗战) |

[商店资料](https://deltarune.wiki/w/Shop)还展示了对话、买卖和不同分类的选项。这里把这些选项写成行和页面。客人可能只听一段话就走，也可能在付款前听见警报。因此，货架上有没有这行、今天能否交易和交易是否成功必须分别记录。回调中途改变价格时，陈旧的确认不能按新价扣钱。一个故事可以让多处柜台共享限额，另一个则可以让每座城单独记账。

实际例子见[第十一课](STITCH.md)。玩家的红线、已读话题、做好活扣、当前佩戴、修好断桥和战斗中的行动分别保存。把活扣卸下不会让桥断掉。挑选材料时通过[整笔交换](../src/engine/exchange.ts)做试算。把原料放进寄存箱后，它仍计入拥有量，默认的加工服务只消耗随身原料。[材料测试](../tests/trade-materials.test.mjs)还检查了把它当药用的请求会被拒绝。

### 镜头为什么能开一座桥

四个参考工程把镜头挂在不同的层级。`Deltarune-Source-Code` 的 `obj_camera_area` 和 `obj_camera_advanced` 由区域与相机对象配合。DanOlson 和 Animeliqite 两个工程的 `objects/camera/Step_0.gml` 分轴更新震幅和间隔，这一段相同。Kristal 的 [CameraTarget](https://github.com/KristalTeam/Kristal/blob/1331666497181d649818e481496c97c43fc9aab5/src/engine/game/world/events/cameratarget.lua) 处理进入和离开，运动交给相机。这里将目标选择、跟拍、取景、投影和触发分开。要换一段跟拍，只动一项配置。要让到位触发条件，只检查当前机位与转场状态。

- [Godot Camera2D](https://docs.godotengine.org/en/stable/classes/class_camera2d.html) 和 [Phaser Cameras](https://docs.phaser.io/phaser/concepts/cameras) 区分跟随余量、相机边界与平滑。这里的半衰期按模拟时间计算。暂停、读档和更换目标都要检查焦点。
- [正交](https://threejs.org/docs/pages/OrthographicCamera.html)与[透视](https://threejs.org/docs/pages/PerspectiveCamera.html)的关键区别是物体的屏幕大小是否随深度变化。软件投影与拾取共用一套参数。参考游戏的视角变化可以观察，无法据此判定其内部使用的渲染方式。
- [Tiled 图层](https://doc.mapeditor.org/en/stable/manual/layers/)、[Godot Parallax2D](https://docs.godotengine.org/en/stable/classes/class_parallax2d.html) 和 [TileSprite](https://docs.phaser.io/phaser/concepts/gameobjects/tile-sprite) 展示了独立滚动、重复间距和贴图循环。天台的缆车可以越过画面边缘，电梯的交互位置却必须和门口对齐。能触碰的物件一律留在地图空间。
- [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) 提供鼠标、触控和笔的统一输入。用鼠标和触屏各试一遍画面边角、持续拖动和中途取消。参见[相机手册](CAMERA.md)与[第八课](DAY_OFF.md)。

## 把一种机关改成另一种

以邮戳为例。先读[入场时挂载的规则](../src/example/tide/encounter.ts)，再读[轨道与时序](../src/example/tide/scene-post.ts)，最后读[敌人决定说什么](../src/example/tide/decisions.ts)。如果希望同伴离开后攻击变慢，可以在离场事件记下原因，下次排拍时调整 `spacing`。如果希望地图上的居民也知道，保存离场原因并在房间里放置可被观察的物件。单纯的演出效果留在表现层，存档写稳定 ID 和结果。

| 要解决的创作问题                                     | 采用的方法                                                                   | 可继续阅读                                                                                                                                                                                                                              |
| ---------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 想在一场遭遇里改变默认行为                           | 数据驱动、事件通知、控制反转和作用域清理。组件接受函数替换，按生命周期卸载。 | [组件](https://gameprogrammingpatterns.com/component.html) · [观察者](https://gameprogrammingpatterns.com/observer.html) · [事件队列](https://gameprogrammingpatterns.com/event-queue.html) · [本项目事件](EVENTS.md)                   |
| NPC 受惊后要持续逃跑一阵，再决定去哪里               | 层次状态机限制合法转移，效用评分结合冷却和保持时间选择动作。                 | [父子状态](https://stately.ai/docs/parent-states) · [David Graham 的效用理论](https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter09_An_Introduction_to_Utility_Theory.pdf) · [行为与姿势](BEHAVIOUR.md)                               |
| 飞行中突然变向，受击后打断前摇                       | 逻辑时刻、关键姿势和过渡分离。命中事件与实际行动关联。                       | [动画过渡](https://docs.unity3d.com/Manual/class-Transition.html) · [动画树](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html) · [角色动作](SPRITES.md)                                                   |
| 转镜头后仍能点击同一个物件                           | 模型、观察与投影变换，拾取时从指针发出射线。                                 | [MDN 投影](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_model_view_projection) · [地图图层](https://docs.mapeditor.org/en/stable/manual/layers/) · [地图对象](https://docs.mapeditor.org/en/stable/manual/objects/) |
| 高刷新率、低帧率与录像应当给出相同的判定             | 固定逻辑步长、独立随机源和输入记录。碰撞用连续路径或子步处理快速运动。       | [固定步长](https://gafferongames.com/post/fix_your_timestep/) · [平台移动](https://www.mattmakesgames.com/articles/celeste_and_towerfall_physics/index.html) · [逐帧测试](../tests/live-waves.test.mjs)                                 |
| 字体变了，字不能被截成半个字符，名字也不能压到状态条 | 实测字宽，按字素簇截断，先给头像、选项和标记分配位置。                       | [Unicode 换行](https://www.unicode.org/reports/tr14/) · [字素边界](https://www.unicode.org/reports/tr29/) · [本地化](I18N.md)                                                                                                           |

这套接口面向受信任的 TypeScript 作者。脚本可以改变流程，也可以写出死循环或违反游戏规则的代码。诊断、作用域和失败回退能处理许多脚本错误，无法把任意模块变成安全的沙箱。加载第三方模块前请先阅读[插件说明](PLUGINS.md)。

## 用标准地图编辑器交接房间

Tiled 的[世界文件](https://doc.mapeditor.org/en/stable/manual/worlds/)保存多个独立地图的显示位置。[点对象](https://doc.mapeditor.org/en/stable/manual/objects/#insert-point)可以表示脚底或传送出口，[自定义属性](https://doc.mapeditor.org/en/stable/manual/custom-properties/)可以保存稳定的身份。ProjectUltra 在地图上写入房间编号，在 `anchors` 的每个点上写 `key`。重新编号或给点改名不会切断对白与门的引用。地形与点按房间一起校验，参见[交换说明](TILED.md#整本地图册)。

用 Tiled 1.12.2 的 `tmxrasterizer` 核对《海底气象台》的世界排列，再用 Tiled 重新导出四张 TMJ。回读确认 27 个定位点、两块踏板、地面和条件图层保持一致。[自动测试](../tests/tiled-world.test.mjs)另查点顺序改变、重复身份、关卡碰撞、整批撤回与相连房间的排版。

Tiled 的[折线顶点](https://doc.mapeditor.org/en/stable/reference/json-map-format/#point)使用相对物件原点的坐标。ProjectUltra 把路线编号与路点序号分开保存。平移或拖动折线能修改行走轨迹，转身、等待与发出信号的时机仍属于原来的站点。用 Tiled 1.12.2 分别直接重存和经 TMX 转回 TMJ，验证单点、负位移和到站标记可同时保留。[路线交换测试](../tests/tiled-lines.test.mjs)还覆盖重复路线、越界、旧图与满载地图。
