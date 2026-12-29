# ProjectUltra API

由源码注释自动生成。修改源码后运行 `npm run docs` 更新。

## [src/engine/arena.ts](../src/engine/arena.ts)

### `Point`

灵魂中心、弹心或指针目标的绝对坐标。

```ts
export type Point = {
    x: number;
    y: number;
};
```

### `Box`

战斗框的四条内边界。

```ts
export type Box = Readonly<{
    left: number;
    right: number;
    top: number;
    bottom: number;
}>;
```

### `Shot`

发射参数。dx、dy 是初速度，ax、ay 是加速度。kind 由宿主解释。

```ts
export type Shot = Point & {
    dx: number;
    dy: number;
    ax?: number;
    ay?: number;
    radius?: number;
    damage?: number;
    kind?: string;
};
```

### `Bullet`

活动弹体。age 为飞行秒数，grazed 标记是否已触发过擦弹奖励。

```ts
export type Bullet = Required<Shot> & {
    age: number;
    grazed: boolean;
};
```

### `Pattern`

每个物理步开始时执行，可调用 arena.emit 或改变已有弹体的速度。

- 参数 `arena`　本轮战斗框，首步的 time 为 0。每轮用独立闭包保存发射计数。
- 参数 `dt`　此步时长，通常为 1/120 秒，末步可能更短。

```ts
export type Pattern = (arena: Arena, dt: number) => void;
```

### `ArenaOptions`

单轮配置。速度以像素每秒计，重力以像素每二次方秒计。

```ts
export interface ArenaOptions {
  box: Box;
  duration: number;
  pattern?: Pattern;
  mode?: 'free' | 'gravity';
  start?: Point;
  speed?: number;
  radius?: number;
  invincibility?: number;
  grazeRadius?: number;
  grazeTP?: number;
  gravity?: number;
  jumpSpeed?: number;
}
```

#### `mode`

自由移动或沿地面移动并跳跃。

#### `start`

默认从框中心出发，重力模式默认从底边出发。

#### `radius`

灵魂碰撞圆半径，默认 4。

#### `invincibility`

受击后无敌的秒数，默认 1。

#### `grazeRadius`

两碰撞圆边缘之间可触发擦弹的最大间距，默认 10。

#### `grazeTP`

每颗子弹至多提供一次的 TP 数量，默认 2。

### `Arena`

在固定时间步内模拟单轮弹幕。宿主管理生命值、资源上限和视听反馈。

```ts
export class Arena {
  readonly box: Box;
  readonly duration: number;
  readonly radius: number;
  readonly mode: 'free' | 'gravity';
  readonly bullets: Bullet[];
  x: number;
  y: number;
  tp: number;
  emitted: number;
  jumps: number;
  constructor(options: ArenaOptions);
  get time(): number;
  get remaining(): number;
  get shield(): number;
  emit(shot: Shot): Bullet;
  update(dt: number, held: ReadonlySet<string>, target?: Point): {
      damage: number;
      tp: number;
  };
}
```

#### `bullets`

当前仍在飞行的弹体。通过 emit 创建新弹体。

#### `x`

灵魂中心的横坐标。

#### `y`

灵魂中心的纵坐标。

#### `tp`

本轮累计获得的擦弹 TP，不设上限。

#### `emitted`

发射与起跳次数。宿主可对比前后值来触发一次声音。

#### `constructor`

创建一轮弹幕，随后可直接发射或在首个物理步由脚本发射。

- 参数 `options`　战斗框、时限、运动参数与弹幕脚本。
- **异常**　RangeError 输入非有限、时限非正、参数为负数或边界无法容纳灵魂。

#### `time`

已完成的模拟秒数。

#### `remaining`

本轮剩余时间的比例，降到 0 表示结束。

#### `shield`

剩余无敌秒数。

#### `emit`

按给定初始状态创建弹体，默认半径 5、伤害 1、加速度 0。

- 参数 `shot`　弹体参数。位置使用与战斗框相同的绝对坐标。
- **返回值**　可由脚本继续操作的活动弹体。

#### `update`

推进模拟。自由模式按方向移动，重力模式按 up 或 ok 起跳，按住 back 减速。

- 参数 `dt`　宿主本帧经过的秒数。小于物理步的余量保留至下次更新。
- 参数 `held`　当前按住的动作集合。
- 参数 `target`　可选指针目标，优先于方向键，重力模式仅控制水平位置。
- **返回值**　本次更新新增的伤害和 TP。本轮结束后继续调用不会改变状态。

## [src/engine/campaign.ts](../src/engine/campaign.ts)

### `Slot`

每位队员可分别佩戴一件武器和一件防具。

```ts
export type Slot = 'weapon' | 'armor';
```

### `Gear`

装备目录条目。count 表示初始库存，默认为零。

```ts
export interface Gear {
  name: string;
  slot: Slot;
  attack?: number;
  defense?: number;
  count?: number;
}
```

### `Product`

商品引用道具表或装备表，价格单位为金币。

```ts
export type Product = {
    item: number;
    price: number;
} | {
    gear: number;
    price: number;
};
```

### `Shop`

商品按 stock 的顺序展示。heal 是全队恢复的价格，省略则不提供服务。

```ts
export interface Shop {
  name: string;
  stock: readonly Product[];
  heal?: number;
}
```

### `Reward`

剧情奖励。count 为每种指定物品的发放数量，默认各一件。

```ts
export interface Reward {
  gold?: number;
  item?: number;
  gear?: number;
  count?: number;
  heal?: boolean;
}
```

### `CampaignOptions`

可选的经济系统配置。未配置时仍支持原有道具。

```ts
export interface CampaignOptions {
  gold?: number;
  gear?: readonly Gear[];
  shops?: Readonly<Record<string, Shop>>;
}
```

### `CampaignSave`

装备快照只记目录索引。攻击与防御由原始配置重新计算。

```ts
export interface CampaignSave {
  gold: number;
  gear: number[];
  equipped: Partial<Record<Slot, number>>[];
}
```

### `Campaign`

统一管理菜单操作。宿主只需提供当前商店和是否处于战斗中。

```ts
export abstract class Campaign {
  readonly party: Hero[];
  readonly bag: Item[];
  abstract get shop(): Shop | undefined;
  get gold(): number;
  get gear(): readonly number[];
  get equipped(): readonly Readonly<CampaignSave['equipped'][number]>[];
  equip(hero: number, gear: number): boolean;
  unequip(hero: number, slot: Slot): boolean;
  use(item: number, hero: number): boolean;
  buy(stockIndex: number): boolean;
  sell(stockIndex: number): boolean;
  heal(): boolean;
}
```

#### `shop`

当前可交易的商店，探索和战斗时为空。

#### `gold`

钱包余额。

#### `gear`

未穿戴的装备数量，索引对应项目装备目录。

#### `equipped`

按队员顺序返回每个槽位的装备目录索引。

#### `equip`

穿戴一件库存装备。若槽位已有装备，先归还旧装备。

#### `unequip`

卸下指定槽位的装备，返回未穿戴库存。

#### `use`

在战斗外消耗一件道具治疗队员。满血时不扣除数量。

#### `buy`

按当前商店的商品序号购买一件物品。

#### `sell`

出售一件未穿戴物品，回收价为当前标价的一半向下取整。

#### `heal`

使用当前商店的全队恢复服务。全员满血时不收费。

## [src/engine/combat.ts](../src/engine/combat.ts)

### `Effect`

单体魔法效果。治疗指向队友，伤害和饶恕值可同时作用于同一名敌人。

```ts
export type Effect = {
    damage?: number;
    heal?: number;
    mercy?: number;
};
```

### `Skill`

角色的魔法配置，cost 表示所需 TP。

```ts
export type Skill = {
    name: string;
    cost: number;
    effect: Readonly<Effect>;
};
```

### `Hero`

队员配置。hp 为当前生命，省略 maxHp 时视为满血。

```ts
export type Hero = {
    name: string;
    hp: number;
    maxHp?: number;
    attack: number;
    defense?: number;
    skills: readonly Skill[];
};
```

### `Act`

可编程行动。默认使用固定饶恕值，执行时可按当前角色和目标状态返回修正值。

```ts
export interface Act {
  name: string;
  mercy: number;
  hint?: string;
  perform?: (actor: Readonly<HeroState>, target: Readonly<EnemyState>) => {
      mercy?: number;
      damage?: number;
      message?: string;
  };
}
```

### `Enemy`

敌人配置。每名敌人拥有独立的交互列表及饶恕增量。

```ts
export type Enemy = {
    name: string;
    hp: number;
    acts: readonly Act[];
};
```

### `Item`

可消耗的单体恢复道具。

```ts
export type Item = {
    name: string;
    count: number;
    heal: number;
};
```

### `HeroState`

战斗中的队员，生命为零时跳过选令，可由治疗复活。

```ts
export type HeroState = Hero & {
    maxHp: number;
    defending: boolean;
};
```

### `EnemyState`

战斗中的敌人，生命归零或被饶恕后离场。

```ts
export type EnemyState = Enemy & {
    maxHp: number;
    mercy: number;
    spared: boolean;
};
```

### `Command`

所有索引从零开始。治疗目标为队员，其余目标为敌人，防御忽略目标。

index 分别指对应敌人的交互、当前角色的魔法或背包道具。

```ts
export type Command = {
    kind: 'attack' | 'spare' | 'defend';
    target: number;
} | {
    kind: 'act' | 'magic' | 'item';
    target: number;
    index: number;
};
```

### `Plan`

已选但尚未执行的行动，actor 是队员的固定位置。

```ts
export type Plan = {
    readonly actor: number;
    readonly command: Readonly<Command>;
};
```

### `CombatPhase`

选令、敌方弹幕、胜利或失败。

```ts
export type CombatPhase = 'plan' | 'wave' | 'won' | 'lost';
```

### `Combat`

先依次为存活队员选令，统一结算后由宿主驱动敌方弹幕。

战斗持续保留队员、敌人和背包的原始索引。外部应通过方法变更状态。

```ts
export class Combat {
  constructor(party: readonly Hero[], enemies: readonly Enemy[], items?: readonly Item[], tp?: number);
  get phase(): CombatPhase;
  get party(): readonly Readonly<HeroState>[];
  get enemies(): readonly Readonly<EnemyState>[];
  get items(): readonly Readonly<Item>[];
  get plans(): readonly Plan[];
  get actor(): number;
  get tp(): number;
  get availableTP(): number;
  availableItem(index: number): number;
  canPlan(command: Command): boolean;
  plan(command: Command): boolean;
  undo(): boolean;
  resolve(quality?: number | readonly number[]): string[];
  graze(amount?: number): void;
  hit(index: number, damage: number): number;
  endWave(): void;
}
```

#### `constructor`

复制配置并建立独立战斗实例。

- 参数 `party`　按行动顺序排列的队员。
- 参数 `enemies`　初始敌人，生命必须大于零。
- 参数 `items`　初始道具列表。
- 参数 `tp`　初始 TP，取值为 0 至 100 的整数。
- **异常**　RangeError 任一阵营为空、数值越界或魔法混用了双方目标。

#### `phase`

当前战斗阶段。

#### `party`

所有队员，含已倒下的成员。

#### `enemies`

所有敌人，含已离场的敌人。

#### `items`

背包总数量，包含已预定但还未消耗的道具。

#### `plans`

本轮已选指令，按执行顺序排列。

#### `actor`

当前需要选令的队员索引，无人待选时为 -1。

#### `tp`

结算前的 TP 总量。

#### `availableTP`

扣除魔法预留后可继续使用的 TP。防御收益在本轮结算后入账。

#### `availableItem`

查询未被预定的道具数量。

- 参数 `index`　道具索引，越界时返回零。

#### `canPlan`

检查当前队员能否选取指令，不改变状态。

- 参数 `command`　预选指令。饶恕允许提前选择，在实际执行时判断是否达到 100%。

#### `plan`

为当前队员选令并预留资源，成功后自动移至下一位存活成员。

- 参数 `command`　需要复制并加入队列的指令。
- **返回值**　指令无效或资源不足时返回 false。

#### `undo`

撤销最近一次选令并释放预留资源，无可撤销指令时返回 false。

#### `resolve`

队员依次行动，直至敌方全部离场或进入弹幕阶段。目标失效时跳过并保留资源。

- 参数 `quality`　普攻时机系数，限制在 0 到 1 之间，可传统一值或按队员索引提供。
- **返回值**　行动日志。非选令阶段或尚未选完时返回空数组，保留已有计划。

#### `graze`

弹幕期间擦弹增加 TP，总量上限为 100。

- 参数 `amount`　增益点数，须为非负整数。

#### `hit`

弹幕期间命中队员。防御减半向上取整，命中获得 2 TP，全员倒下则失败。

- 参数 `index`　队员索引。
- 参数 `damage`　正整数原始伤害。无敌时间和命中频率由弹幕系统管理。
- **返回值**　实际扣除的生命，越界、已倒下或阶段无效时为零。

#### `endWave`

结束弹幕并取消防御状态，胜负已定时不会开启新回合。

## [src/engine/cutscene.ts](../src/engine/cutscene.ts)

### `Track`

一个画面轨道。at 与 duration 均以秒为单位，重叠轨道按声明顺序合成。

```ts
export interface Track<T> {
  at: number;
  duration: number;
  enter?: () => void;
  draw?: (target: T, progress: number, elapsed: number) => void;
}
```

#### `enter`

轨道开始时触发一次音效等瞬时表现。跳过演出时不补发。

#### `draw`

采样当前画面，progress 范围为 [0,1)，elapsed 为本轨已播放秒数。

### `Cutscene`

纯时间驱动的演出。通过泛型传入渲染目标，不依赖 Canvas。

可以同时叠加背景、镜头、角色和字幕。剧情进度应写在台词事件中，以允许安全跳过。

```ts
export class Cutscene<T> {
  readonly duration: number;
  constructor(...tracks: Track<T>[]);
  get done(): boolean;
  update(dt: number): void;
  skip(): void;
  draw(target: T): void;
}
```

#### `constructor`

每次播放新建实例，不共享计时或音效状态。

#### `done`

是否已经结束。

#### `update`

按顺序触发跨过的事件。首次传入 0 可触发开场音。

#### `skip`

跳过余下演出和未触发的提示音。

#### `draw`

重绘当前帧，不推进时间。

## [src/engine/encounter.ts](../src/engine/encounter.ts)

签名中使用的本地类型

```ts
type Stage = 'command' | 'target' | 'detail' | 'timing' | 'log' | 'wave' | 'won' | 'lost';
```

### `WaveFactory`

每次进入敌方回合都创建新波次，以隔离发射计数器。

```ts
export type WaveFactory = (round: number, combat: Combat) => ArenaOptions;
```

### `EncounterSpec`

一次遭遇的数据。波次默认循环，也可以由工厂按敌人的状态选择。

```ts
export interface EncounterSpec {
  enemies: Enemy[];
  waves: WaveFactory[];
  tp?: number;
  flavor?: string;
  boss?: boolean;
  art?: string;
  hitTarget?: (battle: Combat, hits: number) => number;
}
```

#### `flavor`

选择指令时显示的场景文案。

#### `boss`

开启首领配乐。

#### `art`

可选的场景资源标识，供绘图钩子分派。

#### `hitTarget`

返回受击成员的索引。默认依次轮换存活成员。

### `Option`

指令菜单项。id 表示原始数组索引，过滤掉退场目标后仍然有效。

```ts
export interface Option {
  id: number;
  text: string;
  hint: string;
}
```

### `Feedback`

一次战斗对宿主发出的音效或反馈事件。

```ts
export type Feedback = 'move' | 'ok' | 'pulse' | 'hit' | 'win' | 'back' | 'error' | 'attack' | 'critical' | 'heal' | 'magic' | 'spare' | 'defend' | 'graze' | 'shoot' | 'jump' | 'lose';
```

### `Encounter`

串联多人指令、攻击判定、行动日志和弹幕的无界面控制器。

每个实例只拥有一场遭遇的状态。可自定义界面或直接使用底层 Combat。

```ts
export class Encounter {
  readonly combat: Combat;
  readonly spec: EncounterSpec;
  stage: Stage;
  cursor: number;
  round: number;
  arena?: Arena;
  message: string;
  log: string[];
  elapsed: number;
  flash: number;
  injured: number;
  lastPlans: readonly Plan[];
  lastQuality: readonly number[];
  constructor(spec: EncounterSpec, heroes: Hero[], items?: Item[], notify?: (event: Feedback) => void);
  get attacker(): number;
  get meter(): number;
  get options(): Option[];
  choose(index: number): void;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): void;
}
```

#### `lastPlans`

最近结算的行动快照，供演出使用。

#### `lastQuality`

按角色下标索引的攻击判定成绩。

#### `constructor`

配置战斗和可选的反馈接收器。

#### `attacker`

当前等待攻击判定的队员索引。

#### `meter`

0 到 1 的判定条位置，目标为 0.75。

#### `options`

当前可选项，界面可按任意样式排列。

#### `choose`

按当前菜单的显示顺序确认选项，支持鼠标和脚本。

#### `step`

推进一次战斗。菜单支持方向键、确认、返回。

- 参数 `dt`　秒数，建议固定步长 1/60。
- 参数 `held`　按住的动作。
- 参数 `pressed`　刚按下的动作。
- 参数 `pointer`　可选的闪避目标，使用弹幕场坐标。

## [src/engine/game.ts](../src/engine/game.ts)

### `Project`

游戏内容入口。id 应随不兼容的存档格式一起升级。

```ts
export interface Project extends CampaignOptions {
  id: string;
  rooms: Room[];
  heroes: Hero[];
  items: Item[];
  encounters: Record<string, EncounterSpec>;
}
```

### `Game`

编排探索、剧情遭遇和资源继承。不读取 DOM 或本地存储。

```ts
export class Game extends Campaign {
  readonly world: World;
  readonly project: Project;
  battle?: Encounter;
  constructor(project: Project, notify?: (event: Feedback) => void);
  get shop(): import("./campaign.ts").Shop | undefined;
  closeShop(): boolean;
  encounter(id: string): Encounter;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): "won" | "lost" | undefined;
  save(): {
      version: number;
      project: string;
      world: import("./world.ts").WorldSave;
      campaign: import("./campaign.ts").CampaignSave;
      hp: number[];
      items: number[];
  };
  restore(data: unknown): boolean;
}
```

#### `constructor`

由纯内容配置创建游戏；多个实例间不共享进度。

#### `shop`

由当前对话打开的商店。

#### `closeShop`

离店后执行本句奖励并恢复剧情。

#### `encounter`

根据遭遇 ID 实例化独立的战斗，可用于训练或剧情触发。

#### `step`

更新当前场景。胜利带回 HP 和物品数量，失败退回战前状态。

- **返回值**　回到地图时报告战斗结果。

#### `save`

返回可 JSON 序列化的存档。战斗中保存的是战前检查点。

#### `restore`

验证存档并载入。失败时保留原状态，不接受其他项目的数据。

## [src/engine/input.ts](../src/engine/input.ts)

### `Input`

将物理按键和多点触控统一为游戏动作，按逻辑步消费。

```ts
export class Input {
  readonly held: Set<string>;
  readonly pressed: Set<string>;
  constructor(onGesture: () => void);
  bindButton(button: HTMLElement, action: string): void;
  tap(action: string): void;
  endStep(): void;
  clear(): void;
  dispose(): void;
}
```

#### `held`

仍有至少一个输入源按住的动作。

#### `pressed`

本步新触发的动作，包括两帧之间按下又松开的短按。

#### `constructor`

监听键盘和焦点变化。卸载游戏时调用 dispose。

- 参数 `onGesture`　在手势事件内同步执行的回调，可用于激活音频。

#### `bindButton`

将按钮绑定到动作。指针移出后仍可松开，支持方向和操作键同时按住。

- 参数 `button`　触控按钮，建议设置 CSS 属性 touch-action 为 none。
- 参数 `action`　动作名，如 up、ok 或 back。

#### `tap`

触发一次即时动作，不改变长按状态。

- 参数 `action`　要发送的游戏动作。

#### `endStep`

每个逻辑步结束时调用，保留仍在按住的动作。

#### `clear`

清空全部输入状态，防止失焦或切换场景时持续移动。

#### `dispose`

解除所有键盘、触控及焦点监听，并清空状态。

## [src/engine/pattern.ts](../src/engine/pattern.ts)

### `Emission`

相对波次起点的事件。repeat 计入首次，interval 单位为秒。

```ts
export type Emission = {
    at: number;
    interval?: number;
    repeat?: number;
    fire: (arena: Arena, index: number) => void;
};
```

### `sequence`

编译可在多轮复用的时序谱，相同时间点按声明顺序发射。

```ts
export function sequence(...events: Emission[]): Pattern;
```

### `ring`

均匀发射圆环，可在任一相位留出缺口。角度单位为弧度。

```ts
export function ring(a: Arena, x: number, y: number, speed: number, count: number, angle: number, gap?: number): void;
```

## [src/engine/tiled.ts](../src/engine/tiled.ts)

### `TileProperties`

Tiled 基本属性，使用编辑器中的原始属性名。

```ts
export type TileProperties = Readonly<Record<string, string | number | boolean>>;
```

### `TiledOptions`

给房间分配稳定标识，并将编辑器的脚本键映射到项目对话。

```ts
export interface TiledOptions {
  id: string;
  script?: (name: string, properties: TileProperties) => readonly Line[];
  tilesets?: Readonly<Record<string, unknown>>;
}
```

#### `tilesets`

外部 TSJ 数据表，按 Tiled 中的 source 路径查找。

### `TileSet`

图集元数据。图片由渲染层按 firstgid 提供。

```ts
export interface TileSet {
  firstgid: number;
  columns: number;
  count?: number;
  margin: number;
  spacing: number;
  image?: string;
}
```

### `TileLayer`

图层的宽高以格为单位，偏移量以像素为单位。

```ts
export interface TileLayer {
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  opacity: number;
  foreground: boolean;
  data: readonly number[];
}
```

### `TileMap`

room 交给游戏逻辑，其他字段供渲染。地图的宽高以像素为单位。

```ts
export interface TileMap {
  room: Room;
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  layers: TileLayer[];
  tilesets: TileSet[];
}
```

### `importTiled`

导入对象层、图块层与嵌套图层组。需要一个 spawn 点。

- 参数 `data`　已解析的 Tiled JSON 地图。
- 参数 `options`　房间标识、脚本映射及可选的外部图集。
- **异常**　Error 不支持的坐标系、压缩层或无效几何数据。

```ts
export function importTiled(data: unknown, options: TiledOptions): TileMap;
```

### `cameraFor`

以目标为中心跟随，限制在地图边缘内，返回相机左上角整数像素位置。

```ts
export function cameraFor(map: TileMap, target: Point, width?: number, height?: number): Point;
```

## [src/engine/typewriter.ts](../src/engine/typewriter.ts)

### `Glyph`

一个字素的显示时间和样式。

```ts
export interface Glyph {
  value: string;
  color: string;
  time: number;
  voice: number;
}
```

### `typeset`

将对白编译为带时间戳的字素，支持换行、等待、颜色、声线和语速。

只识别有限标记，不执行外来脚本。时间单位为秒。未知标记原样显示。

```ts
export function typeset(source: string, rate?: number, voice?: number): Glyph[];
```

## [src/engine/world.ts](../src/engine/world.ts)

### `WorldSave`

可直接 JSON 序列化的进度。版本号用于拒绝不兼容的存档。

```ts
export interface WorldSave {
  version: 1;
  room: string;
  hero: Point & {
      dir: Direction;
  };
  trail: Point[];
  flags: string[];
  variables?: Record<string, number>;
  conversation?: Cursor;
}
```

### `World`

在房间中移动队伍、推进对话、请求遭遇。关卡数据由调用者提供。

```ts
export class World {
  constructor(rooms: readonly Room[], followerCount?: number, grant?: (reward: Reward) => void);
  get room(): Room;
  get hero(): Readonly<Actor>;
  get followers(): readonly Readonly<Actor>[];
  get npcs(): readonly NPC[];
  get nearby(): NPC | undefined;
  get dialogue(): import("./world.ts").Dialogue | undefined;
  get encounter(): string | undefined;
  get shop(): string | undefined;
  closeShop(): boolean;
  value(name: string): number;
  has(flag: string): boolean;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>): void;
  resume(won: boolean, spared?: boolean): void;
  save(): WorldSave;
  restore(value: unknown): boolean;
}
```

#### `constructor`

从首个房间开始，预先校验标识、出口指向和出生位置。

- 参数 `rooms`　房间列表，运行期间请保持内容不变。
- 参数 `grant`　处理物品奖励的宿主回调，使用 Game 时自动接入钱包与背包。
- 参数 `followerCount`　跟随主角的队员人数，默认零人。

#### `room`

当前房间及其静态关卡数据。

#### `hero`

主角的脚底坐标、朝向和动画时间。

#### `followers`

跟随队伍，索引零的角色距离主角最近。

#### `npcs`

当前可见的交互对象，也参与移动碰撞。

#### `nearby`

最近的可交互对象，交互距离为 68 像素。

#### `dialogue`

正在显示的台词和选项，未显示时返回 undefined。

#### `encounter`

外部战斗模块应处理的遭遇 ID，结束后调用 resume。

#### `shop`

打开的商店 ID，未打开时为空。

#### `closeShop`

关闭当前商店并继续对话。

#### `value`

读取整数剧情变量，默认值为零。

#### `has`

查询对话或战斗获得的进度标记。

#### `step`

推进一次模拟。遭遇优先于对话，对话优先于移动。

- 参数 `dt`　本步的秒数。
- 参数 `held`　持续动作，方向移动，back 加速。
- 参数 `pressed`　新按下的动作，ok 交互或确认，方向选择分支。

#### `resume`

结算当前遭遇，重复调用无效。

- 参数 `spared`　是否所有敌人都被饶恕。
- 参数 `won`　胜利后写入对应标记并继续对话，失败则直接回到探索。

#### `save`

生成独立存档快照。遭遇中保存时保留请求 ID，具体战斗状态由外部负责。

#### `restore`

校验快照并整体替换进度，动画从静止开始。

- 参数 `value`　save 的返回值或相应的 JSON 解析结果。
- **返回值**　恢复成功返回 true。无效数据返回 false，保留原进度。

## [src/engine/world/dialogue.ts](../src/engine/world/dialogue.ts)

### `Cursor`

只记录剧本位置，不将文案、选项或回调复制进存档。

```ts
export interface Cursor {
  npc: string;
  path: [
      number,
      number
  ][];
  waiting: boolean;
}
```

### `Conversation`

用栈保存选项分支的返回位置，按访问顺序求值条件。

```ts
export class Conversation {
  constructor(npc: NPC, progress: Progress);
  get encounter(): string | undefined;
  get shop(): string | undefined;
  get dialogue(): Dialogue | undefined;
  step(pressed: ReadonlySet<string>): void;
  resume(won: boolean, spared: boolean): void;
  closeShop(): boolean;
  save(): Cursor | undefined;
  static restore(npcs: readonly NPC[], progress: Progress, cursor: Cursor): Conversation | undefined;
}
```

#### `constructor`

跳过不满足条件的开场台词。

#### `encounter`

遭遇期间暂停对白，等待外部处理战斗。

#### `shop`

正在使用的商店 ID。

#### `dialogue`

对话结束或等待遭遇结果时返回 undefined。

#### `step`

切换选项或确认。相反方向同时按下时选项保持不变。

#### `resume`

胜利时提交动作，失败时丢弃待提交动作并结束本次对话。

#### `closeShop`

关闭商店并推进到下一行。

#### `save`

保存各层台词及选项的序号。

#### `restore`

从当前安装的剧本重建分支，拒绝已失效的游标。

## [src/engine/world/model.ts](../src/engine/world/model.ts)

### `Point`

脚底中心，使用画布逻辑像素。

```ts
export interface Point {
  x: number;
  y: number;
}
```

### `Rect`

左上角坐标与宽高，边界算作区域内。

```ts
export interface Rect extends Point {
  w: number;
  h: number;
}
```

### `Direction`

角色朝向。

```ts
export type Direction = 'left' | 'up' | 'right' | 'down';
```

### `Actor`

walk 是连续行走秒数，静止时为 -1。

```ts
export interface Actor extends Point {
  dir: Direction;
  walk: number;
}
```

### `Condition`

剧情变量区间，包含两端，未设置的变量视为零。

```ts
export interface Condition {
  variable: string;
  min?: number;
  max?: number;
}
```

### `Event`

台词和选项共用的事件，遭遇获胜或关闭商店后才提交。

```ts
export interface Event {
  set?: string;
  clear?: string;
  encounter?: string;
  shop?: string;
  reward?: Reward;
  add?: Readonly<Record<string, number>>;
  onSpare?: string;
  onDefeat?: string;
}
```

### `Choice`

选项可插入子对话，结束后接回主线。

```ts
export interface Choice extends Event {
  text: string;
  lines?: readonly Line[];
}
```

### `Presentation`

交给宿主渲染的头像键、语音与打字速度。

```ts
export interface Presentation {
  voice?: number;
  portrait?: string;
  scene?: string;
  speed?: number;
}
```

#### `scene`

台词前的可跳过演出，交给播放器主题解析。

### `Line`

requires 需要已有标记，unless 跳过已有标记的台词。

```ts
export interface Line extends Event, Presentation {
  text: string;
  speaker?: string;
  requires?: string;
  unless?: string;
  when?: Condition;
  choices?: readonly Choice[];
}
```

### `NPC`

交互对象。touch 为进入时自动触发的半径，passable 表示可穿过。

```ts
export interface NPC extends Point {
  id: string;
  name: string;
  lines: readonly Line[];
  requires?: string;
  hiddenBy?: string;
  when?: Condition;
  touch?: number;
  passable?: boolean;
}
```

### `Exit`

跨入触发区切换房间，可覆盖目标房间的默认出生点。

```ts
export interface Exit extends Rect {
  to: string;
  spawn?: Point;
  requires?: string;
  when?: Condition;
}
```

### `Room`

bounds 限制脚底中心，默认为 768 × 432。

```ts
export interface Room {
  id: string;
  spawn: Point;
  bounds?: Rect;
  solids?: readonly Rect[];
  exits?: readonly Exit[];
  npcs?: readonly NPC[];
}
```

### `Dialogue`

渲染层可读的当前台词，selected 为从零开始的选项序号。

```ts
export interface Dialogue extends Presentation {
  speaker: string;
  text: string;
  choices: readonly Choice[];
  selected: number;
}
```

## [src/engine/world/motion.ts](../src/engine/world/motion.ts)

### `walkable`

检查脚底中心是否出界，以及 14 × 6 的脚底碰撞盒是否与地形重叠。

```ts
export function walkable(room: Room, p: Point): boolean;
```

### `nearest`

选择 68 像素内距离最近且视线未被实体阻挡的交互对象。

```ts
export function nearest(room: Room, hero: Point, npcs: readonly NPC[]): NPC | undefined;
```

### `Party`

沿实际走过的折线按等距采样，队员走到拐角后才转弯。

```ts
export class Party {
  readonly hero: Actor;
  readonly followers: Actor[];
  readonly trail: Point[];
  constructor(count: number, spawn: Point, dir?: Direction, trail?: Point[]);
  stop(): void;
  move(dt: number, held: ReadonlySet<string>, room: Room, npcs: readonly NPC[], progress: Progress): Exit | NPC | undefined;
}
```

#### `constructor`

从出生点或最近的行进轨迹恢复队伍。

#### `stop`

使全队停止步行动画。

#### `move`

归一化斜向速度，分轴处理碰撞。每小步不超过一像素，以免越过狭窄的出口。

## [src/engine/world/progress.ts](../src/engine/world/progress.ts)

### `Progress`

同一故事实例共享的标记和整数变量。物品奖励交由宿主处理。

```ts
export class Progress {
  readonly flags: Set<string>;
  readonly variables: Map<string, number>;
  constructor(grant: (reward: Reward) => void, flags?: string[], variables?: Record<string, number>);
  allows(event: {
      requires?: string;
      when?: Condition;
  }): boolean;
  apply(event: Event, spared?: boolean): void;
}
```

#### `constructor`

建立独立的进度，变量可使用任意字符串键。

#### `allows`

同时检查标记与变量，未配置条件时可直接进入。

#### `apply`

结算一个事件。spared 仅在战斗胜利时有值。

## [src/example/art/island.ts](../src/example/art/island.ts)

### `island`

绘制可步行的海岛庭院，静态图层置于灯塔前、角色后。

- 参数 `p`　使用 384 × 216 网格的像素绘图器。

```ts
export function island(p: Pixel): void;
```

## [src/example/art/market.ts](../src/example/art/market.ts)

### `market`

绘制第二间房的夜市、贸易港与钟塔入口。行走带和摊主位置预留给角色层。

- 参数 `p`　采用 384 × 216 网格的背景绘图器。

```ts
export function market(p: Pixel): void;
```

## [src/example/art/pixel.ts](../src/example/art/pixel.ts)

### `random`

创建独立的确定性随机序列，避免每帧重绘时纹理抖动。

```ts
export function random(seed: number): () => number;
```

### `Pixel`

在 384 × 216 的网格中绘制背景，每格对应两个逻辑像素。

```ts
export class Pixel {
  readonly c: CanvasRenderingContext2D;
  constructor(c: CanvasRenderingContext2D);
  rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient): void;
  oval(x: number, y: number, a: number, b: number, color: string): void;
  line(x: number, y: number, ex: number, ey: number, color: string): void;
  glow(x: number, y: number, r: number, color: string, alpha: number): void;
  star(x: number, y: number, r: number, color: string): void;
}
```

#### `rect`

绘制像素矩形，位置与宽高均就近取整。

#### `oval`

用水平扫描线填充椭圆。

#### `line`

绘制单像素线段。

#### `glow`

绘制柔光，传入六位十六进制色值。

#### `star`

绘制十字星。

### `layer`

预绘静态层，运行时只合成缓存与动画。

```ts
export function layer(draw: (p: Pixel) => void): HTMLCanvasElement;
```

## [src/example/art/sky.ts](../src/example/art/sky.ts)

### `sky`

生成星空、月亮、云海与远处岛屿。

```ts
export function sky(p: Pixel): void;
```

### `twinkle`

叠加闪烁星点和偶尔掠过的流星。

```ts
export function twinkle(p: Pixel, t: number): void;
```

## [src/example/art/tower.ts](../src/example/art/tower.ts)

### `tower`

绘制塔楼与附属小屋。

- 参数 `x`　塔楼中心位置。
- 参数 `y`　塔楼地基高度。

```ts
export function tower(p: Pixel, x: number, y: number): void;
```

### `light`

绘制灯塔的方向光和脉冲高光。

```ts
export function light(p: Pixel, x: number, y: number, time: number, power?: number): void;
```

## [src/example/art/vault.ts](../src/example/art/vault.ts)

### `hall`

钟塔的缓存背景、动态钟面与前景光尘，使用世界坐标。

```ts
export function hall(c: CanvasRenderingContext2D, w: World, time: number): void;
```

## [src/example/chapter.ts](../src/example/chapter.ts)

### `vault`

可直接用 Tiled 编辑的第三张地图。

```ts
export const vault: import("../engine/tiled.ts").TileMap;
```

### `warden`

示例首领，先倾听再回应可更快结束战斗。

```ts
export const warden: EncounterSpec;
```

## [src/example/map.ts](../src/example/map.ts)

签名中使用的本地类型

```ts
type Canvas = CanvasRenderingContext2D;
```

### `drawCover`

只绘制港口风景，供标题画面和过场使用。

```ts
export function drawCover(c: Canvas, time: number): void;
```

### `portrait`

为剧情角色绘制肖像。传入的画布坐标已经移到头像中心。

```ts
export function portrait(c: Canvas, id: string, t: number, speaking: boolean): void;
```

### `drawMap`

绘制示例探险地图、可交互物件、队伍与对话。所有进度由游戏实例提供。

- 参数 `c`　使用 768 × 432 逻辑坐标的画布上下文。
- 参数 `game`　当前游戏实例。
- 参数 `time`　自启动以来的秒数，仅用于表现动画。

```ts
export function drawMap(c: Canvas, game: Game, time: number): void;
```

## [src/example/moth.ts](../src/example/moth.ts)

签名中使用的本地类型

```ts
type Ctx = CanvasRenderingContext2D;
```

### `drawEnemy`

示例敌人绘制钩子，坐标为中心。

```ts
export function drawEnemy(c: Ctx, _i: number, x: number, y: number, time: number, mercy: number): void;
```

## [src/example/party.ts](../src/example/party.ts)

签名中使用的本地类型

```ts
type Pose = 'idle' | 'guard' | 'hit' | 'attack' | 'ko' | 'walk';
```

### `drawParty`

绘制一名朝右的队员。造型、武器和动作由独立像素图层组成。

- 参数 `c`　游戏画布上下文，可先缩放和镜像以适应地图与头像框。
- 参数 `i`　队员序号，0 为骑士，1 为拳手，2 为魔女。
- 参数 `x`　脚底中心横坐标。
- 参数 `y`　脚底中心纵坐标。
- 参数 `time`　动画时钟，单位为秒。
- 参数 `pose`　待机、防御、受击、进攻、倒下或行走。

```ts
export function drawParty(c: CanvasRenderingContext2D, i: number, x: number, y: number, time: number, pose: Pose): void;
```

## [src/example/project.ts](../src/example/project.ts)

### `project`

可编辑同人模板。角色、背包、房间、对话和波次都在引擎之外定义。

```ts
export const project: Project;
```

## [src/example/scenes.ts](../src/example/scenes.ts)

### `scene`

每次进入含 scene 字段的台词创建一条独立时间线。

```ts
export function scene(id: string): Cutscene<CanvasRenderingContext2D> | undefined;
```

## [src/example/sprites.ts](../src/example/sprites.ts)

签名中使用的本地类型

```ts
type Canvas = CanvasRenderingContext2D;
```

### `keeper`

绘制蓝鸮守灯人及其呼吸和眨眼动画。

- 参数 `c`　游戏画布上下文。
- 参数 `x`　脚底中心的横坐标。
- 参数 `y`　脚底中心的纵坐标。
- 参数 `time`　游戏累计秒数。

```ts
export function keeper(c: Canvas, x: number, y: number, time: number): void;
```

### `beacon`

绘制铜制航灯。灯芯的亮度随时间变化，点亮后呈暖色。

- 参数 `c`　游戏画布上下文。
- 参数 `x`　灯座底部中心的横坐标。
- 参数 `y`　灯座底部中心的纵坐标。
- 参数 `time`　游戏累计秒数。
- 参数 `on`　航灯是否已被点亮。

```ts
export function beacon(c: Canvas, x: number, y: number, time: number, on: boolean): void;
```

## [src/example/warden.ts](../src/example/warden.ts)

### `drawWarden`

原创首领。分层绘制浮动铠甲、摆锤、时钟与收拢的光翼。

```ts
export function drawWarden(c: CanvasRenderingContext2D, x: number, y: number, t: number, mercy: number): void;
```

## [src/example/waves.ts](../src/example/waves.ts)

### `rain`

示例一，带缺口的交错弹雨。

```ts
export const rain: WaveFactory;
```

### `fan`

示例二，从两侧交替瞄准并发射扇形弹。

```ts
export const fan: WaveFactory;
```

### `hurdles`

示例三，重力模式下跳过沿地面飞来的弹体。

```ts
export const hurdles: WaveFactory;
```

### `pendulum`

两侧的怀表轮流展开，半血时缩短间隔。

```ts
export const pendulum: WaveFactory;
```

### `chimes`

留有移动通道的秒针阵列。

```ts
export const chimes: WaveFactory;
```

## [src/player/audio.ts](../src/player/audio.ts)

### `unlock`

在键盘或指针的用户手势内调用。设备不可用或浏览器拒绝自动播放时继续静默运行。

```ts
export function unlock(): void;
```

### `toggleAudio`

开关配乐和音效。关闭时立即断开所有声音，返回切换后的开关状态。

```ts
export function toggleAudio(): boolean;
```

### `sfx`

触发一次操作音或游戏事件音。高频重复事件由播放器限流。

- 参数 `cue`　音效事件名。
- 参数 `voice`　对话声线编号，0 至 4 循环选取。

```ts
export function sfx(cue: Cue, voice?: number): void;
```

### `music`

选择场景配乐，重复选择同一场景不会重新起奏。

- 参数 `value`　战斗、地图、首领、安静场景或 off。可在首次手势前预选。

```ts
export function music(value: MusicScene): void;
```

### `pauseAudio`

暂停时停止发声并保留乐曲步号。恢复时从下一个十六分音符继续。

```ts
export function pauseAudio(value: boolean): void;
```

### `setMix`

平滑调整两条独立总线的音量，超出范围自动限制。

- 参数 `music`　配乐音量 0 至 1，默认 0.62。
- 参数 `sound`　音效音量 0 至 1，默认 0.86。

```ts
export function setMix(music: number, sound: number): void;
```

### `disposeAudio`

宿主卸载最后一个播放器时释放共享设备、计时器和所有声音。

```ts
export function disposeAudio(): void;
```

## [src/player/battle.ts](../src/player/battle.ts)

### `Skin`

可替换的美术接口。默认战斗布局用于 1 至 3 名队员和 1 至 3 个敌人。

```ts
export interface Skin {
  colors: string[];
  drawParty(c: Ink, i: number, x: number, y: number, time: number, pose: 'idle' | 'guard' | 'hit' | 'attack' | 'ko' | 'walk'): void;
  drawEnemy(c: Ink, i: number, x: number, y: number, time: number, mercy: number, encounter: Encounter): void;
  drawMap(c: Ink, game: Game, time: number): void;
  background?(c: Ink, time: number): void;
}
```

### `drawBattle`

渲染完整战斗帧，保持战斗模型不变。

```ts
export function drawBattle(c: Ink, b: Encounter, time: number, skin: Skin, story?: boolean): void;
```

## [src/player/commands.ts](../src/player/commands.ts)

### `slots`

菜单显示位置与点击热区共享布局。

```ts
export function slots(b: Encounter): {
    opt: import("../engine/encounter.ts").Option;
    index: number;
    x: number;
    y: number;
    w: number;
    h: number;
}[];
```

### `actionSymbol`

显示队员已锁定的指令，图标顺序和选令界面保持一致。

```ts
export function actionSymbol(c: Ink, kind: string, x: number, y: number, color: string): void;
```

### `commands`

根据当前阶段绘制指令、判定条或结算提示。

```ts
export function commands(c: Ink, b: Encounter, story: boolean): void;
```

## [src/player/dialogue.ts](../src/player/dialogue.ts)

### `Portrait`

头像绘制函数。原点在 88×88 区域中心。

```ts
export type Portrait = (c: Ink, key: string, time: number, speaking: boolean) => void;
```

### `DialogueBox`

管理分页、逐字声线和快进。只在最后一页播放完毕后向剧情层发送确认。

```ts
export class DialogueBox {
  reset(): void;
  layout(c: Ink, d: Dialogue, portrait?: Portrait): void;
  advance(dt: number, pressed: ReadonlySet<string>, held: ReadonlySet<string>): boolean;
  pick(x: number, y: number, d: Dialogue): number | undefined;
  draw(c: Ink, d: Dialogue, t: number, portrait?: Portrait): void;
}
```

#### `reset`

离开对话或读档时清空播放进度。

#### `layout`

逐字换行，独立测量不同语言的字素宽度。

#### `advance`

返回 true 表示按键用于翻页或快进。

#### `pick`

点击命中对话选项时返回原始下标。

#### `draw`

绘制姓名、头像、彩色文字与分支。

## [src/player/effects/motion.ts](../src/player/effects/motion.ts)

### `beat`

将同一轮指令分成独立的动作节拍，时间单位为秒。

```ts
export const beat = 0.36;
```

### `Meter`

记录一次血量变化，延迟层从 from 缓动到 value。

```ts
export interface Meter {
  from: number;
  value: number;
  start: number;
}
```

### `Motion`

每场遭遇独立持有的表现层快照，不写入逻辑状态或存档。

```ts
export interface Motion {
  heroes: Meter[];
  foes: Meter[];
  mercy: Meter[];
  tp: Meter;
  actor: number;
  selected: number;
  round: number;
  turn: number;
  opening: number;
}
```

### `motion`

获取当前遭遇的画面状态，同一模拟帧重复绘制不会重复触发变化。

```ts
export function motion(b: Encounter, time: number): Motion;
```

### `shown`

插值显示血量或能量条，结算后的真实数值始终取自模型。

```ts
export function shown(m: Meter, time: number): number;
```

### `numberPop`

显示一次真实的血量变化，位置和颜色仅由状态差值决定。

```ts
export function numberPop(c: Ink, m: Meter, time: number, x: number, y: number): void;
```

### `action`

返回当前正在表演的行动。结算提前结束时忽略未执行的指令。

```ts
export function action(b: Encounter): Plan | undefined;
```

### `impact`

绘制当前行动的斩击、魔法、治疗与饶恕粒子。

```ts
export function impact(c: Ink, b: Encounter, heroes: Point[], foes: Point[], colors: string[]): void;
```

### `transition`

结算后为胜利、落败和换回合绘制过场。

```ts
export function transition(c: Ink, b: Encounter, state: Motion, time: number): void;
```

## [src/player/frames.ts](../src/player/frames.ts)

### `FrameSource`

name 是原文件名，用于自然排序。src 是通过 TypeScript 导入的 PNG 数据 URL。

```ts
export type FrameSource = Readonly<{
    name: string;
    src: string;
}>;
```

### `FramesOptions`

动画配置。默认每秒 8 帧，循环播放，锚点在每张图的底部中央。

```ts
export interface FramesOptions {
  fps?: number;
  loop?: boolean;
  anchor?: Readonly<{
      x: number;
      y: number;
  }>;
}
```

#### `anchor`

锚点占各帧原始尺寸的比例，左上角为 (0,0)，右下角为 (1,1)。

### `Frames`

可共享的动画资源。同一序列的多个实例分别传入自己的播放时间。

- **示例**　```ts
import idle2 from './idle_2.png'
import idle10 from './idle_10.png'
const idle = await Frames.load([
  { name: 'idle_10.png', src: idle10 },
  { name: 'idle_2.png', src: idle2 },
], { fps: 6, anchor: { x: 0.5, y: 1 } })
idle.draw(ctx, 128, 96, seconds, 2)
```

```ts
export class Frames {
  readonly length: number;
  readonly fps: number;
  readonly duration: number;
  readonly loop: boolean;
  readonly anchor: Readonly<{
      x: number;
      y: number;
  }>;
  static load(sources: readonly FrameSource[], options?: FramesOptions): Promise<Frames>;
  indexAt(seconds: number): number;
  draw(c: CanvasRenderingContext2D, x: number, y: number, seconds: number, scale?: number): void;
}
```

#### `length`

帧数。

#### `fps`

每秒播放帧数。

#### `duration`

播放一遍所需秒数。

#### `loop`

是否在播放完毕后回到第一帧。

#### `anchor`

每帧的归一化定位点。

#### `load`

按文件名自然排序后并行解码，idle_2.png 排在 idle_10.png 前面。

- 参数 `sources`　带有文件名的嵌入式 PNG 序列。不会修改调用方的数组。
- 参数 `options`　帧率、循环模式和锚点。
- **返回值**　全部帧解码成功后返回可绘制的资源。
- **异常**　Error 配置错误、非 PNG 数据 URL 或解码失败时拒绝加载。

#### `indexAt`

计算当前帧序号。从 0 开始，负时间停在首帧，非循环动画结束后停在末帧。

- 参数 `seconds`　该实例的播放时间，单位为秒。

#### `draw`

按各帧自己的尺寸定位锚点，用最近邻采样绘制并恢复原有画布状态。

- 参数 `c`　目标画布。
- 参数 `x`　锚点横坐标。
- 参数 `y`　锚点纵坐标。
- 参数 `seconds`　该实例的播放时间，单位为秒。
- 参数 `scale`　显示倍率，默认 1。

## [src/player/index.ts](../src/player/index.ts)

### `Mode`

story 和独立测试的状态互不覆盖。

```ts
export type Mode = 'world' | 'battle' | 'practice';
```

### `Player`

实例化后调用 start 启动；组件卸载时调用 dispose。

```ts
export class Player {
  readonly input: Input;
  readonly canvas: HTMLCanvasElement;
  readonly skin: Theme;
  readonly story: StoryUI;
  readonly project: Project;
  game: Game;
  mode: Mode;
  paused: boolean;
  sound: boolean;
  constructor(canvas: HTMLCanvasElement, project: Project, skin: Theme, encounterId?: string);
  get encounterId(): string;
  selectEncounter(id: string): void;
  restore(data: unknown): boolean;
  get battle(): Encounter | undefined;
  get waveIndex(): number;
  switchMode(mode: Mode): void;
  reset(): void;
  pause(value: boolean): void;
  start(afterDraw?: (p: Player) => void): void;
  dispose(): void;
}
```

#### `constructor`

创建单页运行器，默认进入地图。

- 参数 `canvas`　画布由运行器设置为 768 × 432。
- 参数 `project`　项目数据。
- 参数 `skin`　自定义绘图钩子。
- 参数 `encounterId`　可选，指定测试战斗与训练波次。

#### `encounterId`

当前用于战斗测试的遭遇。

#### `selectEncounter`

以新遭遇替换独立战斗和练习，保留剧情存档。

#### `restore`

清除瞬态 UI 后恢复进度，读档失败不会重置。

#### `battle`

获取当前展示的战斗，非战斗画面返回 undefined。

#### `waveIndex`

训练波次索引，首波为零。

#### `switchMode`

切换模式，后台的场景暂停推进。

#### `reset`

仅重开当前模式，不清除本地存档。

#### `pause`

设置暂停并清空尚未消费的按键。

#### `start`

使用固定逻辑步长运行；切换标签页后不追赶长时间积压的帧。

#### `dispose`

停止更新并移除指针和键盘监听器。

## [src/player/inventory.ts](../src/player/inventory.ts)

签名中使用的本地类型

```ts
type Page = 'shop' | 'bag' | 'gear' | 'target' | 'buy' | 'sell';
```

### `Inventory`

用一个控制器处理选择、滚动、购买、出售、治疗和换装。

```ts
export class Inventory {
  get active(): Page | undefined;
  reset(): void;
  handle(g: Game, pressed: ReadonlySet<string>, point?: Point): boolean;
  draw(c: Ink, g: Game, skin: Skin, t: number): void;
}
```

#### `active`

当前面板标识。

#### `reset`

清空临时 UI 状态，保留剧情进度。

#### `handle`

面板打开期间消费动作，阻止角色移动。

#### `draw`

绘制队伍属性和当前页的五个操作。

## [src/player/paint.ts](../src/player/paint.ts)

### `Ink`

默认画布的 2D 上下文。

```ts
export type Ink = CanvasRenderingContext2D;
```

### `text`

在统一的逻辑坐标系绘制文本。

```ts
export function text(c: Ink, str: string, x: number, y: number, size?: number, color?: string, align?: CanvasTextAlign, maxWidth?: number): void;
```

### `frame`

在整像素位置画带边框的窗口。

```ts
export function frame(c: Ink, x: number, y: number, w: number, h: number, edge: string, fill: string, b?: number): void;
```

### `stamp`

以 # 为实心像素的图案。

```ts
export function stamp(c: Ink, shape: string[], x: number, y: number, scale: number, color: string): void;
```

### `glint`

绘制逐渐变细的四角星。

```ts
export function glint(c: Ink, x: number, y: number, radius: number, color: string): void;
```

### `glow`

用径向渐变叠加局部高光，接受 Canvas 支持的颜色。

```ts
export function glow(c: Ink, x: number, y: number, radius: number, color: string): void;
```

### `outlined`

加黑色描边的浮动数值和战斗提示。

```ts
export function outlined(c: Ink, message: string, x: number, y: number, size: number, color: string): void;
```

### `drawArena`

渲染战斗框、灵魂轨迹、弹幕和倒计时。轨迹随模拟时钟推进，暂停时保持静止。

```ts
export function drawArena(c: Ink, a: Arena): void;
```

### `grid`

双层滚动菱形网格、透视地面与晶体微粒。

```ts
export function grid(c: Ink, time: number, height?: number): void;
```

## [src/player/practice.ts](../src/player/practice.ts)

### `Practice`

单独运行遭遇的每一种弹幕。不消耗剧情背包和队伍生命。

```ts
export class Practice {
  index: number;
  arena: Arena;
  hits: number;
  constructor(example: Encounter);
  cycle(dir: number): void;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): void;
  draw(c: Ink, t: number): void;
}
```

#### `constructor`

复用遭遇定义，首波立即开始。

#### `cycle`

选择波次，支持前后循环。

#### `step`

训练结束后，确认重试，返回切换波次。

#### `draw`

渲染训练 HUD 和结束提示。

## [src/player/sound/effects.ts](../src/player/sound/effects.ts)

### `patches`

音效表。出招强调高频，受击采用低频下坠，导航采用简短轮廓。

```ts
export const patches: {
    move: ([
        "triangle",
        number,
        number,
        number,
        number
    ] | [
        "sine",
        number,
        number,
        number,
        number,
        number
    ])[];
    ok: ([
        "chip",
        number,
        number,
        number,
        number
    ] | [
        "triangle",
        number,
        number,
        number,
        number,
        number
    ])[];
    back: ([
        "triangle",
        number,
        number,
        number,
        number
    ] | [
        "chip",
        number,
        number,
        number,
        number,
        number
    ])[];
    menu: ([
        "sine",
        number,
        number,
        number,
        number,
        number
    ] | [
        "chip",
        number,
        number,
        number,
        number
    ] | [
        "triangle",
        number,
        number,
        number,
        number,
        number
    ])[];
    error: ([
        "square",
        number,
        number,
        number,
        number
    ] | [
        "square",
        number,
        number,
        number,
        number,
        number
    ])[];
    pulse: ([
        "sine",
        number,
        number,
        number,
        number,
        number
    ] | [
        "chip",
        number,
        number,
        number,
        number,
        number
    ] | [
        "sine",
        number,
        number,
        number,
        number
    ])[];
    attack: ([
        "noise",
        number,
        number,
        number,
        number,
        number,
        number,
        number
    ] | [
        "sawtooth",
        number,
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number,
        number,
        number
    ])[];
    critical: Tone[];
    hit: ([
        "triangle",
        number,
        number,
        number,
        number
    ] | [
        "square",
        number,
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number
    ])[];
    heal: Tone[];
    magic: Tone[];
    spare: Tone[];
    defend: ([
        "triangle",
        number,
        number,
        number,
        number
    ] | [
        "sine",
        number,
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number
    ])[];
    graze: ([
        "sine",
        number,
        number,
        number,
        number,
        number,
        number
    ] | [
        "triangle",
        number,
        number,
        number,
        number,
        number,
        number
    ])[];
    shoot: ([
        "chip",
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number
    ])[];
    jump: ([
        "square",
        number,
        number,
        number,
        number
    ] | [
        "sine",
        number,
        number,
        number,
        number
    ])[];
    encounter: ([
        "triangle",
        number,
        number,
        number,
        number,
        number
    ] | [
        "chip",
        number,
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number,
        number,
        number,
        number
    ] | [
        "sawtooth",
        number,
        number,
        number,
        number
    ])[];
    win: Tone[];
    lose: ([
        "triangle",
        number,
        number,
        number,
        number
    ] | [
        "sine",
        number,
        number,
        number,
        number,
        number
    ] | [
        "triangle",
        number,
        number,
        number,
        number,
        number
    ] | [
        "chip",
        number,
        number,
        number,
        number,
        number
    ])[];
    step: ([
        "triangle",
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number
    ])[];
    save: Tone[];
    buy: ([
        "triangle",
        number,
        number,
        number,
        number,
        number
    ] | [
        "sine",
        number,
        number,
        number,
        number
    ])[];
    equip: ([
        "chip",
        number,
        number,
        number,
        number
    ] | [
        "triangle",
        number,
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number
    ])[];
    door: ([
        "triangle",
        number,
        number,
        number,
        number
    ] | [
        "sawtooth",
        number,
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number
    ] | [
        "noise",
        number,
        number,
        number,
        number,
        number
    ])[];
    chest: Tone[];
};
```

### `Cue`

可触发的音效事件。talk 可按角色选择不同音区和波形。

```ts
export type Cue = keyof typeof patches | 'talk';
```

### `cooldown`

每种高频事件的最短重触发间隔，单位为秒。

```ts
export const cooldown: Partial<Record<Cue, number>>;
```

### `effect`

合成一次事件，使用角色编号与音节序号交替语调。

```ts
export function effect(bus: Bus, time: number, cue: Cue, voice?: number, syllable?: number): void;
```

## [src/player/sound/music.ts](../src/player/sound/music.ts)

签名中使用的本地类型

```ts
type Track = keyof typeof tempo;
```

### `tempo`

场景名和每分钟四分音符数。

```ts
export const tempo: {
    world: number;
    battle: number;
    boss: number;
    quiet: number;
};
```

### `MusicScene`

off 停止配乐，保留界面与战斗音效。

```ts
export type MusicScene = keyof typeof tempo | 'off';
```

### `playStep`

按乐曲步号在音频时间轴上预约音符，独立于显示帧率。

- 参数 `bus`　配乐总线。
- 参数 `track`　场景曲目。
- 参数 `step`　从 0 开始的十六分音符步号。
- 参数 `time`　Web Audio 上下文的绝对起音时刻。

```ts
export function playStep(bus: Bus, track: Track, step: number, time: number): void;
```

## [src/player/sound/synth.ts](../src/player/sound/synth.ts)

### `Tone`

单个音色层。频率单位为赫兹，延迟、音长和起音单位为秒，声像范围为 -1 到 1。

```ts
export type Tone = readonly [
    wave: OscillatorType | 'noise' | 'chip',
    startHz: number,
    endHz: number,
    length: number,
    peak: number,
    delay?: number,
    pan?: number,
    attack?: number
];
```

### `Bus`

可调节的声部总线。对同时播放和已预约的音色层设定共同上限。

```ts
export class Bus {
  constructor(destination: AudioNode, limit: number);
  level(value: number): void;
  play(time: number, tone: Tone): void;
  stop(fade?: number): void;
}
```

#### `constructor`

连接到指定混音节点。

#### `level`

平滑调节总线音量。

#### `play`

预约一个滑音或噪声。使用短淡入和指数衰减，避免音符边缘的突变。

#### `stop`

清除未来音符，已起音的声部按指定秒数淡出。传入 0 时立即断开。

### `mixer`

创建独立的配乐与音效总线，共用轻压缩和输出余量。

```ts
export function mixer(context: BaseAudioContext, limit?: number): {
    score: Bus;
    effects: Bus;
};
```

## [src/player/story.ts](../src/player/story.ts)

### `Theme`

主界面传入可选的头像绘制器与场景音乐选择规则。

```ts
export type Theme = Skin & {
    portrait?: Portrait;
    scene?: (id: string, game: Game) => Cutscene<Ink> | undefined;
    worldMusic?: (game: Game) => 'world' | 'quiet';
};
```

### `StoryUI`

地图层输入路由。菜单、演出、行走、战斗按顺序独占输入。

```ts
export class StoryUI {
  readonly inventory: Inventory;
  readonly box: DialogueBox;
  get playing(): boolean;
  constructor(c: Ink, skin: Theme);
  reset(): void;
  touch(game: Game, p: Point): boolean;
  step(game: Game, dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): void;
  draw(g: Game): void;
}
```

#### `playing`

演出占用输入时，菜单与角色移动都暂停。

#### `constructor`

共享播放器的绘图上下文。

#### `reset`

读档与重置后丢弃旧菜单、字素和过渡动画。

#### `touch`

将一次触摸定位到菜单项或当前对白选项。

#### `step`

推进剧情并从状态变化产生事件音。

#### `draw`

叠加对话、背包和场景过渡。

## [src/player/tiles.ts](../src/player/tiles.ts)

### `drawTiles`

仅绘制相机可见的格子，保留图层透明度和翻转标记。

- 参数 `ctx`　已按游戏逻辑尺寸设置的上下文。
- 参数 `map`　importTiled 返回的地图。
- 参数 `camera`　相机左上角的世界坐标。
- 参数 `images`　按 firstgid 提供的图集。尚未加载的图集暂时跳过。
- 参数 `foreground`　传 true 时只绘制前景层，可在角色绘制后调用。

```ts
export function drawTiles(ctx: CanvasRenderingContext2D, map: TileMap, camera: Point, images: Readonly<Record<number, CanvasImageSource>>, foreground?: boolean): void;
```

## [src/settings.ts](../src/settings.ts)

### `settings`

绑定示例站点的混音与三个存档槽。仅操作用户选择的本地 JSON。

```ts
export function settings(game: Player, toast: (msg: string) => void, onImport: () => void): {
    save: () => void;
    load: () => void;
};
```
