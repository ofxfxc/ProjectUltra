/** @file 夜市拆件包从同一部普通剧本生成。每份提示路线在打包前实跑并复核。 */
import { strToU8 } from 'fflate'
import { shareChart } from '../../src/chart/index.ts'
import { WaveRun } from '../../src/engine/index.ts'
import { whalelight } from '../../src/maker/examples/market.ts'
import { makeGame } from '../../src/maker/project/game.ts'
import { routeFile, inspectTake } from '../../src/maker/recording.ts'
import { artArchive } from './theatre.mjs'
import { scripts } from './market-input.mjs'
import { works } from './works.mjs'

const labels = [
  'mochi',
  'drums',
  'steam',
  'roll',
  'kitchen',
  'guard',
  'estuary',
  'rocket',
  'thread',
  'gift',
  'inversion',
]
const notes = `鲸灯夜市
先另存自己的作品。在「弹幕」的时间轴里打开「弹幕文件」，选择 Patterns 中的一份 .chart.json，点「整波替换」，再应用到波次。
回到试跑区，点「读取录像」，选择同名的 .route.json。用回放检查走位，或跳到一次擦弹前半秒接手。第 07 波可写开关 N。默认断开也能练习。
想单独借用一张图，在原画页选中对象，导入对应文件夹里的 Sprite.sprite.json。NightMarket.art.json 会替换整本画册和角色绑定。

Whalelight Fair
Save your draft first. On the timeline open Pattern file, choose a .chart.json in Patterns, then Replace entire wave and Apply.
Choose Load run and the matching .route.json. Replay, or jump to half a second before a graze and take over. Pattern 07 can set switch N. Leave it disconnected for practice.
To reuse one sprite, pick its role and import Sprite.sprite.json from its folder. NightMarket.art.json replaces the whole collection and its bindings.

鯨灯夜市
先に作品を保存してください。タイムラインの「弾幕ファイル」で Patterns 内の .chart.json を選び、ウェーブごと置換して適用します。
「記録を読込」で同名の .route.json を選びます。再生中にかすりの半秒前へ移動し、自分で続きを試せます。07 はスイッチ N を操作できます。練習時は接続不要です。
単体の画像なら、役を選び各フォルダーの Sprite.sprite.json を読み込みます。NightMarket.art.json は画集と割り当てをすべて置き換えます。

01 もち / 02 drums / 03 steam / 04 roll / 05 kitchen
06 shield / 07 fish / 08 fireworks / 09 dash / 10 gifts / 11 gravity
MIT · ProjectUltra contributors · See LICENSE
`

/** @brief 相同图集只需导入一次。每份文件自带所需图像，允许直接从空白工程开始。 */
export async function marketArchive() {
  const draft = whalelight('zh-CN', works.find((w) => w.key === 'market').save)
  if (draft.waves.length !== scripts.length || scripts.length !== labels.length)
    throw new Error('Missing Whalelight route')
  const project = makeGame(draft),
    entries = Object.create(null)
  for (const [index, w] of draft.waves.entries()) {
    const name = 'Patterns/' + String(index + 1).padStart(2, '0') + '-' + labels[index]
    entries[name + '.chart.json'] = strToU8(JSON.stringify(shareChart(w.chart, draft.art, w)) + '\n')
    const run = new WaveRun(project, 'dusk', index)
    try {
      while (!run.done) {
        const keys = scripts[index].find(([from, to]) => run.frames >= from && run.frames < to)
        run.step(new Set(keys?.slice(2)))
      }
      const take = inspectTake(draft, index, run.tape())
      if (take.status !== 'clear') throw new Error('Unverified ' + name + ' ' + (take.status ?? take))
      entries[name + '.route.json'] = strToU8(routeFile(w, take))
    } finally {
      run.dispose()
    }
  }
  return artArchive('NightMarket', draft.art, notes, entries)
}
