# ProjectUltra

**ProjectUltra 是一套开源的 TypeScript 像素 RPG 引擎，附带可视化编辑器「一幕剧场」。** 你可以用它制作《三角符文》风格的同人游戏或原创故事，把地图探索、分支对白、小队回合战和实时躲弹放进同一个世界。

在示例《少了一寸的影子》里，听完店主的故事，你就能用红线做一枚活扣。戴上它，断桥会接好。过桥前摘下它，桥还在，但战斗中少了一种选择。你可以打开工程，看看商店、地图和战斗怎样记住同一个决定。

[English](docs/QUICKSTART.en.md) · [日本語](docs/QUICKSTART.ja.md) · [项目简介与配图](docs/ABOUT.md) · [下载发行版](https://github.com/ofxfxc/ProjectUltra/releases) · [参与开发](CONTRIBUTING.md) · [操作与路线](docs/PLAY.md) · [一幕剧场](docs/MAKER.md) · [平台接入](docs/HOSTED.md) · [创作手册](docs/AUTHORING.md) · [API](docs/API.md)

**[下载三语互动介绍](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Intro.html)**　一个 HTML 文件，内含《少了一寸的影子》和「一幕剧场」。可以离线试玩、打开编辑器，也可以把它们分别保存。给朋友看项目，发这一份就够了。

## 从这里开始

| 想做什么 | 第一步 |
| --- | --- |
| [先玩一局](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.html) | 下载 HTML，用浏览器打开。游戏自带画面、字体和声音，可以离线玩。 |
| [用编辑器做游戏](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) | 打开「一幕剧场」，选一个示例，改一句对白，点「从头试玩」。满意后导出单页游戏。 |
| [用 TypeScript 扩展](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.zip) | 解压示例工程，从[创作手册](docs/AUTHORING.md)入手，给角色加[事件](docs/EVENTS.md)，为战斗写[插件](docs/PLUGINS.md)。 |

[完整离线套件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-CreatorKit.zip)包含编辑器、示例工程和可搜索的手册。引擎使用 [MIT 许可](LICENSE)，是独立的非官方创作工具。

**[手机操作图示](docs/OPENING.md#在手机上测试自己的游戏)**　默认左侧十字键，右侧 **Z** 确认、**X** 返回、**C** 菜单。可在「设置 → 触屏方向」切换为摇杆。编辑器试玩和直接进入场景的作品，在右侧按钮上方切换。横屏和竖屏保留同一种操作方式。

## 试玩《少了一寸的影子》

[![海湾上空的弯月，一寸在码头撑着红伞。红心选中了新的旅程](docs/images/stitch-title.png)](docs/STITCH.md)

影子来做一把伞。茸师傅问她，影子也怕晒吗。她说，今天想去太阳底下站一站。

选择「新的旅程」，按 **Z**。方向键移动，**Z** 交谈，**X** 返回，**C** 打开菜单，**V** 切换平面和透视镜头。可在「设置 → 操作设置」修改键盘和手柄，交互提示随当前设备切换。先跟右边撑伞的一寸说话，捡起左下角的红线。到柜台听完「少的一寸」，加工一枚活扣，给栎戴上。也可以径直上楼，自己想办法过桥。

| 店主记得你听过哪些话 | 选敌时按 C 看伤害、封锁和 TP |
| --- | --- |
| ![听茸师傅讲早上的事](docs/images/stitch-topic.png) | ![卷先生的死结阻止你饶恕他](docs/images/stitch-detail.png) |
| **战场倾斜，擦过红扣** | **天亮后回到同一个屋顶** |
| ![细小的心形护盾贴着落下的针线](docs/images/stitch-graze.png) | ![两人在日出后与影子重逢](docs/images/stitch-day.png) |

[第十一课](docs/STITCH.md)给出三种约定和一条擦弹九次的无伤路线。用[三张 Tiled 地图](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort-Tiled.zip)改布景，用[拆件包](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Needlework.zip)里的 27 张图集和 10 组弹谱、录像制作自己的战斗。[网页包](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort-Web.zip)可用来试传私密草稿，正式发行前请先核对[权利和市场要求](docs/PUBLISHING.md)。

[物资与商店](docs/ITEMS.md) · [队伍与魔法](docs/CREW.md) · [地图角色、交接与追击](docs/ACTORS.md) · [条件布景](docs/BACKDROP.md) · [分镜与曲线](docs/FILM.md) · [战斗](docs/BATTLE.md) · [事件](docs/EVENTS.md) · [插件](docs/PLUGINS.md)

**[单页录制器与五条路线](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Recorder-Stitch.html)** · **[下载可拆开的试玩包](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Tools-Demo.zip)**　单页里点「体验随附短篇」。用 ZIP 时先解压，打开 `index.html`，点「打开示范录制器」。再选一条路线，点「重演」回到所选画面，再按 F7 接手。

**[录下自己的试玩路线](docs/TOUR.md)**　下载[空白工具包](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Tools.zip)，解压后打开 `Recorder.html`。选玩家网页，F7 开始或暂停，F8 给当前帧留图。先打完一个结局，再从选择前的标记接手。要准备发布时，打开同一包内的 [Planner.html](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Planner.html)，分别核对[产品权属](docs/PUBLISHING.md)和[地区要求](docs/MARKETS.md)。填好的记录留在本机。

**[制作 Windows 和 Linux 版](desktop/README.md)**　从当前源码的 `desktop` 目录打包一幕剧场导出的网页包。F9 切换整数像素，F10 切换纯画面，F11 全屏。用户存档按应用 ID 隔离。网页版不需要安装桌面依赖。

## 给你的作品加一个入口

玩家在「设置」翻到第二页，可分别减少动效和闪烁。作者在「导出 → 标题画面和存档」预览动态封面，选择菜单位置、语言与档位。玩家从「继续旅程 → 存档文件」下载进度或换设备。读档、选项调节、翻页与新页面都可由插件改变。[标题页与文件迁移](docs/OPENING.md)

| 练习室从这份作品读取弹谱 | 回放中按 Z，换一种走法 |
| --- | --- |
| [![弹幕练习室里四张不同的谱](docs/images/stitch-practice.png)](docs/OPENING.md) | [![以 0.75 倍速接手红扣](docs/images/stitch-replay.png)](docs/OPENING.md) |

[下载可选的练习室插件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-rehearsal.mjs)，在导出时选中它。试玩版和含插件版的存档分开。发布前可以打开内部包中的 `Review.html`，检查网页包、素材授权、署名和三语剧本。[核对与发行](docs/PUBLISHING.md) · [分地区要求](docs/MARKETS.md)

## 改一个现成的短篇

打开一幕剧场的「剧本」，选一部范例。每次都能从副本开始。把人物挪到门边，改一句话，点「从头试玩」。点「导出 → 单页游戏」把成果发给朋友。请另存完整草稿，保留所有语言和未发布的内容。

| 跟着做 | 在游戏里试什么 | 可改的文件 |
| --- | --- | --- |
| [第一课 · 小灯蛾的假条](docs/lesson/README.md) | 跟着 80 秒视频画弹幕，在第 232 帧接手 | [练习稿](docs/lesson/Lesson.json) · [完成稿](docs/lesson/NightShift.json) |
| [第二课 · 等到第八声](docs/EIGHTH_BELL.md) | 拨一根拉杆，改变开场台词、招式和回合中的菜单 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.zip) |
| [第三课 · 借一碗月亮](docs/MOON_BOWL.md) | 画地面和桥，检查路线，再试着改一条选招规则 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.zip) |
| [第四课 · 寄给长大的我](docs/RETURN_POST.md) | 让信使递信动作的第 3 帧发出信号 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ReturnPost.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ReturnPost.zip) |
| [第五课 · 请把掌声分成两份](docs/APPLAUSE.md) | 让两名演员错开半拍，其中一人离场后另一人独舞 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo.zip) |
| [第六课 · 海底气象台](docs/WEATHER.md) | 让四间房记住电话里的承诺、掉落物和回程的雨 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow.zip) |
| [第七课 · 散场以后](docs/FILM.md) | 重剪七秒胶片，做三场战斗，让对手的去留影响散场后的房间 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneMoreFrame.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneMoreFrame.zip) |
| [第八课 · 影子放假那天](docs/DAY_OFF.md) | 改掉开电梯的条件，跟拍离队同伴，逐帧检查开关 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-DayOff.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-DayOff.zip) |
| [第九课 · 鲸灯夜市](docs/WHALELIGHT.md) | 改两个人的弹谱和声部，试试让桥上的脚步影响谢幕 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Whalelight.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Whalelight.zip) |
| [第十课 · 多出来的一站](docs/ONE_STOP.md) | 让三人分头行动，借一分钟，带候鸟回家 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther.zip) |
| [第十一课 · 少了一寸的影子](docs/STITCH.md) | 听店主说话，让一枚活扣改变桥、战斗和两位裁缝的去留 | [试玩](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.html) · [工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.zip) |

| 选出一个通道，反查它连接的对白、物件和敌人 | 选中断点，找到同一帧里谁改了这个值 |
| --- | --- |
| [![信号表里显示电梯的条件](docs/images/day-wires-lift.png)](docs/DAY_OFF.md) | [![事件追踪里的第九帧](docs/images/wire-break.png)](docs/EVENTS.md) |

「外观」可以单独预览 TP 消耗、指令、怪物气泡和攻击轨道。切换语言或字号后，看看图标、光标和长名字的间距。可以保存一份样式，也能导出[独立插件](docs/PLUGINS.md)。

| 发言气泡 | 攻击时机 |
| --- | --- |
| ![朝向抱钟蛾的气泡，文字分两行](docs/images/bell-bubble.png) | ![两名队员的攻击轨道](docs/images/bell-strike.png) |

## 用 TypeScript 写自己的规则

[项目模板](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-starter.zip) · [创作手册](docs/AUTHORING.md) · [触发器与事件](docs/EVENTS.md) · [战斗界面](docs/BATTLE.md) · [地图物件](docs/WORLD.md) · [镜头投影](docs/CAMERA.md) · [插件示例](addons/)

解压[完整创作套件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-CreatorKit.zip)后打开根目录的 `index.html`。游戏、编辑器、源码和素材图鉴均可离线使用。手册按 `/` 搜索，点击事件名可查阅这一版的源码。初次安装 TypeScript 开发依赖需要网络或缓存。下面两部短篇直接使用引擎 API 编写。

[试玩《折潮岬》](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-tidefold.html) · [试玩《夜间回线》](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-nightline.html)

[![纸鸥小折飞过灯塔，海上只剩最后一班船](docs/images/tidefold.png)](docs/TIDEFOLD.md)

《折潮岬》的邮袋里有封明天寄出的信。踩响甲板的铃，整座码头会转到侧面。连跳三层拿到信，走到灯塔下，试着「寄往明天」。等退件戳赶来，留意第一、三名队员的攻击条。[游玩提示与章节源码](docs/TIDEFOLD.md)

| 同一张地图 · 翻到侧面 | 选择目标 · 两名敌人的独立状态 |
| --- | --- |
| ![跳到高处取信](docs/images/tide-side.png) | ![攻击前查看零点和退件戳的体力和饶恕进度](docs/images/tide-targets.png) |

《夜间回线》里，试着打开「仁慈」。接线员会伸手拔走你的「逃跑」。可以趁铃响接通线路，可以让一个对手下班，也可以先查值班簿，找到一条藏在菜单里的分机。你留下的东西，巡夜的邮差会亲自发现。

| 仁慈菜单被拦截 | 同一战场的两路攻击 |
| --- | --- |
| ![索影拉走一枚真实的菜单按钮](docs/images/line-theft2.png) | ![上方落下铜铃，右侧射入插头](docs/images/line-wave199.png) |

《借来的明天》是两章原创示例。从星灯码头一路走到末班车厢，怪物会记得你是放过了它们，还是用冰封住了车票。码头右侧的电话通往《夜间回线》，旁边的船牌通往《折潮岬》。工作台可以单独测试任意一场战斗、一波弹幕，或直接进房间排查事件。

| 星灯码头 · 分支对白 | 节拍长 · 小队合奏 |
| --- | --- |
| ![三名队员在灯塔前与向导交谈](docs/images/dialogue.png) | ![队员在战斗中选择合奏，查看帮手和指令](docs/images/action.png) |
| **雨线月台 · 巡逻与追逐** | **夜钓灯 · 暗战与净化** |
| ![巡逻的票钳仔、车站和音符开关](docs/images/station.png) | ![在黑暗中用光圈照亮灯籽并收集 TP](docs/images/angler.png) |

## 按用途查找

| 目标 | 入口 |
| --- | --- |
| 查看事件触发条件 | 工作台按 F3，展开「事件索引」。搜索 `menu:open`，直接跟踪、[试用计数插件](docs/EVENTS.md)，或对照 [事件索引里的触发时机与目标](docs/SIGNALS.md) |
| 不写代码先做一场战斗 | 打开 `ProjectUltra-v0.21.0-maker.html`。有简体中文、英语和日语。[跟做一遍](docs/MAKER.md) |
| 给队伍编排合作行动 | [队伍与魔法](docs/CREW.md) · [路线、追击与交班](docs/ACTORS.md) |
| 设计多场战斗与电影过场 | [散场以后](docs/FILM.md) · [行动条件、TP 与选敌界面](docs/BATTLE.md) |
| 编排多间房的分支剧情 | [海底气象台](docs/WEATHER.md) · [批量改地图](docs/TILED.md#整本地图册) |
| 替换形象，给帧加事件 | [角色、图集与演出](docs/ART.md) · [给能看见玩家的 NPC 安装招呼插件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-salute.mjs) |
| 画新地形、机关和掉落物 | [《借一碗月亮》](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.html) · [拆开源码](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.zip) · [Tiled 交换指南](docs/TILED.md) |
| 查看地图怎样影响战斗 | [《等到第八声》](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.html) · [拆解教程](docs/EIGHTH_BELL.md) · [完整工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.zip) |
| 切换视角与跳台 | [《折潮岬》](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-tidefold.html) · [压缩版](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-tidefold-compact.html)。按 V 或点上方的三个标签，试着在行走中转动相机 |
| 体验插件联动 | [装好插件的《夜间回线》](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-nightline-plugins.html) · [查看模块](addons/) |
| 双敌夺走指令 | `ProjectUltra-v0.21.0-nightline.html`。另有更小的 [压缩版](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-nightline-compact.html)，需浏览器支持 `DecompressionStream` |
| 两章剧情 | 下载仓库后打开 [adventure.html](adventure.html)，或在发行版里取 `ProjectUltra-v0.21.0.html`。按 Z 开始 |
| 试战斗与弹幕 | 打开 [index.html](index.html)。下方选择遭遇，上方切到「弹幕练习」。按 F3 可查看判定、放慢速度、逐帧回放、接手示范或试读新译文 |
| 自定义气泡或试装插件 | 下载 [工作台](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-workshop.html)，按 F3 设计气泡、跟踪事件、导出诊断。只加载自己信任的 [单文件插件](addons) |
| 想写一个独立插件 | [下载回潮工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-plugin-starter.zip)和[可直接试装的插件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-recall.mjs)。在工作台导入[回潮](addons/recall/README.md)，擦弹后离开原位，按 Z 沿虚线返回 |
| 从 TypeScript 模板起步 | 下载发行版的 `ProjectUltra-v0.21.0-starter.zip`，解压后先玩 `index.html`，再改 [src/project.ts](starter/src/project.ts) 和 [src/messages.ts](starter/src/messages.ts) |
| 取动画、音效或翻译模板 | 下载 `ProjectUltra-v0.21.0-resources.zip`，完整解压后打开其中的 `index.html`。[素材接入说明](docs/RESOURCES.md) |
| 接入其他项目 | 安装发行版的 `project-ultra-0.21.0.tgz`。核心包可在 Node.js 中运行，图像、音频和页面入口按需使用 |
| 调试源码 | 在发行版下载 `ProjectUltra-v0.21.0-debug.html`，或本地构建 `debug.html`。带源码映射和自动展开的检查器 |

GitHub 文件页展示的是源码。请先下载原文件再用现代浏览器打开。若本地文件的存储受到限制，可启动下面的开发服务器。单页无需 CDN、外部音频或后端服务。第一次键盘或指针操作会启用声音。

### 让码头的敌人追上来

打开一幕剧场，在「地图」里选「巡逻，发现后追击」。把 ④ 折返点拖到 ① 出发点附近，点「观察路线」。青线显示队友刚走过的路径，黄色扇形是敌人的视野。它看见你时，视野会变红，头顶出现感叹号。按住 X 跑开，或者等它碰到你进入战斗。

![编辑器内的站位、巡逻折返线、视野和跟随延迟](docs/images/maker-map.png)

在「弹幕」里复制第一波，选「举盾」并点「套用预设」。点「无伤示范」，暂停后拖到第一发来弹前，再点「从这里接手」。改过弹速或图样后，点「试弹幕」录下自己的操作。刚才做的地图和战斗可以一起导出。[创作页说明与常见问题](docs/MAKER.md)

### 跟着示范练一次擦弹

工作台按 F3，选「票钳仔甲 / 票钳仔乙」的第 5 波，点「无伤示范」。把滑块拖到第 171 帧，画面右上角会亮起右和上。此时刚从落印旁边穿过，累计擦弹 4 次，获得 8 TP。点「从这里接手」再按 P，就能沿用前面的操作自己躲后半段。详细帧号见[游玩指南](docs/PLAY.md)。

![双敌合击第 171 帧，左侧高亮操作与判定圈，右侧显示命中、时间和回放工具](docs/images/practice.png)

## 用一条命令生成独立项目

准备 Node.js 22.18 或更新版本，推荐 Node.js 24。下载本仓库并在根目录运行以下命令。

```sh
npm ci
npm run create -- "../My World"
cd "../My World"
npm ci
npm run dev
```

进入 [http://127.0.0.1:5174](http://127.0.0.1:5174/)。新工程《最后一盏航灯》包含一个房间、一段分支对白、两名队员和一场可和平解决的战斗。引擎与字体已封装在 `vendor/` 中。创建命令会拒绝覆盖已有目录。

1. 在 `src/messages.ts` 里改渡口向导的第一句话。中、英、日用相同的键。
2. 在 `src/project.ts` 找到 `headwind`，改变风的速度或缺口。刷新页面试玩。
3. 运行 `npm run build`。通过类型检查和内容校验后，在新工程目录生成可单独分发的 `index.html`。

[模板使用说明](starter/README.md) · [新增语言](docs/I18N.md) · [制作自己的角色动画](docs/SPRITES.md) · [接入 Tiled 地图](docs/TILED.md)

## 在仓库里开发完整章节

```sh
npm ci
npm run dev
```

打开[工作台](http://127.0.0.1:5173/)、[剧情版](http://127.0.0.1:5173/adventure.html)、[折潮岬](http://127.0.0.1:5173/tidefold.html)、[夜间回线](http://127.0.0.1:5173/nightline.html)或[调试版](http://127.0.0.1:5173/debug.html)，编辑源码后刷新。另有[一幕剧场](http://127.0.0.1:5173/maker.html)，它会在启动时打包源码、模板与引擎，修改后在另一个终端运行 `npm run maker` 再刷新。端口可以通过 `PORT` 指定。地址加 `?lang=en` 或 `?lang=ja` 可以指定初始语言。

- **移动与指令** 用方向键或 WASD。按 Z 确认，X 取消或快速显示文字，C 打开背包。按住 X 可以在地图跑步、在弹幕中精细移动。支持触屏与标准映射手柄。
- **剧情进度** 用 1 保存，2 读取。设置里有三个存档槽，可导入或导出 JSON。战斗存档会从该战的战前检查点重新开始。切换浏览器、域名或本地路径前请先导出。
- **第一场和平解法** 码头找向导切磋。第一、第二名队员各选「行动 → 棱镜蝶 → 模仿振翅」，第三人选「饶恕」。想直接体验弹幕，可以让所有人防御。
- **弹幕练习** 轻按 X 切换波次，或用 `[` 和 `]` 前后切换。试「节拍长 → 间奏」观察同一波中途改变灵魂能力，试「跳音」练习连续踏跳。

[完整按键、隐藏战和结局路线](docs/PLAY.md) · [调试、测试与发布](docs/DEVELOPMENT.md)

## 架构

| 包入口 | 职责 | 相关文档 |
| --- | --- | --- |
| [`project-ultra`](src/engine/index.ts) | `Game` 编排剧情，`World` 管地图、跟随与追逐，`Combat` 结算行动，`Encounter` 编排敌方阶段，`Arena` 独立运行弹幕。导入时无需 DOM | [剧情与存档](docs/CAMPAIGN.md) · [战斗与弹幕](docs/BATTLE.md) |
| [`project-ultra/player`](src/player/index.ts) | 浏览器输入、Canvas 绘制、触屏、音频、动作与逐字对白。自定义主题负责角色和地图的具体画面 | [对白与演出](docs/SCENES.md) · [音频](docs/SOUND.md) |
| [`project-ultra/author`](src/author/index.ts) | 检查引用、词典、遭遇、房间与波次。导入 Aseprite 图集、交换译文、核验回放 | [创作手册](docs/AUTHORING.md) · [动画](docs/SPRITES.md) |
| [`project-ultra/chart`](src/chart/index.ts) | 定时与接触触发的弹谱，轨道校验与运行、素材交换和插件钩子 | [弹谱与无伤路线](docs/PATTERNS.md) |
| [`project-ultra/kit`](src/kit/index.ts) | 可替换的像素角色、头像、码头场景、脚底遮挡排序和主题 | [换掉默认绘图](starter/src/map.ts) |

[示例内容](src/example/project.ts)、[一幕剧场](src/maker/main.ts) 和 [F3 工作台](src/workshop/inspector.ts) 位于库外。默认播放器使用 768 × 432 逻辑画布。队伍与敌人可在战斗中加入、离开或换位，人数较多时目标列表和背包自动分页。逻辑按 60 Hz 推进，弹幕按 120 Hz 计算。大地图用相机和可见格裁剪。复杂波次可组合警告、旋转矩形、激光、折返、定向盾、轨道、平台和动态战斗框。

设计地图时，[物件与机关](docs/WORLD.md)决定触碰、拾取和存档会改变什么，[相机与三维舞台](docs/CAMERA.md)决定从哪里看，[状态机、效用 AI 与动作](docs/BEHAVIOUR.md)让角色根据这些变化选动作。战斗中可替换[目标、TP 槽和攻击轨道](docs/BATTLE.md)，也可只在某个敌人在场时挂上规则，离场后自动撤销。查阅[设计资料与对照实现](docs/RESEARCH.md)。

## 验证与交付

| 命令 | 结果 |
| --- | --- |
| `npm run build` | 类型检查、三语与剧情校验、生成 `dist/` 声明和六个单页 |
| `npm run plugin` | 在 `dist/plugins` 生成[回潮插件和可独立重建的 TypeScript 工程](addons/recall/README.md)，解压安装并验证碰撞和卸载 |
| `npm run maker` | 生成独立创作页 `maker.html`，包含可随作品导出的同版本引擎 |
| `npm run resources -- "../My Assets"` | 在新目录导出图集、声音、录像、词典与三语预览页 |
| `npm run validate` | 检查 7 张地图、9 组遭遇、38 个独立波次和 7 个实战情境，重演全部 45 份无伤示范 |
| `npm run demo -- wave.json` | 在本地重新播放导出的输入，核验通过后[登记无伤示范](docs/DEVELOPMENT.md) |
| `npm run locale -- export en fr.json` | 导出完整的 943 个词条，支持[单文件试读、检查与导入](docs/I18N.md) |
| `npm run desktop:smoke` | [桌面验收](docs/DEVELOPMENT.md#桌面实机测试)。在独立会话中启动无改动的可执行目录，再测试同一宿主与玩家页的存档和恢复 |
| `npm run desktop -- --help` | 查看独立桌面工具的参数。构建前在根目录运行 `npm ci --prefix desktop --ignore-scripts`。见[打包、存档迁移与签名](desktop/README.md) |
| `npm run records` | 离线准备源文件清单、摘要和前后各 30 页的程序核对稿，见[登记与发行](docs/PUBLISHING.md) |
| `npm run records -- --scope=editor` | 单独核对创作工具源码和内置样例目录。美国稿使用 `npm run records:us -- --scope=editor` |
| `npm run records:review -- --scope=editor` | [三语源码贡献核对页](docs/PUBLISHING.md#逐份核对源码与贡献)。按目录填写作者、AI 参与、贡献和证据，跨版本找出需要重看的文件。改为 `--scope=engine` 可核对引擎。 |
| `npm run records:us -- --from=v0.16.0` | 以本机已有的 Git 标签为对比基准，生成[美国程序登记核对材料](docs/MARKETS.md) |
| `npm run export:game -- --draft=game.json` | [从底稿交付游戏](docs/PUBLISHING.md#从底稿导出交付文件)。试玩、网页上传和内部核对分目录保存，可用 `--expect` 固定网页包 |
| `npm run artwork -- --example=AStitchShort` | [制作三语商店图](docs/ARTWORK.md)，可换画笔和画幅，离线核对小图与透明标题 |
| `npm run example` | 按正式版的存档编号与导出方式构建一份样作，默认《少了一寸的影子》 |
| `npm run tour -- --html=game.html --route=route.json --cut=edit.json` | 按实际步骤[剪辑实机预告片](docs/TOUR.md#用同一条路线剪一支预告片)，可加 `--shot-scale=3` 同时输出高清截图。需要 FFmpeg |
| `npm run tour:verify -- --html=game.html --route=a.json --route=b.json` | [逐条复查同一玩家页](docs/TOUR.md#批量核对一份玩家网页)上的多个分支，保留停止画面和未执行的条件，可加 `--words` 或 [`--timeline`](docs/TOUR.md#从画面标记找到实机片段) |
| `npm run tour:translate -- --route=one.json` | 生成[解说与语言对照表](docs/TOUR.md#为同一批路线准备多种语言)，保留同一套操作和判定 |
| `npm run tour:locales -- --report=dist/verify-AAA --report=dist/verify-BBB` | [按步骤并排看多语截图](docs/TOUR.md#并排校对已经录完的不同语言)，保存校对记录和意见 |
| `npm run tour -- --html=game.html --reference=dist/verify-AAA/01 --shot-scale=3` | 用[已核对的相册](docs/TOUR.md#用已核对的相册再导出)重新取图或剪片，定位帧、状态和原图差异 |
| `npm run tour:compare -- --before=old.html --after=new.html --route=old.json` | [对照两个版本](docs/TOUR.md)的可见状态和标记图，定位短暂的分歧和画面变化 |
| `npm run tour:study -- --before=old --after=new` | [比较多轮测量](docs/TOUR.md)的中位数、范围与逐轮数据，可切换场景阶段、回调和刷新间隔 |
| `npm run tools:pack` | 单独打包录制器和发行准备页。可选附带一份玩家 HTML 与最多 24 条[试玩路线](docs/TOUR.md) |
| `npm run recorder` | 生成独立的中英日[路线录制页](docs/TOUR.md)，可选附带玩家网页与路线 |
| `npm run tour -- --html=game.html --route=route.json` | 用本机 Chromium 复现输入、导出逐步状态和画面，加 `--movie` 可用 FFmpeg 生成带声音和章节的视频 |
| `npm test` | 规则、剧情分支、输入、动画、栅格、音频、回放和存档测试 |
| `npm run smoke` | 对剧情、工作台和调试版执行真实浏览器测试，页面载入后断网 |
| `npm run test:addons` | 断网加载第三方插件，导出气泡、诊断与翻译，验证卸载和故障恢复 |
| `npm run test:tidefold` | 断网翻转镜头、跳台取信、双敌战斗、过场、读档和返航 |
| `npm run test:nightline` / `npm run test:compact` | 用键盘和触屏通关普通与压缩单页，验收存读档和后续剧情 |
| `npm run test:maker` | 断网编辑、预览追击、回放、导出，验收单页和用 ZIP 重新构建的游戏 |
| `npm run test:starter` | 在临时目录安装实际引擎包，编译独立项目并断网通关 |
| `npm run docs` | 从公开声明与 Doxygen 风格的注释生成 [API 手册](docs/API.md)与[事件索引](docs/SIGNALS.md) |
| `npm run check:guides` | 编译创作指南中的 TypeScript 示例并检查仓库内链接，需要先构建库 |
| `npm run verify` | 执行格式、构建、文档、测试、浏览器、独立模板和素材接入验收 |
| `npm run bench:suite` | 在本机依次测量整页、视角切换、弹幕、事件与寻路，生成三轮 JSON 和 CSV |
| `npm run bench:navigation` | 在三种尺寸的石柱地图中测量寻路时间与路线长度，见[测试条件](docs/PERFORMANCE.md) |
| `npm run bench:world` | 测量三个视角与三段切换的帧间隔和主线程耗时 |
| `npm run bench:game` / `npm run bench:browser` / `npm run bench` | 分别测整页、弹幕加画布和独立模拟。见[实测条件](docs/PERFORMANCE.md) |
| `npm run release:pack` | 从干净的 Git 提交验证并打包全部单页、库、模板、插件和离线套件，输出到 `artifacts/v版本号/` |

浏览器测试需要 Chromium 或 Chrome，可用环境变量 `CHROME_PATH` 指定可执行文件。提交改动前请运行 `npm run format`、`npm run build` 和 `npm run docs`。请修改 `src/`、`starter/` 和 `tools/` 中的源文件，根目录纳入 Git 的两个 HTML 会自动重建。

## 准备登记和上架

参考代码前可查[四个研究项目的声明](docs/PUBLISHING.md#四个研究项目的声明)。分别核对源码、人物、图像、字体和音乐的许可范围，尤其留意可编辑模板的再分发条件。

用当前分支源码运行 `npm run launch:guide`，打开 `dist/launch-guide.html`。按产品、国家或地区、商店和实际功能生成[办理清单](docs/LAUNCH.md)，查看官方入口、试算官费，或下载中英文接洽提纲。工作记录只保存在本机。登记和平台要求另见[发行手册](docs/PUBLISHING.md)与[分地区核对](docs/MARKETS.md)。

## 许可

计划登记或发行游戏时，先看[权属、登记和发行指南](docs/PUBLISHING.md)与[分地区发行手册](docs/MARKETS.md)。在一幕剧场里可以分别导出网页包与内部核对包。请把内部表格、草稿、合同和凭证留在自己的资料库中。

ProjectUltra 是独立的非官方同人创作工具。引擎、示例剧本、原创绘图与合成音频代码使用 [MIT 许可](LICENSE)。Fusion Pixel Font 及其字形来源的许可见 [src/fonts](src/fonts/)，构建时会随单页嵌入。一幕剧场使用 [fflate](https://github.com/101arrowz/fflate) 在本地打包 ZIP，MIT 许可随创作页附带。项目不包含官方游戏代码、角色贴图、原声或剧情。发布自己的作品前，请核对新增素材的使用与署名要求。
