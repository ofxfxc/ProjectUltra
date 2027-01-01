# 编写连续剧情

需要限购、寄存、合成或单独替换店铺界面，见[物资与商店](ITEMS.md)。

在 `Project` 中配置角色、商品、房间和遭遇，交给 `new Game(project)`。金币、队伍状态和故事进度随实例独立保存。所有数组下标从零开始。下面的配置可直接加入现有项目，保留自己的 `heroes` 和 `encounters`。

```ts
import { Game, type Project } from './src/engine/index.ts'
import { project } from './src/example/project.ts'

const story: Project = {
  id: 'harbor-1',
  heroes: project.heroes,
  locales: project.locales,
  encounters: { moth: project.encounters.moth },
  gold: 12,
  items: [{ name: '面包', heal: 20, count: 1 }],
  gear: [
    { name: '竹剑', slot: 'weapon', attack: 5 },
    { name: '皮甲', slot: 'armor', defense: 2 },
  ],
  shops: {
    port: {
      name: '码头商行',
      heal: 3,
      stock: [{ item: 0, price: 4 }, { gear: 0, price: 8 }, { gear: 1, price: 6 }],
    },
  },
  rooms: [{
    id: 'dock',
    spawn: { x: 100, y: 320 },
    npcs: [
      {
        id: 'merchant', name: '店主', x: 150, y: 320,
        lines: [
          { text: '看看货架吗？', choices: [{ text: '好', shop: 'port' }, { text: '下次吧' }] },
          { text: '一路顺风。' },
        ],
      },
      {
        id: 'chest', name: '旧木箱', x: 280, y: 320, hiddenBy: 'opened',
        lines: [{
          text: '箱底放着两块面包和五枚金币。',
          set: 'opened', reward: { gold: 5, item: 0, count: 2 }, add: { seals: 1 },
        }],
      },
      {
        id: 'guide', name: '向导', x: 480, y: 320, touch: 44,
        lines: [
          { text: '先找找旧木箱。', when: { variable: 'seals', max: 0 } },
          {
            text: '准备好了吗？', requires: 'opened', unless: 'complete',
            choices: [
              {
                text: '开始', encounter: 'moth', set: 'complete',
                onSpare: 'friend', onDefeat: 'defeated', reward: { gold: 8 },
              },
              { text: '稍后' },
            ],
          },
          { text: '它决定陪你走一程。', requires: 'friend' },
          { text: '岸边又安静下来了。', requires: 'defeated' },
        ],
      },
    ],
  }],
}
const game = new Game(story)
```

若示例项目中的遭遇已改名，请将 `moth` 换成你在 `encounters` 中登记的键。绘图时从 `game.world.npcs` 读取可见对象，按各自的 `id` 选用素材。地图逻辑不会自动为新角色添加图像。

## 对话和条件

- `requires` 检查已有标记。台词的 `unless` 与 NPC 的 `hiddenBy` 在已有标记时隐藏对应内容。
- `set` 添加标记，`clear` 清除标记。使用 `game.world.has('opened')` 查询。一次性宝箱需要配置对应的隐藏或跳过条件，否则重复交互会再发一次奖励。
- `add: { seals: 1 }` 累加整数变量，允许负数。未定义时 `game.world.value('seals')` 返回零。台词、NPC 和出口都支持 `when: { variable: 'seals', min: 1, max: 3 }`。上下限均包含端点，可以只写其中一个。
- 条件 `when` 还能用 `{ flag: 'opened' }`、`{ not: 条件 }`、`{ all: [条件1, 条件2] }` 或 `{ any: [条件1, 条件2] }` 组合。选项本身也接受条件，因剧情进度隐藏的选项不会占用选择位置。
- 通过 `choices[i].lines` 嵌入子剧情，结束后接回原对话。确认后先执行本行事件，再执行选项事件，最后检查下一行条件。对话可选 `portrait`、`voice`、`speed`，由宿主决定表现。
- `touch` 是自动触发距离，以脚底中心的像素距离计算。跨入范围时触发一次，再次进入可重复触发。普通 NPC 推荐至少 20 像素，地面机关可加 `passable: true`。出生时已在范围内不会自动触发。

通过 `when.test` 可在数据条件之外编写自定义谓词。它应当只读，因为显示、按键与确认会多次检查。提交时使用 `run` 或 `emit`，后者接受 `user:` 开头的事件名。调用顺序与传入类型见[事件手册](EVENTS.md)和[剧情适配器](../src/engine/world/narration.ts)。

## 奖励与战斗

`reward` 支持 `gold`、`item`、`gear`、`count` 和 `heal: true`。物品和装备使用各自的目录下标，`count` 默认各一件，金币不乘数量。治疗会恢复全队。商店事件在调用 `game.closeShop()` 后执行。遭遇事件在玩家确认胜利后执行，战败不会消耗背包物品、提交奖励或写入本次标记。全部敌人被饶恕时写入 `onSpare`，至少一个敌人被击倒的胜利写入 `onDefeat`。

战斗胜利与剧情撤离默认提交可用的剩余生命、消耗品和脚本记忆。撤离使用 `battle.leave({ id, keepHP, keepItems, keepMemory })`，三个布尔开关分别允许丢弃对应变化。撤离不会触发胜利奖励。失败和重试恢复战前脚本记忆、剧情延迟信号与事件随机位置。`battle:result` 在提交之前，`battle:closed` 在地图恢复后。后续对白若要区分多种撤离路线，可读 `battle.departure?.id`，然后决定要和谁互动。

## 菜单接口

表中的操作方法返回布尔值。返回 `false` 时界面可提示余额不足、背包缺货、生命已满或操作不可用。剧情战斗期间锁定场外操作。

| 操作 | 含义 |
| --- | --- |
| `game.shop` | 当前打开的商店及其货架，关闭时为 `undefined` |
| `game.buy(0)`、`game.sell(0)` | 交易货架第 0 项。卖价为当前标价的一半向下取整，只能卖未穿戴库存 |
| `game.heal()` | 按商店的 `heal` 价格恢复全队。无该字段时不提供服务 |
| `game.closeShop()` | 关闭商店并继续对白 |
| `game.use(0, 1)` | 给队员 1 使用道具 0，满血不消耗 |
| `game.equip(1, 0)` | 给队员 1 穿戴装备 0，旧装备自动放回库存 |
| `game.unequip(1, 'weapon')` | 卸下武器，防具槽位为 `armor` |

界面从 `game.gold`、`game.bag`、`game.gear` 和 `game.equipped` 获取余额、道具、未穿戴数量和各角色槽位。换装会按配置重新计算 `game.party` 的攻击与防御。装备攻击作用于普通攻击。防御先抵消伤害，剩余至少一点，再应用回合防御。

开启 `armorSlots: 2` 后，角色可同时穿戴 `weapon`、`armor`、`armor2`。两个防具槽使用同一类目录。给单件装备加 `wearers: ['loy']` 可以限制使用者。`game.fits(0, 1, 'armor2')` 只检查适用性。`game.outfit(0, 'armor2', 1)` 预览穿戴结果，省略末项预览卸下。用 `game.equip(0, 1, 'armor2')` 消耗一件库存。装备的 `grazeBonus` 会与全队和本波的设置合并。

### 让背包识别一支更大的队伍

左侧卡片按每组三人翻页，右侧每页五条。进入装备页时跟随当前成员。治疗页按 `PanelEntry.member` 指定的**固定队伍下标**定位卡片，调整选项顺序也不会把药用给另一人。点左卡只移动治疗焦点，按确认或点右侧条目才会使用物品。在背包页点队员卡直接进入装备页。插件增添的列表也可以填写 `member`。

```ts
import type { Game } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function outfit(game: Game) {
  const scope = game.world.scene
  scope.on('panel:tab', ({ data, cancel }) => {
    if (data.to === 'gear' && game.party[data.member].hp === 0) cancel()
  })
  styles.bagCard.patch(scope, (card, { focused }) =>
    focused ? { ...card, x: card.x + 5, color: '#ffda6a' } : card,
  )
}
```

`panel:tab` 可修改 `to` 和 `member`。取消后原页和选项保留，切换成功时按先后顺序收到原成员的 `panel:close` 和新成员的 `panel:open`。`styles.bagCard` 计算的位置同时影响绘制和指针。可用 `layers.bagCard.wrap` 和 `paintInventoryCard` 替换一张卡的全部内容。`player.story.inventory.cards(game)` 只读出当前能点到的卡片，不触发选择。

### 交易、报价和子页

`game.quote` 和 `game.prices.patch` 共用同一套报价，展示价格和最终扣费应从相同上下文计算。使用 `campaign:before` 取消一项交易或奖励，成功后才会发出 `campaign:after`。手动授予资源使用 `game.award`。不要在同一结算回调中递归发起另一笔交易。

`game.panels.patch` 可以插入条目，指定 `key`、`label`、`meta`、`hint` 与 `accept`。用 `open('user:…')`、`back()`、`close()` 和 `notice()` 导航，监听 `panel:before`、`panel:focus` 等事件。见[行旅手记源码](../addons/field-notes.mjs)和[插件手册](PLUGINS.md)。

## 招募、隐藏事件与重试

- 在 `project.recruits` 声明物种。例如 `sniplet: { name: '@snip.solo', need: 2 }`。多个敌人可共享 `recruit: 'sniplet'`。累计饶恕和安抚两只后添加 `joined.sniplet`。默认击败或冻结任意一只会移除该标记并写入 `lost.sniplet`。希望以后仍有机会招募时配置 `forgiving: true`。
- `game.recruits` 返回物种快照。`world.value('battle.wins')` 按战斗计数，`battle.spared`、`battle.pacified`、`battle.frozen`、`battle.defeated` 按敌人计数。物种计数使用 `recruit.物种ID.结果`。建议把这些名字留给引擎。
- 同一场胜利中，只要发生冻结就可写入 `onFreeze`，发生安抚就可写入 `onPacify`。这两类额外结果能与 `onSpare` 或 `onDefeat` 同时存在。例子见[月台和车厢](../src/example/railway/chapter.ts)。同一种敌人有多个结局时，检查条件是否互斥。
- 战败后 `game.retry()` 从原检查点重新开始。可在遭遇中配置 `retryAid`，到达门槛时 `battle.aid` 可用，再由玩家选择 `game.retry(true)`。工作台的独立遭遇和练习不会发放剧情奖励。

## 保存、升级和回归

测试升级时，先用已发布的游戏导出真实进度，保留文件原样。新版导入后在模拟时钟继续前再次导出，就能把地图、队员、巡逻坐标和分支逐项对照。再走一条新路线，存读一次，检查旧进度是否还能访问新内容。见[本篇和短篇的跨版本测试](../tests/upgrade.test.mjs)及[两个旧版样本](../tests/saves/)。

把 `JSON.stringify(game.save())` 交给宿主选定的存储介质。读取时调用 `game.restore(JSON.parse(text))`，检查返回值。商店可原地续接，战斗会从战前检查点重新开始。原来没有经济字段的存档使用项目的初始金币和库存。示例宿主提供三个槽位及 JSON 导入导出，见 [settings.ts](../src/settings.ts)。浏览器限制本地存储时，请使用固定网址游玩。

`Project.id` 隔离不同作品。`GameSave.version` 由引擎维护，`revision` 表示当前项目已应用多少次迁移。改动旧目录顺序、房间标识或对话结构时，可以在 `migrations` 的末尾添加函数。例子假设旧项目只有一种物品，新版本又在末尾增加一种。

```ts
import type { Migration } from 'project-ultra'

const appendTea: Migration = (save) => {
  if (save.items.length !== 1) throw Error('无法识别旧道具目录')
  save.items.push(0)
}
```

若上一版还没有迁移，使用 `migrations: [appendTea]`。此后保留已发布的步骤与顺序。引擎在副本上逐步升级、检查地图和战斗状态。不同作品、未知版本、比当前游戏更新的存档、步骤抛出异常或内容无效都会使 `restore` 返回 `false`。宿主仍需捕获 JSON 解析错误。

[地图与追逐](WORLD.md) · [一次性奖励测试](../tests/campaign.test.mjs) · [装备测试](../tests/equipment.test.mjs) · [迁移测试](../tests/migrations.test.mjs) · [两章四个结局](../tests/journey.test.mjs)
