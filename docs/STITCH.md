# 第十一课 · 少了一寸的影子

[单页游戏](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-AStitchShort.html) · [一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-maker.html) · [TypeScript 工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-AStitchShort.zip) · [原画、弹谱和无伤路线](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-Needlework.zip) · [三张 Tiled 地图](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-AStitchShort-Tiled.zip) · [网页发行包](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.19.0/ProjectUltra-v0.19.0-AStitchShort-Web.zip)

影子来裁缝店做了一把伞。茸师傅量了两次。她要的尺寸刚好只够一个人。

![裁缝铺里的栎与铃。柜台右边的一寸独自撑着一把伞](images/stitch-home.png)

在标题页选「新的旅程」，按 Z。方向键移动，Z 交谈，X 返回或加速文字，C 打开菜单，V 切换镜头。先和右边撑伞的一寸说话。捡起左下角那卷红线，再去柜台找茸师傅。急着上楼，也可以直接从右上角的门走。

### 在片头就试一场战斗

游戏 1.2.0 沿用 1.0.0 和 1.1.0 的作品编号。使用当前源码导出后，在「设置 → 操作设置」把菜单改成 L。向茸师傅问「活扣怎么用」，或找一寸问装备的事，两人会说出当前按键。战斗中只剩一名对手时，冲刺和射击提示也会跟随当前设备。[插入提示](I18N.md#在创作页插入提示)

普通版如果检测到原来的第一格存档，可以从标题选择「继续旅程」。也能从存档文件载入。三组音量分别控制音乐、音效和说话声。想直接改动封面，选「导出 → 标题画面和存档」。

要在片头练习，把[练习室插件](../addons/rehearsal.mjs)附在自己的导出版本里。先选「扣子排成行」，打完按 X 回放。下次在红扣贴近心形时按 Z 接手。按 C 退出。[完整步骤与存档区别](OPENING.md)

## 第一次改剧本，从店里的一句话开始

打开一幕剧场，对《少了一寸的影子》使用「拆开范例」。先保存一份草稿，在「物资与商店」里选店铺，找到茸师傅的话题「少的一寸」。把话题末尾那句换成一个不同的提示。试着在说到一半时退出，再回店里看哪些项目已经开放。

![店主说到第二段时，页码显示二比三](images/stitch-topic.png)

| 做的事 | 观察什么 | 负责这件事的内容 |
| --- | --- | --- |
| 跳过柜台，上楼去看断桥 | 能从踏板接通另一头 | 纸样间的「倒缝」 |
| 听完「少的一寸」，试加工「系一枚活扣」 | 一卷红线换一枚活扣。没钱也能尝试 | 店铺记录、加工条件和配方 |
| 让栎佩戴活扣，上楼 | 断口自动接合 | 装备状态 F 触发「一针过河」，写入 D |
| 过桥前摘下活扣 | 桥还在，战斗中不再能亮出活扣 | 桥的结果 D 与正在佩戴的状态 F 分开保存 |

**练习。** 新建一条只在做过活扣后才出现的话题。让店主说「拆了倒容易。线头记得你。」同时保留不加工也能走通的路线。原作的红线属于重要物品。试着把它改成材料，分别测试空背包、已寄存红线和刚取回红线。检查失败时有没有扣掉物品。

查阅[物资、寄存和商店](ITEMS.md)、[店主与配方](../src/maker/examples/stitch/stock.ts)、[裁缝铺的地图事件](../src/maker/examples/stitch/workroom.ts)和[纸样间的断桥](../src/maker/examples/stitch/mill.ts)。

## 两位对手共用一根线

![选中卷先生时，战场定位框与下方敌人列表联动。死结阻止饶恕](images/stitch-target.png)

选攻击或行动，在目标列表按 C 看详细状态，按 X 返回。攻击页的斜线区域是假设命中时的预估。卷先生身上的「死结」封住饶恕，单纯把数字加到 100 仍需解除封锁。

![查看卷先生的死结、预估伤害和全队 TP 变化](images/stitch-detail.png)

| 回合 | 栎 | 铃 | 到下次选择时 |
| --- | --- | --- | --- |
| 一 | 对卷先生「拉住线头」 | 对小裁「比剪刀」 | 卷先生松动，两人开始配合，攻击键短暂锁住 |
| 二 | 对卷先生「打个活结」 | 对小裁「剪下线尾」 | 二人的饶恕值都满了，线松开，攻击键恢复 |
| 三 | 饶恕卷先生 | 饶恕小裁 | 回到房间，两位都留下来 |

![卷先生喊同伴拉紧，气泡靠近他自己的身体](images/stitch-speech.png)

试着把「拉住线头」发出的 H 改到一条别的行动上。通过开关的引用定位功能找到「剪下线尾」和两位裁缝的出招规则。运行一次，先撤回指令，再真正执行。只有成功行动会发出结果。第一回合制定计划时，尚未拉紧的线不能提前剪断。

![线头绷紧后的回合，菜单与敌人的动作一起变化](images/stitch-locked.png)

在店里听过一寸的愿望，可以让栎和铃一起对小裁「撑伞」。合同行动占用两个人的指令。试着先让一个人干别的事，再回到行动菜单看看。

![从红扣和针线旁擦过。心形闪光和左侧的 TP 刻度同步](images/stitch-graze.png)

**试一次无伤。** 擦弹要让边缘接近红扣，同时让心的中心避开。上面路线的第一回合可以擦弹九次。想看逐帧输入，打开[实机路线测试](../tests/stitch.test.mjs)的最后一例。这一招的战斗框先用 30 帧展开。等 `waveFrame.phase` 进入 `active` 后看 `arena.time`，把这一刻记作第 0 帧，每秒 60 帧。表内起止帧都要按住。

| 帧 | 13 到 38 | 63 到 109 | 168 到 174 | 218 到 276 |
| --- | --- | --- | --- | --- |
| 按住 | ↓ | ↑ + ← | ↑ + → | ↓ + → |

空档松开方向键。第 277 帧松开，等下一轮指令出现。按这条路线，队员仍有 88 和 78 点生命，全队 TP 从 24% 涨到 47%。试着改前两次移动之间的停顿，比较擦弹次数和攻击结束的时间。

**看两人如何拆伙。** 存一份战前档，分别让卷先生和小裁先离场。比较弹幕、心的操作方式、说话的人和乐曲里少掉的声部。用「霜花」打出最后一击时，楼上会留下对应的冰像。退回店里再上楼，或重新读档，检查另一位的对白。

参见[状态与行动](../src/maker/examples/stitch/stitches.ts)、[两本出招规则](../src/maker/examples/stitch/tailors.ts)、[个人战果](../src/maker/examples/stitch/battle.ts)、[战后对话](../src/maker/examples/stitch/hem.ts)和[实际逐回合测试](../tests/stitch.test.mjs)。

## 坐到天亮

<details>
<summary>以下包含三个结局的触发条件</summary>

从纸样间右上角出门，走到晾月台中央找一寸。先存档，分别试试完整观看、跳过分镜和重读战后的存档。

![天亮前的分镜，屋顶被晨光照亮](images/stitch-dawn2.png)

| 选择 | 条件 | 记下的约定 |
| --- | --- | --- |
| 各走一条街 | 到达晾月台 | I |
| 你走前面 | 到达晾月台 | J |
| 把伞递给她，等一等 | 在一楼听过一寸的心愿 B | O |

演出播放中，P 还没有接通。最后一句完成后，P 打开。天台按约定和 P 呈现不同的人与物。玩家跳过分镜也不会错过永久变化。再去摸摸织机的手柄，看看回放有没有重复记账。

![日出后的晾月台，角色能走回织机边和留在地上的物件互动](images/stitch-day.png)

[晾月台](../src/maker/examples/stitch/roof.ts)安排选项、回放和留下的物件。[日出分镜](../src/maker/examples/stitch/dawn.ts)只安排每一镜拍什么。[结局回归测试](../tests/stitch-dawn.test.mjs)从同一存档走正常播放和跳过两条路径。

</details>

## 拿走一个可用的工程

- **接着用创作器。** 另存草稿 JSON 和用到的插件。将分支条件、商店话题、气泡和演出改成自己的内容。地图、战斗和商店都可以单独换掉。
- **接着用 TypeScript。** 独立工程解压后可先打开 `index.html`。运行 `npm ci` 和 `npm run build` 重新构建。故事在 `src/draft.json`，商店定义经 `src/supplies/cast.ts` 和 `src/supplies/front.ts` 接入，行动判定在 `src/acts.ts`，开关在 `src/flags.ts`。手写修改要另存源码。仓库中的[草稿组装函数](../src/maker/examples/stitch/index.ts)只用于生成示例。
- **借用原画和弹谱。** `Needlework.zip` 里有 27 份图集和 10 组弹谱与无伤路线。先备份草稿。导入单个 `Sprite.sprite.json` 可以只借用一个对象。整本画册会替换原有分配，见[美术](ART.md)和[弹谱](PATTERNS.md)。
- **给发行同事。** `AStitchShort-Web.zip` 的根目录有入口、署名和许可。制作自己的版本时另设名称、版本、作者和署名，核清第三方许可。内部表格单独保管。详见[准备发行](PUBLISHING.md)和[按市场核对](MARKETS.md)。
