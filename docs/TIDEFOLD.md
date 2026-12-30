# 折潮岬 · 末班邮船

[单页试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.14.0/ProjectUltra-v0.14.0-tidefold.html) · [小体积版](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.14.0/ProjectUltra-v0.14.0-tidefold-compact.html) · [章节源码](../src/example/tide/) · [全程操作测试](../tests/tidefold.mjs)

邮袋里夹着一封明天寄出的信。零点把信写给了昨天的自己。纸鸥小折想知道，为什么每一封都写着「今晚别亮灯」。

![海边栈桥、灯塔和从右侧掠过的纸鸥](images/tidefold.png)

## 到灯塔去

1. 在《借来的明天》里调查星灯码头最右侧的船牌，或直接打开 `tidefold.html`。两个入口使用独立的三槽存档。
2. 向右踩响菱形铃。画面转到侧面后，按住上和右起跳，移到第一层上方时松开右键。落地后重复两次，碰到金色信封即可。按下可穿过单向平台。踏铃后错过跳台，可以回到下面重新跳。
3. 取信加 7 枚金币，纸闸打开。继续向右，在邮差面前按 Z。「寄往明天」进入挑战，「递给零点」可以直接看另一段结局。「再等等」保留两条路。
4. 在灯塔下、印戳旁或纸鸥身边按 Z，观察他们的反应。左侧海星灯可以回复并存档，左下方船牌返回星灯码头。数字 1 和 2 快速保存、读取**当前槽**。跨设备或移动 HTML 前请先导出存档。

| 侧视跳台                                                  | 取信后展开远近透视                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| ![角色在栈桥下方，三层踏板通向信封](images/tide-side.png) | ![纸闸消失，透视镜头下队伍站回栈桥](images/tide-deep.png)                          |
| **灯塔对白**                                              | **攻击选敌**                                                                       |
| ![对白为邮差和队伍留出空间](images/tide-talk.png)         | ![攻击时第二个目标亮起，表内显示每名敌人的生命和饶恕进度](images/tide-targets.png) |

按 V 可以依次切换斜视、侧视与透视，也可以点画面正上方的三格。走动时可以中途改方向。对话和取信动画的关键帧暂时占用输入。角色、物件和脚印一直属于原来的地图。

## 挑战提示

- 零点先独自登场。「约好回信」会占用两人的行动。第一阶段若碰到 40% 饶恕进度或 212 HP 的界限，先结算阶段，再由退件戳加入。
- 「校时」用上下换表，左右拨针，也可以直接点两颗星的位置。两根都对准后盖章。按 X 放回去可以重新选行动，退回不会提前扣除资源。
- 退件戳偏爱瞄准队员，零点会根据上一轮表现重新选招。两者同时在场时，来自不同敌人的攻击可以同时出现。退件戳离场后会撤去它的菜单干预。菱形场地里按上跳过纸面折痕。
- 退件戳会反转第 1、3 条攻击轨道。看亮区位置，依次在游标到达白线时按 Z。太早按下会闪红，仍可重新瞄准。选它为目标试着打出一次满分，留意它的台词。饶恕进度到 100% 就能让轨道恢复原状。
- 对付两个敌人可以分别采用行动、饶恕、攻击或安抚。击败、冻结、安抚与饶恕有各自的地图表现。演出可跳过，结局已在进入演出前写回。连续失利两次后可以选择接受援助。

| 互动校时                                                     | 局部自定义的信封气泡                                      |
| ------------------------------------------------------------ | --------------------------------------------------------- |
| ![两根表针分别指向各自的星](images/tide-watch.png)           | ![气泡指向零点，底部显示受威胁队员](images/tide-mail.png) |
| **两名敌人的联合攻势**                                       | **从塔楼窗口看出去**                                      |
| ![旋转表针和印章在同一圆形场地内行动](images/tide-hands.png) | ![纸帆船起航，纸鸥飞过船沿](images/tide-flight.png)       |

![三人判定条，第一和第三条逆向，第二条保持原向](images/tide-rail.png)

在 [退件戳的入场函数](../src/example/tide/encounter.ts) 中，`returnToSender` 把[节拍、颜色和游标方向](../src/example/tide/scene-post.ts)绑定到该敌人的在场周期。[决策脚本](../src/example/tide/decisions.ts) 只看这次行动的记录。可以在[时序教程](BATTLE.md#给普攻换一张节拍表)里单独试用这套接口。

## 换成你的世界

| 想改哪里                   | 从哪里下手                                                                                           | 可以保留的部分                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 入口、踏板、封锁与剧情分支 | [room.ts](../src/example/tide/room.ts)、[scene.ts](../src/example/tide/scene.ts)                     | 通用房间、条件对话、掉落、动态对象、存档点    |
| 翻面、跳台与转场           | [layout.ts](../src/example/tide/layout.ts)、[fold.ts](../src/example/tide/fold.ts)                   | [镜头与投影](CAMERA.md)、[横版物理](WORLD.md) |
| 城市、灯塔、桥与人物       | [landscape.ts](../src/example/tide/landscape.ts)、[cast.ts](../src/example/tide/cast.ts)             | 像素舞台、深度缓冲、点选、场景绘制钩子        |
| 纸鸥的决定和动作           | [messenger.ts](../src/example/tide/messenger.ts)、[spray.ts](../src/example/tide/spray.ts)           | [效用决策、状态机和动作插值](BEHAVIOUR.md)    |
| 敌人的关联、入场和退场     | [encounter.ts](../src/example/tide/encounter.ts)、[decisions.ts](../src/example/tide/decisions.ts)   | 每名敌人的行为作用域、记忆和队伍调整          |
| 临时小游戏与选单           | [calibrate.ts](../src/example/tide/calibrate.ts)、[scene-post.ts](../src/example/tide/scene-post.ts) | 可取消计划、独占输入、[战斗界面](BATTLE.md)   |
| 轨迹、预警与判定           | [waves.ts](../src/example/tide/waves.ts)、[paper.ts](../src/example/tide/paper.ts)                   | 弹体来源、擦弹、边界变形、重力、回放          |
| 演出和世界变化             | [flight.ts](../src/example/tide/flight.ts)、[remnants.ts](../src/example/tide/remnants.ts)           | 场景时钟、独立战果、退出清理与存档还原        |

**先改一个小地方。** 打开 [layout.ts](../src/example/tide/layout.ts)，把 `steps` 的第二项 `length` 从 174 改到 204。重建后第二层会变宽，落脚范围跟着变。然后查看 `fold.ts` 中的 `page.bind`。把横版状态退出时要释放的控制器和覆盖规则都绑定到这层的 `scope`。队员跟跳、手动切换镜头、跳到一半保存、战后回访都由测试覆盖。

```sh
npm ci
npm run bundle -- --edition=tidefold
npm run test:tidefold
node --test tests/tidefold.test.mjs tests/post.test.mjs tests/tide-story.test.mjs
```

浏览器验收要有 Chromium 或 Google Chrome，也可通过 `CHROME_PATH` 指定程序路径。普通版直接打开，上线可选择现成的紧凑版。紧凑版需要浏览器支持 gzip 解压。更多见[构建与发布](BUILD.md)。
