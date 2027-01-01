/** @file 《少了一寸的影子》分件素材。每一波都附有可接手、在空白项目也能复跑的无伤输入。 */
import { stitch } from '../../src/maker/examples/stitch/index.ts'
import { works } from './works.mjs'
import { practiceArchive } from './practice.mjs'

const notes = `少了一寸的影子
先备份手上的剧本。打开「弹幕 → 时间轴 → 弹幕文件」，读入 Patterns 下的 .chart.json，选择整波替换并应用。在试跑区读入同名 .route.json，可以逐帧退回并接手。
01 擦过红扣，在原故事里会拉紧通道 H 的线。03 等红扣瞄准再挪步。04 冲过红扣，它会散成能捡的线星。05 顺着顶针向右走。09 移到左上，朝右点射五次，不给纸卷裂开的机会。
Needlework.art.json 会替换整本画册和分配。只拿一张图时，在对应子目录中选择 Sprite.sprite.json。

A Stitch Short
Back up your draft. In the timeline, import a .chart.json from Patterns, replace the whole wave and apply. In practice open the matching .route.json. Rewind and take over at any frame.
01 Graze a red button. In the story this pulls thread H taut. 03 Wait for the buttons to aim before moving. 04 Dash through a button to shake out a star. 05 Follow the thimbles to the right. 09 Move up and left. Tap five shots to the right before the paper rolls split.
Needlework.art.json replaces the whole art book and assignments. To borrow a single sprite, open Sprite.sprite.json from its folder.

影をひと縫い
まず今の台本を保存します。時間軸で Patterns の .chart.json を読み込み、波全体を置き換えて適用します。練習で同名の .route.json を読み込めば、好きなコマまで戻って交代できます。
01 赤いボタンをかすめると、本編では糸 H が張ります。03 狙いが決まったら移動。04 ボタンにダッシュすると星がほどけます。05 指ぬきを右に追いかけます。09 左上へ移動し、紙がほどける前に右へ五発撃ちます。
Needlework.art.json は画集と割り当てをすべて置き換えます。一枚だけなら各フォルダーの Sprite.sprite.json を使います。

MIT · ProjectUltra contributors · See LICENSE
`

// [起帧, 终帧) 60 Hz，按故事里卷先生的五波、小裁的五波排列。
const routes = [
  [
    'buttons',
    [
      [0, 8, 'left', 'down'],
      [63, 71, 'down'],
    ],
    { graze: 4 },
  ],
  ['bobbin', [[0, 21, 'right', 'down']], { graze: 3 }],
  [
    'pull',
    [
      [54, 72, 'up'],
      [138, 156, 'down'],
      [222, 240, 'up'],
    ],
    { graze: 5 },
  ],
  ['unwind', [[12, 343, 'ok']], { parry: 5, pickup: 3 }],
  ['thimbles', [[0, 20, 'left'], ...[69, 95, 121, 147].map((f) => [f, f + 10, 'right'])], { heal: 5 }],
  ['pins', [[0, 28, 'up']], { graze: 4 }],
  [
    'blades',
    [
      [60, 70, 'up'],
      [151, 161, 'down'],
      [242, 252, 'up'],
    ],
    { graze: 6 },
  ],
  [
    'ribbons',
    [
      [0, 16, 'right', 'down'],
      [110, 126, 'right'],
    ],
    { graze: 4 },
  ],
  [
    'scraps',
    [[0, 18, 'left', 'up'], [18, 33, 'left'], ...[63, 125, 187, 249, 311].map((f) => [f, f + 3, 'ok'])],
    { break: 5 },
  ],
  [
    'gifts',
    [
      [0, 24, 'left', 'down'],
      [24, 28, 'right', 'down'],
      [28, 36, 'down'],
      [36, 54, 'right'],
    ],
    { pickup: 5 },
  ],
]

/** @brief 使用与单页相同的剧本生成十对波次和逐帧输入记录。 */
export function sewingArchive() {
  return practiceArchive(
    'Needlework',
    stitch('zh-CN', works.find((w) => w.key === 'stitch').save),
    routes,
    notes,
  )
}
