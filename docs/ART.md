# 角色、关键帧与事件

[打开一幕剧场](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.15.0/ProjectUltra-v0.15.0-maker.html) · [下载原画](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.15.0/ProjectUltra-v0.15.0-Iris.zip) · [跟做一次](RETURN_POST.md) · [直接编写画笔](SPRITES.md) · [运行时扩展](PLUGINS.md)

地图上的信使会走路，台词旁的信使会说话。战斗时她收起翅膀保护信封。三处使用同一张图，每一处的动作、大小和反应都可以分开改。

![夜班信使的地图角色和对话立绘](images/post-intro-1.png)

## 第一次换角色

1. 在「剧本 → 角色与图集」里选使用位置。点「试用信使」，或用「导入图集」选择自己的文件。上方有独立的撤销与重做。
2. 在「常规姿势」选“受击”。保留「自动」时先找 `hurt`，也能改用其他标签。缺少动作时会继续尝试候选姿势，最后回到 `idle`、`default` 或任意第一个标签。
3. 在「对齐与速度」改位置。十字是绘图锚点，虚线是自动适配范围。地图人物以脚底为准，敌人以中心为准。切换「原比例」检查实际逻辑像素。「适应画布」会同时容纳整个动作和对齐框。改变图片大小不会改变移动碰撞。
4. 点「应用并返回」。用「从头试玩」看角色在游戏中的实际位置。要保留所有语言、地图和其他设置，请下载草稿。

| 文件 | 适合做什么 | 注意 |
| --- | --- | --- |
| 一张 PNG | 静态头像、场景物件、等宽网格 | 在「切帧与编排」指定行列，点原图格子按顺序选，或写 `1-4, 6, 4-2`。左上角是 1 |
| PNG 与 Aseprite JSON 同时选中 | 保留标签、逐帧毫秒、裁边、方向与重复 | 优先选 JSON Array。只支持单张未旋转图集。不会根据文件里的路径去加载图片 |
| `.sprite.json` | 原样还原一个角色的像素、动作、精确时长、缓动、标记、接续与署名 | 单独选一份。解压角色包后还有 PNG 和供其他软件使用的标签 JSON。那一份会取整毫秒并省略引擎扩展 |
| `.art.json` | 交换整个画册 | 包括尚未分配的图、使用位置和事件。导入会替换当前画册，可撤销。对象 ID 需与目标作品一致 |
| `src/draft.json` | 独立工程和编辑器交换整份数据 | 用创作页顶栏「打开」。自写 TypeScript 与导出时的脚本附件需单独保留 |

重新切帧写入同名标签会重设这段动作的时长和标记。想分开改一段，先给它一个新名字。删除标签前要解除相关事件和接续。一个标签的编辑会影响所有共用这张图的对象。位置、速度与标签别名只改当前分配。

### 按走过的距离播放脚步

选地图角色或巡逻者，打开「对齐与速度」。一轮从某只脚落地算到同一只脚再次落地，包含左右各一步。填地图逻辑像素，范围 0 至 4096。举例说，脚贴地的半个周期内在图上向后移动 12 像素，图集用 2 倍绘制，则每半轮走 24 个地图像素。「走一轮」应填 48。奔跑时如果向后走了 16 像素，「跑一轮」就填 64。

| 设置 | 取样方式 |
| --- | --- |
| 步行填 0 或留用默认值 | 按秒和播放倍率取样，旧图册走这一路 |
| 步行填正数，奔跑填 0 | 两种动作都按步行一轮的距离 |
| 两项都填正数 | 分别累积步行与奔跑的圈数，相加后得到动作进度 |

建议把行走、奔跑、左右转身的同一只脚放在同一相位。这样走半轮再改跑，即使两个标签的帧数不同，也能从半轮接着播。每帧的相对时长仍然有效。距离模式忽略播放倍率，画册用默认移速预演，进入游戏后以各角色实际发生的位移为准。墙体阻挡的位移不计入，站住后重新起步。单独设置倒地、待机、表情和事件反应时仍可使用各自的时钟。

### 落脚时响一次铃

1. 在常规姿势的 `walk.right` 选第 1 帧和半轮后的承重帧，分别加上 `step`。把正面、背面、奔跑动作的落脚位置也标出来。缺图时可以使用现有单侧动作镜像。给角色设置非零的步行周期距离。
2. 到「地图 → 房间事件」加一个「刚发生的事件」，选「动画帧标记」，标记名写 `step`，对象选择同伴，保留时长 0。第二项加脚下地砖或区域条件，要求全部成立。
3. 进入动作选响铃。同伴踏到指定的砖才会响。换成接通信号，就可以让机关降下。暂停或刷新显示不会再走一步。追击者的专用 `chase` 动作和走跑图集也能用相同的方法。
4. 事件反应中的帧标记同样可以作为条件。试给交互动作加一个 `开门` 标记，不必另加预设输出。接收方选择「动画帧标记」并填同名标记。剧本的自定义消息与标记互不混用。

程序按逻辑步查询两个圈数之间的标记，首次包含第 0 帧，其余取左开右闭区间。用 `Animator.cycleCues(name, from, to)` 也能把进度接入任意节拍或路径，首次的 `from` 传 `undefined`。`spriteCues(asset, pick, from)` 接受 `sampleSprite` 的里程采样结果。大步长下同一相位的重复经过会合并成 `count`，往返片段的正向和反向位置分别报告。需要逐次结算时由逻辑代码读取次数。房间条件只记最近一次。

## 给一句对白配两套口型

先将头像放进队员或物件的头像槽。编排多句对白时可以借用另一个人的头像。例如把录音机设为说话的物件，让这一行借用放映员的脸。把表情填成 `smile`，用以下四个标签试听。

| 标签 | 何时播放 |
| --- | --- |
| `idle` | 没设表情时的停顿 |
| `talk` | 普通口型 |
| `face.smile` | 微笑停顿 |
| `face.smile.talk` | 微笑时说话 |

`Speech.face` 可写 `self` 或绑定路径，如 `portrait/0`、`portrait/1`、`portrait/prop-operator`。`expression` 填表情名，省去前缀和后缀。没有专用口型时仍能保持表情。去掉整张头像后，文字会用回原先留给脸的宽度。[影院原画包](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.15.0/ProjectUltra-v0.15.0-Cinema.zip)里的五张近景都有可拆看的表情。[用同一套人物剪一场戏](FILM.md)

## 哪一帧发生了什么

常规姿势根据时间取样。暂停、拖动、绘制两次都不会多给一次奖励。事件反应在逻辑时钟上播放，进入指定帧时才会发出标记。默认播放一轮，随后交还常规姿势。可以选择沿用标签的循环和后继。次数 0 为无限重复，循环中的标记会反复触发。往返时中间帧会走过两次。

在「逐帧时长与事件」里选原始帧，填入 `knock`。到「事件反应」中给「与此对象交互」选这段动作。给 `knock` 加一个「开门」音效，再加一个「D · 接通」。把门的出现条件改成 D 断开。现在敲门者的手碰到门板之前，门会留在原地。再次进入前可以从地图的踏板断开 D。

| 一幕剧场提供的入口 | 信号 |
| --- | --- |
| 进入场景、调查对象、台词与结束、拾取、战后归来 | `arrive`、`interact`、`talkStart`、`talkEnd`、`pickup`、`win` |
| A 到 P 的开关改变 | `switch/A/on`、`switch/A/off` 等。进入战斗后先在该场战斗记忆里写，剧情胜利才提交 |
| 战斗开始、子菜单、切换敌方目标 | `start`、`menu`、`targetAttack`、`targetAct`、`targetSpare`、`targetExit` |
| 我方指令执行到作用点 | `attack`、`act`、`magic`、`defend`、`item`、`spare` |
| 敌方定招、弹幕、擦弹、伤害、TP 首次达到满值、新回合 | `ready`、`wave`、`graze`、`hit`、`full`、`round` |

「提前中止条件」会截掉尚未执行的帧，已经发出的标记仍然有效。同一位置收到下一段演出时，允许播放的新段落会接替旧段落。不同位置同时进行。试验 `until` 时建议做一次快速退出，再做一次等标记亮起后的退出。

在一幕剧场中，每个标记可输出声音或开关。一个输入里可配置 8 个输出，每个使用位置最多 16 个输入。这些是画册数据格式的约束，脚本仍可监听[完整事件表](SIGNALS.md)。额外的字符串会交给宿主解释，原画文件本身不能执行脚本。

## TypeScript 接口

### 创建图集并指定位置

`readSpriteAsset` 读取 `.sprite.json`。`readArtBook` 读取画册。自行从 Aseprite 获取图像时也可以这样组装。

```ts
import type { Plugin } from 'project-ultra'
import { createSpriteAsset, decodePng, importAseprite, readArtBook } from 'project-ultra/author'
import { applyArt } from 'project-ultra/player'

export async function dress(png: Uint8Array, tags: unknown): Promise<Plugin> {
  const asset = createSpriteAsset(await decodePng(png), importAseprite(tags))
  const book = readArtBook({
    format: 'ultra.art/1',
    sources: [{ id: 'ink', name: '墨水', asset }],
    bindings: {
      'npc/guide': { source: 'ink', dy: 2 },
      'portrait/guide': { source: 'ink', scale: 2 },
      'enemy/enemy-0': { source: 'ink', scale: 3 }
    }
  })
  return {
    id: 'my/storybook', api: 1,
    setup(api) {
      applyArt(api, book, {
        priority: 4,
        plan(pick, view) {
          if (view.place === 'npc' && view.game.world.has('night')) {
            pick.poses.unshift({ name: 'sleep' })
          }
        }
      })
    }
  }
}
```

将返回的插件放进 `Project.plugins`。`plan` 可以替换位置、姿势请求、锚点、时钟和缩放范围。返回 `false` 交给下一层。`lookupArt(events, slots)` 只查询当前作用域里已安装的静态分配，方便别的插件复用，查询不会执行画笔。优先匹配高优先级的画册，在同一本中按候选位置顺序查找。

| 画面 | 位置与回退 |
| --- | --- |
| 地图角色 | `walker/lan`。移动依次考虑跑步、走路、待机。缺右侧动作可镜像左侧动作 |
| 场景对象 | `npc/guide` → `prefab/模板名` → 各个 `tag/标签名`。可区分巡逻状态、说话和物件变化 |
| 对话头像 | `portrait/guide`，优先找 `face.表情`、`talk`、`idle` |
| 敌人 | `enemy/敌人ID`，以运行中的实例 ID 为准。`cast.prepare`、`cast.hold`、`cast.release`、`cast.recover` 对应不同施放阶段 |
| 我方 | `party/lan`。状态栏 `card/lan`、背包 `bag/lan` 和残影 `trail/lan` 没有独立分配时沿用战斗角色 |

名字要与工程中的 ID 匹配。后缀 `lan`、`guide`、`enemy-0` 是一幕剧场的示例值。切换语言保持 ID 不变。

### 给会动的角色放标记

`spriteBounds(asset, style)` 从所有动作的未裁切帧计算一个稳定的矩形。它使用绘制参数中的 `fit`、`scale`、`anchor`、`flipX` 和 `flipY`。`x`、`y` 相对于绘图锚点，`w`、`h` 是像素宽高。以脚底为原点时，角色的名字适合放在 `feet.y + bounds.y` 上方。贴图留白会参与排版。只想跟随角色实际露出的部分，可在绘制完成后读 [地图拾取范围](WORLD.md)。

### 临时接管角色

`bindSpriteTrack` 返回普通的 `PoseTrack`。下面用同一个逻辑游标驱动动作和上下位移。图像按帧切换，位移按每段的缓动插值。

```ts
import type { GameScope } from 'project-ultra'
import type { SpriteAsset } from 'project-ultra/author'
import { bindSpriteTrack } from 'project-ultra/player'

export function knock(room: GameScope, sheet: SpriteAsset) {
  const track = bindSpriteTrack(room, sheet, {
    id: 'door/hand',
    slots: ['npc/guide'],
    initial: 'guard',
    phases: ['world', 'dialogue'],
    finish: 'release',
    oneShot: true,
    transform(name, i) {
      return { y: name === 'guard' && i === 2 ? -4 : 0 }
    },
  })
  track.scope.on('animation:cue', ({ data }) => {
    if (data.track === track && data.cue === 'knock') {
      track.scope.emit('user:knock', { by: 'guide' })
    }
  })
  track.scope.on('animation:end', ({ data }) => {
    if (data.track === track) track.scope.dispose()
  })
  if (!track.play('guard', { restart: true })) track.scope.dispose()
  return track
}
```

图集中需有 `guard` 和 `knock`。`finish: 'release'` 只交还绘制权，适合重复播放的轨道。上例对一次性轨道同时释放了监听。支持 `queue`、速率、过渡、快照和 `effects`。如果不指定 `phases`，由调用者在自己的模拟步骤中调用 `track.step(dt)`。逻辑时间单位为秒。

### 从惊讶转到独舞

[气象台图集](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.15.0/ProjectUltra-v0.15.0-Weather.zip)有 4 幅有动画的背景、值班蟹、纸雨燕、小红伞和 6 件道具。`Weather.art.json` 保留 20 个角色和物件的绑定。只想改一件时选对应目录中的 `Sprite.sprite.json`。试着把画好的伞[挂到另一个角色身上](WEATHER.md#把雨伞交给另一个人)，转身和过门时不需要重画队员。

[剧场图集](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.15.0/ProjectUltra-v0.15.0-Theatre.zip)中每个人偶可以单独导入。想复原整场的绑定，请先打开[双人剧场范例](APPLAUSE.md)，再导入 `Theatre.art.json`。这会替换画册。只需要一张画时，先选角色再导入 `day/Sprite.sprite.json` 或 `night/Sprite.sprite.json`。

在「事件反应」里给搭档战败的输入选 `startle`，把「之后的常态」设为 `alone`。短促的受惊动作结束后，人物继续按独舞姿态等待。下一次攻击仍能打断等待，攻击结束又回到独舞。把输入换成搭档被饶恕，播放 `smile` 再回到 `wait`，效果就不同了。

![独舞前的反应、全队受击预告和当前说话者](images/duet-loss.png)

写 TypeScript 时，在 `ArtRoute` 上省略 `stance` 会保留原来的常态，写标签名能换姿态，`null` 恢复默认。每个绑定独立保留自己的状态，允许两个角色共用一张图。[原始绑定](../src/maker/examples/duet-art.ts) · [事件到动作](../src/maker/project/performances.ts)

### 一个人挨打，其他人怎么反应

打开「角色与图集」，选战斗角色或队员头像，在「事件」里选输入。给主角的头像选「本人 · 受伤」，给搭档的立绘选「同伴 · 受伤」，给敌人选「对方 · 受伤」。一次伤害就可以播放三种不同的动作。原来的「队伍受伤」仍可让全队同步震动。

| 触发时刻 | 可选输入 |
| --- | --- |
| 任意阵营的生命和防护变化 | `wound`、`heal`、`ward`、`break`、`fall` |
| 队员发起、协作、防御、被瞄准或复起 | `perform`、`assist`、`guard`、`marked`、`rise` |
| 敌人准备弹幕、疲惫、清醒或闪开 | `cast`、`tired`、`wake`、`dodge` |

`self/` 接到动作的参与者，`ally/` 接到同阵营其他还在场的角色，`opponent/` 接到另一阵营。群攻同时命中两个敌人时，两人会一起收到 `self/wound`，不会互相播放一次 `ally/wound`。一人倒下时另一个可以用 `ally/fall` 改常态。用 `ally/rise` 结束这段动作或恢复常态。候补不接收，退出战斗也会自动解除连接。

自行写项目时可以用任意输入名。下面给受到治疗的角色发 `self/bloom`，给其余人分别发 `ally/bloom`、`opponent/bloom`。`watchUnitCues` 区分行动命中时标和即时状态变化，实际试算和跳过的命中不会播放。完成前要取消可调用返回的函数。

```ts
import type { Encounter } from 'project-ultra'
import { fireBattleArt, watchUnitCues, type SpriteDirector } from 'project-ultra/player'

export function blooms(b: Encounter, d: SpriteDirector) {
  return watchUnitCues(b, ({ side, indices, kind }) => {
    if (kind === 'heal' || kind === 'rise') fireBattleArt(d, b, side, indices, 'bloom')
  }, d.scope)
}
```

只给头像时可以用 `battleSlots(b, 'party', 0, 'ally').filter(slot => slot.startsWith('card/'))` 再交给 `d.fire`。需要在跳过演出时仍改变结局的操作，接到 [逻辑事件](BATTLE.md#低血量触发一次回满再响应)。不要把通关所需的唯一开关放在可跳过的动画帧里。

[阵营与换位测试](../tests/battle-relations.test.mjs) · [动作时标测试](../tests/unit-cues.test.mjs) · [动画连接测试](../tests/performances.test.mjs)

### 自己定义事件词表

`applyArt` 负责日常姿势，`SpriteDirector` 消费画册里各位置的 `routes`。同一套画册可以交给完全不同的故事使用。例子中的房间在 NPC 接受交互时发送 `knock`，门锁只认可 `unlock` 输出。

```ts
import type { Plugin } from 'project-ultra'
import type { ArtBook } from 'project-ultra/author'
import { applyArt, SpriteDirector } from 'project-ultra/player'

export function doors(book: ArtBook): Plugin {
  return {
    id: 'example/doors', api: 1,
    setup(api) {
      applyArt(api, book)
      api.forRooms(({ world }, room) => {
        const director = new SpriteDirector(room, book, {
          id: 'door',
          phases: ['world', 'dialogue'],
          output(event) {
            if (event.signal === 'unlock') world.record({ set: 'opened' })
          }
        })
        room.on('npc:interact', ({ data }) => {
          director.fire('knock', ['npc/' + data.npc.id])
        })
        room.on('dialogue:end', () => director.fire('leave'))
      })
    }
  }
}
```

配套的分配可以这样写。`hand` 是图集的资源 ID，`touch` 是 `knock` 标签内某个原始帧的标记。

```json
{
  "source": "hand",
  "routes": [
    {
      "input": "knock",
      "clip": "knock",
      "until": "leave",
      "outputs": [{ "cue": "touch", "signal": "unlock" }]
    }
  ]
}
```

`director.at(slot)` 可以取出正在播放的轨道，`director.stop(slot)` 可随时中止。释放父作用域会清理整组动作。手写回合制项目可为每一场战斗建立自己的导演，在对应的 `battle:step` 里推进。给 `when` 加上实例检查，避免测试战斗与剧情争用画笔。

一幕剧场已在 [performances.ts](../src/maker/project/performances.ts) 接好了这层。给已经配置事件的画册发送 `api.emit('user:pier.input', { input: 'knock' }, 'npc/guide')` 可以定向触发一路。战斗输入要在数据里传当前 `battle`。监听 `user:pier.output` 可以在默认音效或开关执行之前改写或取消，`target` 是对应位置。参见[可卸载的问候插件](../addons/salute.mjs)和[动作时机测试](../tests/performances.test.mjs)。

[战斗布景](BACKDROP.md)会直接引用图集和动作。相同图集可以在多个位置和场次使用。

## 文件规格与排错

- 使用自制或获准使用的图像，在「图集与署名」记录作者、出处和许可。PNG 导入支持调色板、透明色、灰度、真彩、8 位通道及 Adam7 交错。16 位 PNG 和 APNG 请先导出静态 8 位精灵表。保留原工程以便调整图层、色彩配置和动画。运行时压缩的是解码后的 RGBA 像素。
- 单张最长边 4096 像素，面积不超过 1,048,576 像素，最多 64 个标签、2,048 次帧引用。一册最多 96 张、384 个使用位置、4,194,304 像素，序列化后最多 1,536 KiB。未分配的图也占用画册容量。宽屏下方会显示图集数、绑定数、全部画格的像素量和打包体积。换用透明留白多的大图集时，先看像素量再看文件大小。大项目可分章节安装画册，或直接编写[图层](SPRITES.md)。
- 角色在战斗中太大时检查倍率，选自动适配。速率是百分比，100 表示正常速度。只调整时长不会改变碰撞或敌人攻击判定。若要改变判定时机，接到逻辑标记并在战斗规则里处理。
- 标记未触发时检查动作是否被其他演出抢先接替、有没有提前中止、是否选择了正确的使用位置。标记名区分大小写。条件写入发生在逻辑步，不能用画布重绘次数来推断。
- 文件实现参考 [Aseprite 标签](https://www.aseprite.org/docs/tags/)、[图集导出](https://www.aseprite.org/docs/sprite-sheet/)、[PNG 规范](https://www.w3.org/TR/png-3/)和 [QOI 规范](https://qoiformat.org/qoi-specification.pdf)。

## English · Art workflow

Open Story → Characters & sprites. Assign a PNG, a PNG with its Aseprite JSON, or one `.sprite.json`. Edit Poses for automatic playback. Events play on the simulation clock. Use Edit cues to name a frame and connect it to a sound or a switch. Stop early on cancels the remaining frames. Apply & return commits this session. Save collection keeps all bindings. Sprite ZIP exports just the selected character.

## 日本語 · 画像とイベント

「キャラと画像」で PNG、PNG と Aseprite の JSON、または `.sprite.json` を割り当てます。「通常動作」は表示用です。「イベント」では「合図を編集」でコマに名前を付け、音やスイッチとつなぎます。「途中で止める条件」を指定すると後続の合図を中止できます。「適用して戻る」で作品に反映します。「画集を保存」は全体、「画像 ZIP」は一人分です。
