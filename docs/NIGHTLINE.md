# 03:17 · 夜间回线

[下载离线单页](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.11.0/ProjectUltra-v0.11.0-nightline.html) · [事件手册](EVENTS.md) · [插件](PLUGINS.md) · [演示工程](../src/example/relay)

白鸥号已经停航很久了。凌晨三点十七分，中继站接到了它的最后一通电话。接线员守着七秒钟的录音，等一个从来没有来取件的人。

![中继站的夜班码头，接线台旁有一本值班簿，邮差正在巡逻](images/station-open.png)

## 第一次游玩

独立单页会直接从中继站开始。也可以在《借来的明天》里到星灯码头右侧接电话。两个入口使用不同的存档位置。方向键移动，Z 或回车确认，X 取消，触屏可点按。建议先读一次左侧的值班簿，再去接线台。想看全部机关，就在第一轮先点「仁慈」。

| 选项被拔走 | 在信号经过亮框时接线 |
| --- | --- |
| ![索影从仁慈子菜单拔走逃跑选项](images/line-theft2.png) | ![接线时按信号节拍校准](images/line-sync.png) |
| **各自选择目标和说话方式** | **落铃和插头共用战场** |
| ![短句的彩色气泡与说话者](images/line-speech3.png) | ![两种弹幕同时逼近心形](images/line-wave199.png) |

<details>
<summary>玩法提示与战后分支，含剧透</summary>

- 「逃跑」在这场战斗的「仁慈」子菜单里。第一次打开时索影会拔掉它。用「行动 → 接线」对准至少两声铃，等行动结算后就能再次逃跑。让其中任一名接线员离场也能解除封锁。提前接通可以避免拦截。
- 「接线」三声全中能直接将目标的饶恕值升到 100%，同时为全队恢复 8 点生命。X 可取消操作重新选。如果不想做节奏判定，可以选各自的第一种行动多次，再饶恕。
- 读过值班簿后，「仁慈」里会多出「拨分机 317」。同一轮只能占用一次。撤回队员的指令会腾出线路。
- 战斗结束时会留下磁带、发条或冰环。逃跑不算胜利，回到接线台可以再次进入战斗。第二轮注意四个方向和旋转后的边界。
- 查验接线台右侧的物证。等穿黄色雨衣的邮差走近，观察她抱信的动作。搭话并问名字。完整的磁带可以一起听，损坏的录音需要检查物证并读过值班簿才能尝试修复。还可以把录音直接交还，或者以后再决定。
- 天亮以后从左侧离开，到码头寻找回信。保存、读档或换房间后，邮差见过的物证、玩家的选择和信件都会保留。

</details>

## 拆开这场戏

| 问题 | 在哪里改 |
| --- | --- |
| 从地图进入战斗，改出现条件和分支 | [station.ts](../src/example/relay/station.ts) 中的 `lines`、`when`、`choices`、`emit` 和模板 |
| 谁知道哪些事 | [connections.ts](../src/example/relay/connections.ts) 监听房间、世界感知、对白结束和战斗结果 |
| 每个人如何选招、选目标、说话 | [encounter.ts](../src/example/relay/encounter.ts) 为两名敌人装配独立 `brain` 和 `setup` |
| 如何在一个动作之前或之后做手脚 | [intercept.ts](../src/example/relay/intercept.ts) 监听 `menu:open` 和 `menu:after`，按键名取真实按钮位置 |
| 如何让玩家参与行动结算 | [switchboard.ts](../src/example/relay/switchboard.ts) 在 `plan:before` 暂停确认，按铃声计分后带 `Command.data` 重新提交 |
| 联合发射、旋转战场与定向格挡 | [waves.ts](../src/example/relay/waves.ts) 里四个独立工厂，工作台第 5、6 项由两个回合的策略合成 |
| 受击、抬手、表情、背景与粒子 | [pose.ts](../src/example/relay/pose.ts)、[art.ts](../src/example/relay/art.ts) 和 [night-stage.ts](../src/example/relay/night-stage.ts) |
| 过场、局部角色动画与日夜变化 | [film.ts](../src/example/relay/film.ts)、[courier.ts](../src/example/relay/courier.ts) 和 [dock.ts](../src/example/relay/dock.ts) |
| 电话机的声音、片头和独立入口 | [receiver.ts](../src/example/relay/receiver.ts)、[cover.ts](../src/example/relay/cover.ts) 和 [edition.ts](../src/example/relay/edition.ts) |

### 让上一级菜单也能触发事件

`EncounterSpec.commands` 的默认值是通用战斗指令。作者可以复用内置行为、编写嵌套列表、直接执行函数。这里的 `mercy` 和 `flee` 都是示例工程自己定的键。其他项目可以把离开战斗放进道具、地图出口或对白。

```ts
import type { CommandSource, EnemyLife } from 'project-ultra'

export const commands: CommandSource = [
  'attack', 'act', 'magic', 'item',
  { key: 'mercy', text: '仁慈', icon: 'spare', children: [
    'spare',
    { key: 'flee', text: '撤离', run: ({ battle }) => battle.leave({ id: 'return' }) },
  ] },
  'defend',
]

export function intercept({ battle, scope }: EnemyLife) {
  scope.on('menu:open', () => {
    const lock = scope.fork()
    battle.commands.patch((items, ctx) =>
      ctx.path.includes('mercy') ? items.filter(item => item.key !== 'flee') : items,
      lock)
    lock.after(3, () => lock.dispose())
  }, { target: 'mercy', when: e => e.data.battle === battle, once: true })
}
```

将 `intercept` 设为敌人的 `setup`。上例在进入子菜单前就隐藏一个条目，三秒后自动恢复。正式示例等到 `menu:after` 才取得屏幕上按钮的实际坐标，先把它从列表里移除，再画一段拉走插头的动画。触碰原位置无法选到已移除的条目。演出和限制绑定到同一个子作用域。

### 让敌人彼此认识

两位值班员有各自的 `agent.memory`、随机流、出招工厂、立绘和受击动作。`enemy:leave` 会告诉同一场中的其他人离场原因。被饶恕与遭到击败、冰封后的态度不同。生气时会盯住最强的队员，还能施加两回合的干扰。每位敌人能从 `previous.bySource[index]` 读到上一轮自己发出的弹幕被完美格挡了几次。要按队形重新分配意图，可写 `EncounterSpec.coordinate`。

共同战场只有一副边界和一个玩家控制器。要叠加的波次需要兼容的初始边界、心形模式等参数。用不同的启动延迟、发射位置和轨迹区分攻击者。真正要切换模式时，让双方约定谁来操作战场，避免在同一帧给出相互冲突的指令。

### 让结果留在地图上

`battle:result` 根据每个参战者的结局写入剧情数据，并通过 `world.place` 留下一个带标签的对象。`watch` 只关心邮差与该类对象的空间关系。`sense:enter` 更新她知道的事，地图画笔和对白条件再读取同一份状态。即使作者换成锁住的门、另一名路人或其他故事，也可以沿用这条数据流。

[键盘和触屏通关测试](../tests/nightline.mjs) · [战后分支与读档](../tests/nightline.test.mjs) · [两名敌人的独立测试](../tests/relay.test.mjs) · [实战回放对照](../tests/live-waves.test.mjs)
