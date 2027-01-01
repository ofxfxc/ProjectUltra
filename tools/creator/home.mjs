/** @file 离线创作套件的三语入口。标题与资源计数来自本次组装。 */
import { readFile } from 'node:fs/promises'
import { embedFont } from '../notices.mjs'

const features = [
  [
    'Tools/Maker.html',
    'maker-map',
    ['一幕剧场', 'Pocket Stage', 'ひと幕シアター'],
    [
      '改地图、写对白，导出自己的短篇。',
      'Edit a map and publish a short story.',
      'マップと会話を編集して短編を作成。',
    ],
  ],
  [
    'Tools/Workshop.html',
    'line-speech3',
    ['战斗工作台', 'Workshop', 'ワークショップ'],
    [
      '按 F3 调整气泡、试弹幕、装插件。',
      'Press F3 for bubbles, replays and plugins.',
      'F3 で吹き出しや弾幕、拡張を試す。',
    ],
  ],
  [
    'Assets/index.html',
    'gallery',
    ['素材图鉴', 'Asset library', '素材カタログ'],
    [
      '逐帧看动作，试听音效和声线。',
      'Inspect frames, voices and sound effects.',
      'アニメのコマ送り、声と効果音の試聴。',
    ],
  ],
]
const tips = [
  ['← ↑ ↓ →', '移动', 'Move', '移動'],
  ['Z', '确认', 'Confirm', '決定'],
  ['X', '取消 / 跑步', 'Back / Run', '戻る・走る'],
  ['C', '菜单', 'Menu', 'メニュー'],
  ['V', '折页', 'Switch view', '視点切替'],
  ['F3', '工作台调试', 'Workshop tools', 'ワークショップの設定'],
]

/** @brief 用固定目录结构生成入口。所有图像来自同一份提交内的原创场景和工作台截图。 */
export async function home(version, api, events) {
  const [css, script] = await Promise.all(
    ['coverpage.css', 'home.js'].map((name) => readFile(new URL(name, import.meta.url), 'utf8')),
  )
  const copy = []
  const i = (...terms) => `<span data-key="${copy.push(terms) - 1}">${terms[0]}</span>`
  const col = (
    number,
    titles,
    rows,
  ) => `<section class="column"><h3><b>0${number}</b>${i(...titles)}</h3>
 ${rows
   .map(([path, meta, ...labels]) => {
     const state = [
       'Play/Adventure.html',
       'Play/EighthBell.html',
       'Play/AStitchShort.html',
       'Play/OneStopFurther.html',
       'Play/Whalelight.html',
       'Play/DayOff.html',
       'Play/OneMoreFrame.html',
       'Play/WeatherBelow.html',
       'Play/ApplauseForTwo.html',
       'Play/ReturnPost.html',
       'Play/MoonBowl.html',
       'Play/Nightline.html',
       'Play/Nightline-plugins.html',
       'MyGame/index.html',
       'Tools/Debug.html',
       'Tools/Recorder.html',
       'Tools/Recorder-Stitch.html',
     ].includes(path)
       ? ' data-localize'
       : path === 'Manual/README.html'
         ? ' data-guide'
         : ''
     return `<a class="row" href="${path}"${state}>${i(...labels)}<small>${meta}</small></a>`
   })
   .join('\n')}</section>`
  const cards = features
    .map(
      ([url, thumb, title, subtitle]) =>
        `<a class="entry" data-localize href="${url}"><img alt="" src="Engine/docs/images/${thumb}.png"><div><h2>${i(...title)}</h2>${i(...subtitle)}</div></a>`,
    )
    .join('\n')
  return embedFont(`<!doctype html>
<!-- LICENSE -->
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProjectUltra · ${version}</title><style>${css}</style></head><body>
<header><div class="logo"><svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#80e7d3" d="M7 0h2v4h2v2h2v1h3v2h-3v1h-2v2H9v4H7v-4H5v-2H3V9H0V7h3V6h2V4h2z"/><path fill="#fff6c6" d="M7 4h2v3h3v2H9v3H7V9H4V7h3z"/></svg>ProjectUltra</div>
<div class="ver">v${version}</div><select aria-label="语言 · Language · 言語" id="lang"><option value="zh-CN">简体中文</option><option value="en">English</option><option value="ja">日本語</option></select></header>
<main>
<p class="intro">${i(
    'ProjectUltra 是开源的 TypeScript 像素 RPG 引擎。先玩一段故事，再用「一幕剧场」改写地图、对白和战斗，导出离线单页游戏。',
    'ProjectUltra is an open-source TypeScript RPG engine. Play a story, edit its maps, dialogue and battles in Pocket Stage, then export a single offline HTML file.',
    'ProjectUltra はオープンソースの TypeScript 製 RPG エンジンです。短編を遊んだら、「ひと幕シアター」でマップや会話、戦闘を編集して、オフラインで遊べる HTML ファイルに書き出せます。',
  )}
<a data-localize href="Intro.html">${i('互动介绍', 'Interactive tour', '体験ガイド')}<span aria-hidden="true">→</span></a></p>
<div class="deck"><a class="cover" data-localize href="Play/Tidefold.html">
<img src="Engine/docs/images/tidefold.png" alt="">
<div class="label">${i('末班邮船', 'LAST MAIL BOAT', '最後の郵便船')}</div>
<h1>${i('折潮岬', 'Tidefold', '潮折り岬')}</h1>
<div class="start">${i('登船', 'Set sail', '船に乗る')}</div></a>
<div class="side">${cards}</div></div>
<div class="port">
${col(
  1,
  ['游玩与观摩', 'Play & watch', 'プレイと映像'],
  [
    ['Play/AStitchShort.html', 'Shop', '少了一寸的影子', 'A Stitch Short', '影をひと縫い'],
    ['Play/OneStopFurther.html', 'Cast', '多出来的一站', 'One Stop Further', 'もうひと駅'],
    ['Play/Whalelight.html', 'Wave', '鲸灯夜市', 'Whalelight Fair', '鯨灯夜市'],
    ['Play/DayOff.html', 'Lens', '影子放假那天', 'A Day Off', '影の休日'],
    ['Play/OneMoreFrame.html', 'Film', '散场以后', 'One More Frame', 'エンドロールのあとで'],
    ['Play/WeatherBelow.html', 'World', '海底气象台', 'The Weather Below', '海底気象台'],
    ['Play/ApplauseForTwo.html', 'Duo', '请把掌声分成两份', 'Applause for Two', 'ふたりぶんの拍手'],
    ['Play/ReturnPost.html', 'Art', '寄给长大的我', 'To Me, All Grown Up', 'おとなのぼくへ'],
    ['Play/MoonBowl.html', 'Map', '借一碗月亮', 'A Bowl of Moonlight', 'お月さまをひと椀'],
    ['Play/EighthBell.html', 'Maker', '等到第八声', 'The Eighth Bell', '八つ目の鐘を待って'],
    ['Play/Nightline.html', '03:17', '夜间回线', 'The Night Line', '夜間回線'],
    ['Play/Adventure.html', 'RPG', '借来的明天 · 两章', 'Borrowed Tomorrow', '借りものの明日'],
    [
      'Play/Nightline-plugins.html',
      '+4',
      '夜间回线 · 四插件版',
      'The Night Line + plugins',
      '夜間回線・拡張版',
    ],
    ['MyGame/index.html', 'MyGame', '最后一盏航灯 · 模板', 'Play the starter', 'テンプレートを遊ぶ'],
    [
      'Manual/docs/NIGHTLINE.html',
      'TS',
      '夜间回线制作笔记',
      'Inside The Night Line',
      '短編の制作ノート',
    ],
    [
      'Engine/docs/lesson/PocketStage.mp4',
      '01:20',
      '短篇制作教程',
      'Creator tutorial',
      '短編制作の手順',
    ],
  ],
)}
${col(
  2,
  ['开始创作', 'Create', 'つくる'],
  [
    [
      'Manual/docs/lesson/README.html',
      'JSON',
      '第一课 · 小灯蛾的假条',
      'Lesson · A Night Off',
      '灯り番の休暇届',
    ],
    [
      'Manual/docs/EIGHTH_BELL.html',
      'A–H',
      '第二课 · 等到第八声',
      'Lesson · The Eighth Bell',
      '八つ目の鐘を待って・制作',
    ],
    [
      'Manual/docs/MOON_BOWL.html',
      'TMJ',
      '第三课 · 借一碗月亮',
      'Lesson · A Bowl of Moonlight',
      'お月さまをひと椀・制作',
    ],
    [
      'Manual/docs/RETURN_POST.html',
      'PNG',
      '第四课 · 寄给长大的我',
      'Lesson · To Me, All Grown Up',
      'おとなのぼくへ・制作',
    ],
    [
      'Manual/docs/APPLAUSE.html',
      'Duo',
      '第五课 · 双人谢幕',
      'Lesson · Applause for Two',
      'ふたりぶんの拍手・制作',
    ],
    [
      'Manual/docs/WEATHER.html',
      'World',
      '第六课 · 海底气象台',
      'Lesson · The Weather Below',
      '海底気象台・制作',
    ],
    [
      'Manual/docs/FILM.html',
      'Film',
      '第七课 · 散场以后',
      'Lesson · One More Frame',
      'エンドロールのあとで・制作',
    ],
    [
      'Manual/docs/DAY_OFF.html',
      'Lens',
      '第八课 · 影子放假那天',
      'Lesson · A Day Off',
      '影の休日・制作',
    ],
    [
      'Manual/docs/WHALELIGHT.html',
      'Wave',
      '第九课 · 鲸灯夜市',
      'Lesson · Whalelight Fair',
      '鯨灯夜市・制作',
    ],
    [
      'Manual/docs/ONE_STOP.html',
      'Cast',
      '第十课 · 多出来的一站',
      'Lesson · One Stop Further',
      'もうひと駅・制作',
    ],
    [
      'Manual/docs/STITCH.html',
      'Shop',
      '第十一课 · 少了一寸的影子',
      'Lesson · A Stitch Short',
      '影をひと縫い・制作',
    ],
    ['Manual/MyGame.html', 'TS', '修改第一部游戏', 'Edit your first game', 'ゲームを改造する'],
    ['Manual/MyPlugin.html', 'TS', '写一个插件 · 回潮', 'Build a recall plugin', 'プラグインを作る'],
    ['Manual/docs/TIDEFOLD.html', 'TS', '折潮岬制作笔记', 'Inside Tidefold', '潮折り岬の制作ノート'],
    ['Manual/docs/PLUGINS.html', 'JS', '试装与导出插件', 'Ship your plugins', 'プラグインの同梱'],
    [
      'Tools/Recorder-Stitch.html',
      '4',
      '接手五条试玩路线',
      'Play from five recordings',
      '5つのルートを体験',
    ],
    ['Tools/Recorder.html', 'F7', '试玩录制与接手', 'Record and replay', 'プレイの記録と再現'],
    ['Tools/Planner.html', '中文', '发行准备清单', 'Release checklist (ZH)', '公開準備リスト（中国語）'],
    ['Tools/Debug.html', 'F3', '调试与逐帧检查', 'Frame debugger', 'フレーム単位のデバッグ'],
  ],
)}
${col(
  3,
  ['查阅与研究', 'Reference', '読む'],
  [
    ['Manual/README.html', 'DOCS', '创作手册', 'Creator guide', '制作ガイド'],
    ['Manual/docs/API.html', api, '接口检索', 'API search', 'API 検索'],
    ['Manual/docs/SIGNALS.html', events, '事件索引', 'Event reference', 'イベント索引'],
    [
      'Manual/docs/PATTERNS.html',
      'Wave',
      '弹谱与无伤路线',
      'Patterns and no-hit routes',
      '弾幕譜とノーダメージルート',
    ],
    ['Manual/docs/ART.html', 'TS', '角色、帧与事件', 'Art, frames & events', 'キャラクターとイベント'],
    ['Manual/docs/BUBBLES.html', 'UI', '排版与气泡', 'Bubbles & layout', '吹き出しと配置'],
    ['Manual/docs/BEHAVIOUR.html', 'AI', '状态机与效用决策', 'States and utility AI', '状態と効用 AI'],
    ['Manual/docs/ITEMS.html', 'TS', '物资与商店', 'Shops & inventory', 'お店と持ち物'],
    [
      'Manual/docs/PUBLISHING.html',
      'Web',
      '权属、登记和发行',
      'Rights and publication',
      '権利と登録・配信',
    ],
    ['Manual/docs/MARKETS.html', 'Web', '按地区核对', 'Regional checklist', '地域別の確認'],
    ['Manual/docs/EVENTS.html', 'TS', '事件、时钟与存档', 'Events & saves', 'イベントとセーブ'],
  ],
)}</div>
<div class="tips"><b>${i('游戏操作', 'Game controls', 'ゲーム操作')}</b>
${tips.map(([key, ...terms]) => `<div><kbd>${key}</kbd>${i(...terms)}</div>`).join('\n')}</div></main>
<footer>${i('源码在 Engine，扩展在 Plugins。仅加载可信的代码。', 'Source in Engine. Modules in Plugins. Load only trusted code.', 'ソースは Engine、拡張は Plugins。信頼できるコードのみ使用。')}
<a href="Manual/docs/PLUGINS.html">${i('插件安装', 'Plugin setup', '拡張の導入')}</a>
<a href="Manual/docs/BUILD.html">${i('构建选项', 'Build settings', 'ビルド設定')}</a>
<a href="LICENSE.txt">MIT</a><a href="https://github.com/ofxfxc/ProjectUltra">GitHub ↗</a></footer>
<script>const copy=${JSON.stringify(copy)}\n${script}</script></body></html>`)
}
