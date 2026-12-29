# 编写连续剧情

在 `Project` 中配置角色、商品、房间和遭遇，交给 `new Game(project)`。金币、队伍状态和故事进度随实例独立保存。所有数组下标从零开始。下面的配置可直接加入现有项目，保留自己的 `heroes` 和 `encounters`。

```ts
import { Game, type Project } from './src/engine/index.ts'
import { project } from './src/example/project.ts'

const story: Project = {
  ...project,
  id: 'harbor-1',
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
- 通过 `choices[i].lines` 嵌入子剧情，结束后接回原对话。确认后先执行本行事件，再执行选项事件，最后检查下一行条件。对话可选 `portrait`、`voice`、`speed`，由宿主决定表现。
- `touch` 是自动触发距离，以脚底中心的像素距离计算。跨入范围时触发一次，再次进入可重复触发。普通 NPC 推荐至少 20 像素，地面机关可加 `passable: true`。出生时已在范围内不会自动触发。

## 奖励与战斗

`reward` 支持 `gold`、`item`、`gear`、`count` 和 `heal: true`。物品和装备使用各自的目录下标，`count` 默认各一件，金币不乘数量。治疗会恢复全队。商店事件在调用 `game.closeShop()` 后执行。遭遇事件在玩家确认胜利后执行，战败不会消耗背包物品、提交奖励或写入本次标记。全部敌人被饶恕时写入 `onSpare`，至少一个敌人被击倒的胜利写入 `onDefeat`。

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

## 保存与验证

把 `JSON.stringify(game.save())` 交给宿主选定的存储介质。读取时调用 `game.restore(JSON.parse(text))`，检查返回值。商店可原地续接，战斗会从战前检查点重新开始。原来没有经济字段的存档使用项目的初始金币和库存。改变目录顺序、房间标识、剧本结构或遭遇键时，应迁移旧存档或更新 `Project.id`。

运行 `node --test tests/campaign.test.mjs` 验证交易、奖励、战斗结果和存读档。运行 `node --test tests/chapter.test.mjs`，可验证示例章节从码头、夜市到钟塔的两种结局。
