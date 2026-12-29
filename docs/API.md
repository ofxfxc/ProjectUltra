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
  hitTarget?: (battle: Combat, hits: number) => number;
}
```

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
export type Feedback = 'move' | 'ok' | 'pulse' | 'hit' | 'win';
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
  constructor(spec: EncounterSpec, heroes: Hero[], items?: Item[], notify?: (event: Feedback) => void);
  get attacker(): number;
  get meter(): number;
  get options(): Option[];
  choose(index: number): void;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): void;
}
```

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
export interface Project {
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
export class Game {
  readonly world: World;
  readonly project: Project;
  party: Hero[];
  bag: Item[];
  battle?: Encounter;
  constructor(project: Project, notify?: (event: Feedback) => void);
  encounter(id: string): Encounter;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): "won" | "lost" | undefined;
  save(): {
      version: number;
      project: string;
      world: import("./world.ts").WorldSave;
      hp: number[];
      items: number[];
  };
  restore(data: unknown): boolean;
}
```

#### `constructor`

由纯内容配置创建游戏；多个实例间不共享进度。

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
  conversation?: Cursor;
}
```

### `World`

在房间中移动队伍、推进对话、请求遭遇。关卡数据由调用者提供。

```ts
export class World {
  constructor(rooms: readonly Room[], followerCount?: number);
  get room(): Room;
  get hero(): Readonly<Actor>;
  get followers(): readonly Readonly<Actor>[];
  get npcs(): readonly NPC[];
  get nearby(): NPC | undefined;
  get dialogue(): import("./world.ts").Dialogue | undefined;
  get encounter(): string | undefined;
  has(flag: string): boolean;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>): void;
  resume(won: boolean): void;
  save(): WorldSave;
  restore(value: unknown): boolean;
}
```

#### `constructor`

从首个房间开始，预先校验标识、出口指向和出生位置。

- 参数 `rooms`　房间列表，运行期间请保持内容不变。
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

#### `has`

查询对话或战斗获得的进度标记。

#### `step`

推进一次模拟。遭遇优先于对话，对话优先于移动。

- 参数 `dt`　本步的秒数。
- 参数 `held`　持续动作，方向移动，back 加速。
- 参数 `pressed`　新按下的动作，ok 交互或确认，方向选择分支。

#### `resume`

结算当前遭遇，重复调用无效。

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
  constructor(npc: NPC, flags: Set<string>);
  get encounter(): string | undefined;
  get dialogue(): Dialogue | undefined;
  step(pressed: ReadonlySet<string>): void;
  resume(won: boolean): void;
  save(): Cursor | undefined;
  static restore(npcs: readonly NPC[], flags: Set<string>, cursor: Cursor): Conversation | undefined;
}
```

#### `constructor`

跳过不满足条件的开场台词。

#### `encounter`

遭遇期间暂停对白，等待外部处理战斗。

#### `dialogue`

对话结束或等待遭遇结果时返回 undefined。

#### `step`

切换选项或确认。相反方向同时按下时选项保持不变。

#### `resume`

胜利时提交动作，失败时丢弃待提交动作并结束本次对话。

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

### `Choice`

选项可插入子对话，结束后接回主线。遭遇获胜才写入 set。

```ts
export interface Choice {
  text: string;
  set?: string;
  encounter?: string;
  lines?: readonly Line[];
}
```

### `Line`

requires 需要已有标记，unless 跳过已有标记的台词。

```ts
export interface Line {
  text: string;
  speaker?: string;
  requires?: string;
  unless?: string;
  set?: string;
  encounter?: string;
  choices?: readonly Choice[];
}
```

### `NPC`

交互对象，满足 requires 后出现，获得 hiddenBy 标记后消失。

```ts
export interface NPC extends Point {
  id: string;
  name: string;
  lines: readonly Line[];
  requires?: string;
  hiddenBy?: string;
}
```

### `Exit`

跨入触发区切换房间，可覆盖目标房间的默认出生点。

```ts
export interface Exit extends Rect {
  to: string;
  spawn?: Point;
  requires?: string;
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
export interface Dialogue {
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
  move(dt: number, held: ReadonlySet<string>, room: Room, npcs: readonly NPC[], flags: ReadonlySet<string>): Exit | undefined;
}
```

#### `constructor`

从出生点或最近的行进轨迹恢复队伍。

#### `stop`

使全队停止步行动画。

#### `move`

归一化斜向速度，分轴处理碰撞。每小步不超过一像素，以免越过狭窄的出口。

## [src/example/art/island.ts](../src/example/art/island.ts)

### `island`

绘制可步行的海岛庭院，静态图层置于灯塔前、角色后。

- 参数 `p`　使用 384 × 216 网格的像素绘图器。

```ts
export function island(p: Pixel): void;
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

## [src/example/map.ts](../src/example/map.ts)

签名中使用的本地类型

```ts
type Canvas = CanvasRenderingContext2D;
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

## [src/player/audio.ts](../src/player/audio.ts)

### `Cue`

播放器接受的事件名称。

```ts
export type Cue = 'move' | 'ok' | 'pulse' | 'hit' | 'win';
```

### `unlock`

在首次用户手势中初始化。拒绝音频权限时保留静音玩法。

```ts
export function unlock(): void;
```

### `toggleAudio`

切换音效并返回切换后的开关状态。

```ts
export function toggleAudio(): boolean;
```

### `sfx`

触发一次带快速起音和衰减的音效。

```ts
export function sfx(cue: Cue): void;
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

### `commands`

根据当前阶段绘制指令、判定条或结算提示。

```ts
export function commands(c: Ink, b: Encounter, story: boolean): void;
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
  readonly skin: Skin;
  readonly project: Project;
  readonly encounterId: string;
  game: Game;
  mode: Mode;
  paused: boolean;
  sound: boolean;
  constructor(canvas: HTMLCanvasElement, project: Project, skin: Skin, encounterId?: string);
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

### `drawArena`

渲染战斗框、灵魂、弹幕和倒计时。

```ts
export function drawArena(c: Ink, a: Arena): void;
```

### `grid`

像素战斗舞台，背景网格和地面分别滚动。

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
