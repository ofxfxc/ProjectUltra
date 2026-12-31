/** @file 拆出《多出来的一站》的整本画册、八张独立弹谱和逐帧接触可校验的输入。 */
import { further } from '../../src/maker/examples/rail/index.ts'
import { works } from './works.mjs'
import { practiceArchive } from './practice.mjs'

const notes = `多出来的一站
先另存自己的剧本。在「弹幕 → 时间轴 → 弹幕文件」选择 Patterns 中的 .chart.json，选整波替换并应用。再从试跑区读取同名 .route.json。可以回到任意帧，接手余下的操作。
03 迎着齿轮冲过去。05 擦过车票会触发剪票声，原作里还会写入开关 J。07 先向左上再向左，短按六次确认键，逐张击穿废票。08 踩准四次脚步收齐赠票。
只借用一个角色时，导入对应文件夹内的 Sprite.sprite.json。Duskwing.art.json 会替换整本画册和分配。

One Stop Further
Save your script first. In the timeline, open a .chart.json under Patterns. Replace the wave and apply. Load the matching .route.json in practice. Rewind and take over at any frame.
03 Dash through the teeth. 05 Graze a ticket to hear the punch. In the story this also sets J. 07 Move up-left, then left. Tap confirm six times, once for each ticket. 08 Catch all four return fares.
Each Sprite.sprite.json works on its own. Duskwing.art.json replaces the entire art book and assignments.

もうひと駅
作業中の作品を保存してください。タイムラインで Patterns の .chart.json を開き、ウェーブ全体を置き換えて適用します。練習で同名の .route.json を読み込みます。好きな位置に戻して途中から操作できます。
03 歯車をダッシュですり抜けます。05 切符をかすめると検札の音が鳴ります。本編ではスイッチ J も入ります。07 左上、左と進んで決定を六回押し、切符を一枚ずつ撃ち抜きます。08 招待券を四枚集めましょう。
一人だけ借りるなら Sprite.sprite.json を使います。Duskwing.art.json は画集と割り当て全体を置き換えます。

MIT · ProjectUltra contributors · See LICENSE
`

// 单位为 1/60 秒，包含起点，不含终点。松开再按下才能发射下一发普通弹。
const routes = [
  ['chime', [[0, 9, 'up']], { graze: 5 }],
  ['hands', [[0, 32, 'up']], { graze: 2 }],
  ['rewind', [[40, 75, 'ok']], { parry: 2 }],
  ['change', [[0, 9, 'left']], { pickup: 1 }],
  ['checks', [[0, 46, 'right', 'up']], { graze: 1 }],
  ['late', [[0, 9, 'left', 'up']], { graze: 5 }],
  [
    'void',
    [
      [0, 16, 'left', 'up'],
      [16, 32, 'left'],
      ...[54, 108, 162, 198, 252, 306].map((f) => [f, f + 3, 'ok']),
    ],
    { break: 6, heal: 6 },
  ],
  [
    'home',
    [
      [0, 12, 'up'],
      [94, 102, 'down'],
      [133, 141, 'down'],
      [169, 177, 'down'],
    ],
    { heal: 4 },
  ],
]
/** @brief 取与发行单页一致的剧本编号。独立路线文件允许在空白工程中复查。 */
export function stationArchive() {
  const story = further('zh-CN', works.find((w) => w.key === 'station').save)
  return practiceArchive('Duskwing', story, routes, notes)
}
