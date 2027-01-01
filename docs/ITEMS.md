# 背包、寄存与商店

先从[裁缝铺](STITCH.md)玩一次。门口的线、一句对话、背包里的一件装备和战斗里的一项行动，各有自己的状态。需要它们互相影响时，在条件或回调里连接。

## 在一幕剧场里开一家店

1. 打开「物资与商店」，准备随身和寄存容量。添加消耗品、材料、重要物品和装备，给装备选择部位及可穿戴的队员。分别填写战斗与地图的回复量。
2. 添加店铺，放上商品。标价和限购跟店铺走。回售补货适合租借品。一次性纪念品可以保持售罄。把地图物件的用途切到商店，选中店铺。要单独设置寄存箱，再放一个寄存物件。
3. 需要店铺演出时启用「使用店主、话题与加工」。设置问候、声线、语速、店景的待机与说话片段。暂停店主时仍保留原配置。为各语言填写同一话题的标题和正文。
4. 新增一个话题，再让一张配方只在听完话题后开放。配置支付和产物，分别设好件数。尝试中途离店、重新读完、取消确认、材料不足和正常成交。交易成功后发出信号，地图可以监听它。
5. 选中一个房间事件，增加物资条件。分别检查角色身上、随身栏和寄存栏。让动作成功和失败各发一条不同的消息，给物件或另一个事件接收。用准备好的测试档调换顺序试试。

`Draft.supplies` 是可选目录。没有这个字段的旧稿沿用原有设置。创作器使用物品和装备编号，改显示名、语言与位置时保留编号。删除被引用的条目前，先核查初始装备、货架、战果、掉落、条件与配方。**复制一件东西**与**修改原有条目**对存档有不同含义。

## 最小的 TypeScript 柜台

这家店收一卷线做一个结。把下面的项目交给自己的播放器或按[项目接入](AUTHORING.md)组织入口。店主通过插件接管 desk，其他柜台保持原来的菜单。

```ts
import { Game, I18n, type Project } from 'project-ultra'
import { shopkeepers, playerMessages } from 'project-ultra/player'

const project: Project = {
  id: 'loom',
  gold: 16,
  inventory: { pocket: 2, storage: 3, access: 'point' },
  heroes: [{ name: '苏', hp: 30, attack: 4, skills: [] }],
  items: [
    { id: 'thread', name: '线', kind: 'material', count: 1, heal: 0 },
    { id: 'knot', name: '结', count: 0, heal: 4, fieldHeal: 9 },
  ],
  rooms: [{
    id: 'room',
    spawn: { x: 60, y: 80 },
    npcs: [{
      id: 'keeper', name: '禾', x: 108, y: 80,
      lines: [{ text: '补什么？', shop: 'desk' }],
    }],
  }],
  shops: {
    desk: {
      name: '针线箱',
      stock: [{ item: 0, price: 5, quota: { id: 'thread/day', max: 2, returns: true } }],
    },
  },
  encounters: {},
}
const game = new Game(project, undefined, new I18n('zh-CN', playerMessages))
const known = (g: Game) => g.world.has('desk/lesson')
game.plugins.install(shopkeepers({
  desk: {
    greeting: '有线就能打个结。',
    topics: [{
      id: 'learn', label: '打个结', read: known,
      lines: ['绕个圈。', '线头从里面穿回来。'],
      heard(g) { g.world.record({ set: 'desk/lesson' }) },
    }],
    recipes: [{
      id: 'make', label: '照着做一次', visible: known,
      trade: { pay: [{ item: 'thread' }], receive: [{ item: 'knot' }] },
    }],
    rows(g, page, defaults) {
      if (page !== 'home') return defaults
      return [...defaults, {
        key: 'bell', label: '摇铃',
        select({ say }) { say([known(g) ? '咔嗒。' : '它没响。']) },
      }]
    },
  },
}))
```

可在 `rows` 中按剧情改变顺序、增减服务或打开自定义页。`select` 收到 `open`、`say`、`leave`、`notice` 和当前活动。行的 `key` 在本页唯一。要确认价格时提供 `confirm.question` 与对应条件的 `confirm.token`，任何影响支付的条件有变化都应改变 token。报价和列表可在每帧重算，写档与扣款放在明确的执行回调里。

## 怎么判断还能不能放下

| 操作 | 结果 |
| --- | --- |
| `game.stock.pocket`、`game.stock.storage` | 查看已用、容量和可用件数。省略随身上限时不限制总件数。寄存容量默认为零 |
| `game.stock.count(i)` | 随身和寄存合计，不含待领。第二参数可以指定 `pocket`、`storage` 或 `total` |
| `game.stock.plan(i, n)` | 预览一批物品的去向。数量无效或放不下时返回 `undefined`。预览没有占位效果 |
| `deposit(i, n)`、`withdraw(i, n)` | 在 `game.stock` 上手动寄存或取回。每次整批处理，返回是否成功 |
| `pending(i)`、`collect(i, n)` | 查看和补领因不可重试的发放留下的数量。补领到随身栏，放不下时等待下一次 |
| `give(i, n)` | 从随身栏交出道具或重要物品。不会触发治疗 |
| `game.stockLeft(row)` | 查询当前柜台的行。无限购返回 `Infinity`，没有柜台或无效行返回 `undefined` |

`i` 和 `row` 均从 0 起。普通物品按**件数**占位。装备独立管理。`kind: 'material'` 与消耗品共用容量，可以寄存和交易。在地图和战斗里都不能直接使用，`heal` 设为 0。`kind: 'key'` 不占消耗品容量，战斗中无法使用。`pocketOnly` 拒绝手动寄存和自动转存。`overflow: 'refuse'` 关闭自动转存，手动存取依然可用。`access` 选择内置入口，`menu` 在背包，`point` 在存档点，`custom` 由剧情自己安排。

## 一次收齐，再把成品放回去

```ts
import type { Game, Exchange } from 'project-ultra'

function repair(game: Game) {
  const cost: Exchange = {
    pay: [{ item: 'thread', count: 1 }, { gold: 2 }],
    receive: [{ item: 'knot' }],
  }
  if (!game.previewExchange(cost)) return false
  return game.exchange(cost)
}
```

这里先在副本中扣材料，再试放成品。背包恰好满了，交一卷线腾出的空间仍可以接住一个结。金币、随身物品和未穿戴装备可以混用。寄存、穿戴和待领里的东西不会被悄悄扣走。默认有一件放不下就整笔失败。确实允许事后补领物品时显式设 `defer: true`。

预览和真正成交之间可能发生新事件。用实际返回值或 `campaign:after` 决定是否记账。交易保证这笔引擎资源变更完整，回调里另写的存档、网络请求和界面效果不在回退范围内。

- **跨店限购。** 同一 `quota.id` 的货架共享销量，使用一致的配额配置。`returns` 允许回售补货。剧情可以用 `game.restock(id)` 补齐已售数量，传入第二参数只补指定件数。
- **报价。** 使用 `game.quote('buy', row)`。把显示过的价格传入 `game.buy(row, price)`，价格变化会拒绝旧报价。`game.sell(row, 'storage', price)` 可卖出寄存的商品。库存、购买和普通物品数量分别保存。
- **存档。** 启用稳定编号时，物品表和装备表各自统一填完 `id`。不要把旧编号给另一件货。重排表时更新仍使用下标的剧情和货架。先用[存档兼容测试](../tests/inventory-storage.test.mjs)的思路验证实际旧档。

## 对外观、流程和事件分别动手

`shopkeepers` 接管指定柜台，支持房间重进和店内读档。想针对一段剧情临时启用，可以在店开门后调用 `storefront(game, options, scope)`。`scene` 只画店景，`draw` 可以调用默认绘制再加内容，也能替换整层。自定义 `layout` 时同步给出行、翻页、返回、正文与确认的命中矩形。`size`、`font`、`measure` 和 `sound` 负责字形与声音。

写长对白时用一个空行分隔段落。店面默认开启[整段翻页](I18N.md)，一句短答能在下页完整放下时，店主会等玩家翻页后再讲。要连续排入每一行，可在店面选项设置 `keepParagraphs: false`。交易确认和商品详情等不带语速的内容，翻页后也会整页显示。

| 事件 | 合适的用法 |
| --- | --- |
| `store:focus` | 光标切换时改变店主表情、试穿外观或局部音色 |
| `store:before` | 在选择、询问或提交之前拦截。用 `stage` 区分 `choose`、`ask`、`commit` |
| `store:line` | 显示下一句前改文字、速度与声线 |
| `store:heard` | 玩家读完最后一句后做反应。中途退出不会触发 |
| `store:result` | 读取阶段和成功状态。只统计提交时同时检查 `stage` 和 `success` |
| `storage:before`、`campaign:before` | 前者能改存取数量，后者控制最终交易。向店外脚本开放时同样要检查资源 |

地图事件中的 `quantity` 观察当前数量，`trade` 响应成交。`transfer`、`equip`、`unequip`、`exchange` 复用同一套执行逻辑。动作的 `onDone` 与 `onFail` 表示本次执行结果。启动路线成功只代表角色接单，等待真正抵达要看旅程状态或路标。

深入看[交易结算](../src/engine/exchange.ts)、[库存](../src/engine/stock.ts)、[商店会话](../src/player/store/session.ts)、[界面类型](../src/player/store/model.ts)、[创作器适配](../src/maker/project/supplies/front.ts)和[柜台交互测试](../tests/storefront.test.mjs)。另见[连续剧情](CAMPAIGN.md)、[创作器](MAKER.md)、[事件目录](SIGNALS.md)。
