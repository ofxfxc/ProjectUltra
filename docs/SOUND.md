# 声音与配乐

声音模块通过浏览器的 Web Audio API 实时合成。十三首场景配乐、38 个事件音与 16 种角色声线都随游戏脚本打包，离线打开单页即可使用。没有音频下载，也没有使用参考项目的录音、旋律或素材文件。

## 接入

在界面层初始化声音。游戏逻辑只需发出事件名，测试或服务端可以不启动音频设备。

```ts
import { unlock, music, sfx, setMix, pauseAudio, toggleAudio, disposeAudio } from 'project-ultra/player'

music('world')
setMix(0.62, 0.86, 0.8)
window.addEventListener('pointerdown', unlock)
window.addEventListener('keydown', unlock)

// 进入遭遇战
sfx('encounter')
music('battle')

// 逐字显示对话时，按角色指定声线
sfx('talk', 2)
```

- `unlock()` 在用户手势中申请浏览器音频权限。授权前可预选场景，瞬时音效则直接略过。无法取得音频设备时，游戏仍可继续。
- `music(scene)` 切换场景。连续选择同一场景或同曲的不同编配保持原进度。换曲时旧曲在 120 毫秒内淡出，新曲从第一小节进入。选择 `off` 仅关闭配乐。
- `sfx(cue, voice?)` 触发一次操作音。对白按编号选取声线，在六个音节间轮换。找不到的编号会回退到 0。可先用 `voiceBank.has(id)` 检查内置声线和自定义采样。
- `setMix(music, sound, dialogue)` 分别调整配乐、音效与对白，范围为 0 到 1。默认值依次为 0.62、0.86 和 0.8。省略第三项时对白跟随音效。
- `pauseAudio(true)` 停止当前声音和调度。恢复时调用 `pauseAudio(false)`，合成配乐从下一次待调度的十六分音符继续，录音从暂停点继续。
- `toggleAudio()` 切换总开关并返回当前是否启用声音。建议在用户手势内开启。
- `disposeAudio()` 在宿主销毁最后一个播放器时释放共享资源。自行绑定的事件监听也应由宿主解除。

## 十三首原创循环曲

各曲均为 4/4 拍，16 小节。后八小节使用变化的和声走向、错位乐句及第二声部。曲目在 [music.ts](../src/player/sound/music.ts) 中定义。

| 场景     | 曲名     | BPM | 一轮时长 | 编配                                         |
| -------- | -------- | --: | -------: | -------------------------------------------- |
| `world`  | 风向标   |  99 | 38.79 秒 | 三角波拨弦、左右交替的分解和弦、轻鼓         |
| `battle` | 逆流齿轮 | 146 | 26.30 秒 | 复合波主奏、切分低音、短促的反拍和声         |
| `boss`   | 黑潮警报 | 168 | 22.86 秒 | 方波主奏、半减七和弦、连续推进的底鼓         |
| `quiet`  | 熄灯之后 |  76 | 50.53 秒 | 缓慢起音的正弦波和声、稀疏旋律与回声，无鼓组 |
| `fair` | 把月光称两份 | 108 | 35.56 秒 | 玻璃音、低声答句、交替的木屐声 |
| `clatter` | 蒸笼打拍子 | 174 | 22.07 秒 | 左侧芯片音与右侧打击旋律交替，末段合奏 |
| `ascent` | 绳结以上 | 138 | 27.83 秒 | 三、三、二的低声部节奏和高音玻璃声 |
| `duskwing` | 还有一张月台票 | 116 | 33.10 秒 | 短笛和车轮分开演奏，桥段接入钟声 |
| `punchcard` | 迟到六十秒 | 162 | 23.70 秒 | 左侧钟舌与右侧剪钳对答，第九小节交换主次 |
| `homebound` | 窗台上的脚步 | 82 | 46.83 秒 | 八音盒、四处脚步和延续到下轮的和声 |
| `buttonhole` | 半价的星期三 | 106 | 36.23 秒 | 拨弦的重音每三拍一换，木管在第二遍接住句尾 |
| `selvage` | 裁两次 | 156 | 24.62 秒 | 左侧木轴和右侧短剪各自应答，独处时留下鼓和低音 |
| `firstlight` | 七点零三分 | 84 | 45.71 秒 | 同一条旋律从深夜跨到天亮，在织机上加进回声 |

在[《少了一寸的影子》](STITCH.md)里，店门合上以后仍能听见柜台的拨弦。战斗中如果只有一位裁缝留下，旋律会少一个声部。天台按是否已天亮改变混音，时钟继续向前。见[地图编配](../src/maker/examples/stitch/music.ts)、[两位裁缝的乐谱](../src/player/sound/selvage.ts)和[片尾](../src/player/sound/firstlight.ts)。

运行时以音频设备时钟排定节拍。每 32 毫秒检查一次未来 110 毫秒内的音符。长期挂起后会跳过积压的节拍。宿主切换地图、开战或进入首领阶段时调用一次 `music` 即可。

## 用同一段音乐跟随战局

《鲸灯夜市》里，两位摊主各自负责一件乐器。试着安抚锵仔，听右侧的应答消失，鼓声也会变轻。打开「战斗 → 出场名单与战后结算 → 编配与试听」，选「应答」。这里读的是锵仔的角色编号。把他移到编队第一格，声部仍跟着他。要让应答只在两人都能出招时出现，把条件改成「可出手数量 = 2」。

每个声部都有自己的条件组，最多四条，支持全部或任一满足。条件取自选招系统，包括角色是否在场、疲劳、阶段、HP、上波擦弹与场景开关。未指定角色时读取编队首位。上波没有发生时，擦弹次数没有读数，条件「等于 0」也不成立。行动与状态在编配里按总数或有无判断，具体编号留给选招规则使用。

「独听」和「听不满足时」只改变本次试听。可以把各声部切到不同档试听任意组合。应用编配会同时写入曲目和音量。选「沿用主题」或「无配乐」时，已保存的条件暂停生效。地图里在「天气与配乐」添加两条环境规则，选相同的曲子，给其中一条加开关，调低它的低音声部。踩到踏板后仍能接着刚才的节拍往下走。

![在「声部与条件」里试听应答声部，设置角色在场或开关打开时的音量](images/part-editor.png)

### 在 TypeScript 中切换声部

```ts
import { arrangeLoop, sceneLoop, styles, type SynthScore } from 'project-ultra/player'
import type { Plugin } from 'project-ultra'

export const duet: Plugin = {
  id: 'example/duet',
  api: 1,
  setup(scope) {
    const band = sceneLoop('clatter')
    const alone = arrangeLoop(band, { answer: 0, pulse: 0.35 })
    styles.score.patch(scope, (base, { battle, scene }) => {
      if (battle?.id !== 'dusk' || scene !== 'battle') return base
      const drummer = battle.combat.agents.find(a => a.id === 'enemy-1')
      const track: SynthScore = drummer?.active ? band : alone
      return { track }
    })
  },
}
```

`sceneLoop` 在首次使用时编译内置曲。`lead` 是主奏，`answer` 是应答，`bass` 是低音，`pulse` 是打击乐，`air` 是和声。静谧曲没有打击声部。`arrangeLoop` 接受 0 至 1 之间的音量，未写出的声部沿用上一份编配。对同曲切换编配，已经调度的音符自然衰减，后续起音使用新音量。写错声部名称会抛出异常。请在初始化阶段编配好要用的几种组合。

### 编写一段有前奏的短循环

```ts
import { composeLoop, arrangeLoop, music } from 'project-ultra/player'

const rhythm = composeLoop({ bpm: 112, steps: 15, division: 3, repeatFrom: 3 }, (at, unit) => {
  at(0, 'tick', ['noise', 2100, 920, unit, 0.12])
  for (const step of [3, 8, 12]) at(step, 'skin', ['sine', 174, 62, 1.4 * unit, 0.2])
  for (const step of [5, 11, 14]) at(step, 'tick', ['triangle', 650, 490, unit, 0.09])
})
music(arrangeLoop(rhythm, { tick: 0.6 }))
```

`unit` 是每步秒数。这里每拍三步，开头三步只奏一次，之后第 3 至 14 步循环。编写函数同步执行一次，写入时检查并冻结音色。每步最多 32 个音色层，整曲最多 8192 步、32768 层。内置谱和播放器都使用这个时钟。需要在无音频设备的测试里判断节拍时，请用 `scope.rhythm` 驱动玩法，避免依赖设备解锁或音频输出延迟。

## 事件表

| 用途 | 事件名及触发点                                                                            |
| ---- | ----------------------------------------------------------------------------------------- |
| 界面 | `menu` 打开菜单，`move` 移动光标，`ok` 确认，`back` 返回，`error` 不可执行                |
| 战斗 | `encounter` 遭遇，`attack` 出招，`critical` 暴击，`hit` 受伤，`defend` 防御，`spare` 饶恕 |
| 技能 | `pulse` 蓄力，`magic` 施法，`heal` 回复                                                   |
| 弹幕 | `graze` 擦弹，`shoot` 发射，`jump` 跳跃，`spinIn` 和 `spinOut` 战斗框进出                 |
| 结算 | `win` 胜利，`lose` 战败                                                                   |
| 地图 | `step` 脚步，`door` 门扉，`talk` 文字音节，`save` 存档                                    |
| 道具 | `buy` 购买，`equip` 装备，`chest` 打开宝箱                                                |
| 敌人 | `foeHit` 受击，`evade` 躲闪，`freeze` 冻结，`notice` 警觉                                 |
| 剧情 | `bellLow` 低钟声，`bellHigh` 高钟声，`railway` 列车                                       |
| 影院 | `projector` 放映机，`filmBreak` 断片，`shutter` 快门，`chuckle` 笑声 |

## 角色对话

声线 0–7 对应领队、拳手、术士、守夜人、向导、检票员、广播员与指挥。声线 8–15 依次为退件戳、零点、小折、钟尾、索影、岬、白鸥号和夜钓灯。

每种声线由基频、收音时的音高变化、两组共振峰、气声、时长、最小间隔和量化精度决定。音节在首次使用时合成并缓存。标点与空格不会发声，快速跳过整句也不会把多次起音挤在一起。

```ts
import { voices, voiceBank } from 'project-ultra/player'

voiceBank.set(42, {
  ...voices[1],
  pitch: 182,
  formants: [580, 1320],
  length: 0.065,
  interval: 0.052,
  ring: [940, 0.35, 0.042],
})
```

`ring` 模拟发音时物体本身的余响。三个数分别控制频率（Hz）、混合强度（0–1）和衰减时间（秒）。余响频率固定，超过采样频率一半时省略。项目外部插件也可用 `kit.voices`、`kit.voicePCM` 和 `kit.voiceBank` 试听或替换。

现在可以给地图台词或敌方发言设置 `voice: 42`，或在文中使用 `{voice:42}`。`{voice:off}` 让某一段安静，`{reset}` 恢复台词的默认声线。`voiceBank.remove(42)` 删除覆盖。详见[对白与过场](SCENES.md)。

## 自定义事件声

插件和场景可以直接调用 `playEffect` 叠加短包络或播放已解码的音频。它走音效音量，不占用全局事件名。[夜间回线的电话](../src/example/relay/receiver.ts)用几个错开的短音层分别模拟金属铃、机壳、拨片和拔线时的杂音。[接线互动](../src/example/relay/switchboard.ts)用模拟时钟安排提示，并在相同的模拟时刻判定按键。外部单文件插件可从 `PluginKit` 取得这些接口。

## 接入自己的录音

把获得使用许可的 WAV 或 Ogg 放进模板 `src`。下面的异步函数解码自有音乐、脚步和两枚短音节。将返回的函数传给 `createTheme({ score })`。请根据录音长度修改 `loopStart`、`loopEnd`，它们以秒为单位，前奏仅播放一次。

```ts
import { decodeAudio, setEffect, voiceBank, type Theme } from 'project-ultra/player'
import harbor from './harbor.ogg'
import foot from './step.wav'
import vowelA from './a.wav'
import vowelI from './i.wav'

export async function soundtrack(): Promise<NonNullable<Theme['score']>> {
  const [room, step, a, i] = await Promise.all(
    [harbor, foot, vowelA, vowelI].map((source) => decodeAudio(source)),
  )
  const track = { buffer: room, loopStart: 2, loopEnd: 18, gain: 0.4 }
  setEffect('step', { buffer: step, gain: 0.35, rate: 1.05 })
  voiceBank.set(42, { samples: [a, i], rates: [1, 0.98, 1.04], interval: 0.06 })
  return (game, fallback) => (fallback === 'world' && game.world.room.id === 'pier' ? track : undefined)
}
```

`decodeAudio` 支持二进制数组、本地文件的 `ArrayBuffer` 和内联的 Base64 音频。浏览器需支持相应编码。模板里的 WAV 和 Ogg 会直接编译成 `Uint8Array`。不要逐帧解码。解码失败时可以保留原有合成音，调用 `setEffect('step')` 即可恢复默认脚步。

`score(game, fallback, battle)` 在每个逻辑步读取。可以依据房间、剧情标记或 `battle?.combat.enemies[0].stage` 选曲。返回 `undefined` 沿用默认场景。频繁请求相同录音不会重新起奏。配乐、音效和声线注册表由页面上的播放器共享。`disposeAudio()` 会释放设备、清空动作音覆盖，声线覆盖由 `voiceBank.remove` 单独删除。

## 调整音色

[effects.ts](../src/player/sound/effects.ts) 为每个动作定义一到多个音色层。下例以 80 毫秒三角波上滑音开始，右侧稍后出现一个短泛音。

```ts
const layers = [
  ['triangle', 390, 520, 0.08, 0.12],
  ['sine', 1040, 1020, 0.11, 0.04, 0.03, 0.25],
] as const
```

每行从左到右依次是波形、起始赫兹数、结束赫兹数、时长、峰值增益、起音延迟、声像、起音时间。时间均以秒计。末三项可以省略。声像从 -1 的左侧到 1 的右侧。

[synth.ts](../src/player/sound/synth.ts) 提供三角波、正弦波、方波、锯齿波、定制谐波和带通噪声。配乐与音效各限制为 48 个活跃或已预约的音色层，超限回收最早的声部。总输出经过动态压缩并预留音量余量。

## 验证

运行 `node --test tests/audio.test.mjs tests/recordings.test.mjs`。若 Chromium 不在系统常见位置，可通过 `CHROME_PATH` 指定浏览器可执行文件。浏览器不可用时会明确跳过离线渲染测试。

测试遍历十三首乐曲全部 256 步，并通过浏览器的 `OfflineAudioContext` 渲染全部事件音、十三首曲目的循环交界和多音叠加片段，检查均方根、峰值和停止后的静音。实时上下文测试还验证用户手势、重复选曲、暂停、静音及资源释放。

## 导出声音，检查合成结果

`npm run resources -- "../Sound exports"` 输出完整素材库。单个音效的每一层使用[实时节点](../src/player/sound/synth.ts)与[导出工具](../tools/resources/pcm.ts)共用的音色、初频、滑音、包络与声像。对话声线直接复用原来的 PCM 生成器。配乐按 256 个十六分音符算出整段帧数，越过切点的延音折回开头。

导出工具使用[带限波表](../tools/resources/oscillator.ts)、指数滑音、带通噪声和立体声相加。正弦级数和滤波器系数可参照 [W3C Web Audio](https://www.w3.org/TR/webaudio-1.1/)。实时节点会先设好初频，再预约起音。这样从音频块中间开始的滑音不会借用振荡器的默认音高。浏览器实时混音还经过总线音量和压缩器，素材包提供未经过这一级处理的文件。

验证采样边界、声像、带限和延迟时运行 `node --test tests/pcm.test.mjs tests/audio.test.mjs`。
