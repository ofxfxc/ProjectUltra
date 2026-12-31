# 第七课 · 散场以后

[下载单页游戏](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.16.0/ProjectUltra-v0.16.0-OneMoreFrame.html) · [一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.16.0/ProjectUltra-v0.16.0-maker.html) · [TypeScript 工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.16.0/ProjectUltra-v0.16.0-OneMoreFrame.zip) · [原画与动作](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.16.0/ProjectUltra-v0.16.0-Cinema.zip) · [四张 Tiled 地图](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.16.0/ProjectUltra-v0.16.0-OneMoreFrame-Tiled.zip)

阿晚有两张电影票，一卷只有七秒的胶片。母亲在站台上不停地挥手。镜头后面是父亲。影院明早就要拆了。

先打开单页，按 Z 问问门口的检票鹭。再打开一幕剧场，在「剧本」里选《散场以后》。你得到一份独立副本。可以改剧情、单独试战，也可以把副本另存成自己的作品。下载工程后，用同版创作页打开 `src/draft.json` 就能继续改。

## 先看一次结局

方向键行走，按住 X 快跑，Z 确认，X 取消。灯泡可以存档。出入口亮起箭头就能通行。进战斗以后用左右挑指令，上下挑对手。下表给出一条和平路线。想自己试可以直接跳到下一节。

| 去哪里 | 可以试什么 | 怎样确认做对了 |
| --- | --- | --- |
| 星星电影院 | 选「靠窗」。阿晚给检票鹭打孔，阿剪对七号座「轻轻坐下」 | 下一轮验票时可以选「把两张票叠起来」 |
| 检票口 | 叠好票根后饶恕检票鹭。两人都还没下指令时，对七号座选「挪出一个空位」，再饶恕它 | 合作时两人一起行动。检票口右侧的锁换成流动箭头 |
| 七排七座 | 往右走，过道自动亮灯。走到正中间按 Z | 旧片播放，右侧通往剪辑室 |
| 剪辑室 | 帮留声蟹取出唱针。先「按住唱针」，下轮两人一起「反转唱片」，再饶恕 | 把多出来的声音带去下一间房。也能直接出门 |
| 银幕背后 | 「转动手柄」，换卷后两人「接上断片」，最后「等等再关灯」。能饶恕时送走放映员 | 先前的座位和唱片决定你能看到和听到什么。最后再决定这一场给谁看 |

需要 TP 时用防御。蓝色或橙色的招式有各自的移动条件，留意画布底部提示。两人行动被占用时，按 X 撤回前一条指令。放映员会让胶片缠住背包一轮，菜单上会写出原因。

## 试着只留下一个人

第一场有两名对手。如果打倒检票鹭又让七号座平安离开，影厅里该出现椅子还是两枚螺钉？

1. 在「战斗」里选「两张票」，展开「出场名单与战后结算」里的「战后结算」。把「结算对象」设为七号座，选「和平离场」。这里接通了 I。
2. 再切到检票鹭的和平离场。它接通的是 J。两人的位置互换后，I 仍然指向七号座。
3. 在「地图」切换到「七排七座」。找到七号座和两枚螺钉。它们占同一位置，分别在 I 开启和关闭时出现。两者都有看电影的交互，哪条路线都能通过。
4. 给七号座的和平离场增加一份奖励。第一次从头玩到这里可以领到。若只点试战，地图和物品不会改变。

**设计练习**　把上面的奖励挪到「整场战斗 → 全员和平离场」。再走一次只救七号座的路线。现在影厅仍然有座位，奖励却不会发。这两个条件的区别就是个人后果和全局分支。

每条奖励默认在相同场次、相同对象、相同结果下领取一次。选「每次达成时都触发」才会重复执行。整场结算先执行，个人结算按实例出场顺序执行。若两人向同一开关写相反的值，最后一次成功写入的值生效。

## 给放映员换一个出手时机

在「战斗」选择「最后一卷」，选中放映员。打开「阶段与转场」。这里有两道门槛。

| 跨入 | HP 降到 | 饶恕升到 | 至少经过 | 超时 | 移除与赋予 |
| --- | ---: | ---: | ---: | ---: | --- |
| 第二卷 | 136 | 34% | 1 轮 | 4 轮 | 卡卷 → 断片 |
| 第三卷 | 67 | 68% | 1 轮 | 4 轮 | 断片 → 余光 |

让第一卷的上限变为两轮。试战时只用防御，观察第二轮结束后能否接片。再重开试战，只用攻击。HP 到门槛时会暂时停住。最后打开「行动与状态」，对照「接上断片」要求的状态与「转动手柄」要求的状态。即使提前跨段，也应有一条能走通的路线。

战术表还会读取上一次为何转段。两名对手可以选不同的弹幕谱、各自推进序列和冷却。要让两个人联手，可以在双方的规则里分别检查同伴状态，也可以只让其中一人负责整段合奏。编队里还保留其他人的离场记录。

## 给七秒钟加一层倒影

在「地图」的物件列表里选放映员，打开「编排多句与选项」。找出提到两人合影的那行，点「过场分镜」。

- 看轨道列表里的 `departure` 和 `reflection`。一层负责站台和火车，一层负责窗上的倒影。拖动倒影的起点，列车继续按自己的时钟前进。
- 点时间条查看重叠位置。拖动片段主体可以整段平移，拖动边缘可以改变时长。对照起点和终点的位置、缩放和淡入时间。试听起始音效，再拖动播放头。来回拖动不会把音效或剧情动作再触发一遍。
- 先应用分镜，再应用整段对白。复制这段对白后，可以为另一条路线换字幕和声线。单语发行会移除其他语言下的字幕。
- 想改检票鹭的口型，在「原画」选它的对话头像。默认看 `idle`、说话看 `talk`。微笑时用 `face.smile` 和 `face.smile.talk`。新增一套 `face.shy` 与 `face.shy.talk`，对应头像的表情菜单就会出现 `shy`。其他物件也能借用这个头像。

过场的提示事件是 `scene:cue`。需要永久生效的门锁、奖励和结局放在对白提交或战后结算中。这样即使观众跳过影片也能继续。

### 让画面里的物件沿弧线飞行

1. 选一条图片轨。设置开始和结束，例如从 (60, 266) 到 (480, 266)。结束栏留空的数值会跟着起点移动。
2. 点「弧线」，再点预览里 (270, 126) 附近。路径的中央会穿过这个点。也可以直接把 X 偏移填成 0，Y 偏移填成 −140。正 Y 向下。
3. 让一只朝右画的鸟勾选「沿路径转向」。起始与结束角度会叠加到切线上。竖向朝上的箭可以再加 90 度。对于展开的信纸，可以关掉沿路径转向，让纸面一直朝上。
4. 关闭「显示路径」看干净画面，或直接播放。播放和成品不带辅助线。把两个偏移清零就会恢复直线。色块和字幕也能沿弧线运动。

![暂停预览中的两端、弧线中点、角色与当前取样位置](images/curve-guide.png)

用 TypeScript 编排时，在 `SceneMotion` 上设置 `bendX`、`bendY` 和 `tangent`。两项偏移相对于起终点的平均位置。播放器先对进度使用 `ease`，再取二次曲线的位置和切线，因此加速的鸟会晚一点飞到弧线中点。`scenePose(track, progress)` 的参数仍然是从 0 到 1 的时间比例。

### 一声铃过后让同伴回头

在分镜的任一片段写一个标记 `bell`。回到所在房间的「房间事件」，新增「刚发生的事件」，选择「动画、路点或分镜标记」，填 `bell`。把来源设成发起这段对白的物件。给同伴添加转身、面部反应或寻路动作。文字上显示的说话人和旁白不会改变来源。

房间等到对白关闭、玩家能走动时才响应。想让看完整段的玩家听到回声，可以再加一个「分镜正常播完」条件。想照顾跳过动画的玩家，可以单独监听「跳过分镜」。已经走到的标记仍然算数，跳过的半段不会补发。**请把必须发生的剧情写在对白确认或战斗结算上**，这样跳过分镜也不会丢失进度。

TypeScript 的 `scene:cue` 在播放到标记的当帧派发，适合当场生成粒子或改变灯光。房间条件用 `cue.bell`，与路点和角色动作共用命名空间。分镜只填了音效时，以音效名作为标记。向房间传递的名字需要符合消息名规则。

## 追查开关的来龙去脉

| 开关 | 写入点 | 用处 |
| --- | --- | --- |
| A | 入场选座 | 靠窗能看见车窗倒影，过道能看清口型 |
| B、C | 过道、第一次观看 | 开灯，允许进剪辑室 |
| D、E、K | 留声蟹的整场胜利、和平、击败 | 区分绕过、找回声音、打碎唱片 |
| F、G、L | 放映员的整场胜利、和平、击败 | 区分首次进门、修好胶片、胶片烧毁 |
| H、N | 最后一次选择 | 只给两个人看，或朝向街上。回看时保持第一次选择 |
| I、J | 七号座和检票鹭各自的和平离场 | 决定影厅的座位、散场前的扶手和门口留下的人 |
| M | 打开胶片盒 | 记录盒盖开过。里面的茶需要走过去拾取 |

## 打开工程以后

直接玩解压后的 `index.html`。要编译，在工程根目录运行 `npm ci` 和 `npm run build`。房间、角色、三语对白和动作素材随 `src/draft.json` 提供。创作页生成初稿所用的函数只在引擎仓库内，导出的游戏可独立构建。

| 想改动的地方 | 仓库里的入口 |
| --- | --- |
| 门、存档、掉落、对话和收尾 | [地图](../src/maker/examples/film-map.ts) · [对白](../src/maker/examples/film-story.ts) · [结局](../src/maker/examples/film-ending.ts) |
| 三场战斗 | [编队](../src/maker/examples/film-battle.ts) · [行动](../src/maker/examples/film-acts.ts) · [选招](../src/maker/examples/film-ai.ts) · [弹幕](../src/maker/examples/film-waves.ts) |
| 影片和表情 | [分镜](../src/maker/examples/film-reels.ts) · [画册](../src/maker/examples/film-art.ts) · [开口与停顿](../src/maker/art/film/portrait.ts) |
| 剧本编译和结算 | [场次](../src/maker/project/lineups.ts) · [结算](../src/maker/project/settlement.ts) · [分镜读取](../src/maker/project/reel.ts) |
| 自动验证 | [三语通关与分歧](../tests/maker-film.test.mjs) · [创作页回读](../tests/film-browser.mjs) |

## English

Press Z to speak to the heron. Punch the tickets, line up the stubs, then spare the heron. Have one character sit gently before choosing Make room with both characters free. Spare Seven. Walk right to the exit light. Watch the film in the middle of the next room. In the cutting room, hold the needle before spinning the record back with both characters. Behind the screen, turn the crank, splice the film together and leave the light on. Defend to earn TP.

For a first edit, open One More Frame in Pocket Stage. Look at the peaceful outcome for Seat Seven in the Two tickets encounter. Signal I controls the chair in the auditorium even if the other opponent falls. Try granting a reward there, then move it to the whole encounter. Start from the map to see the difference.

## 日本語

Z でもぎりサギに話しかけます。切符に穴をあけ、半券を重ねてからサギを逃がします。そっと座って、次のターンに二人で席をつめ、七番を逃がします。右の出口へ進み、次の部屋の中央で映像を見ます。編集室では針を押さえてから二人で逆回転。最後はハンドルを回し、二人でフィルムをつなぎ、灯りを残します。TP が足りない時は防御を使います。

台本の『エンドロールのあとで』を開き、「切符は二枚」の個別の戦闘結果を確認します。七番だけを逃がしても信号 I がオンになり、ホールに椅子が残ります。ここに報酬を追加し、次は戦闘全体の条件に移して違いを確かめてください。
