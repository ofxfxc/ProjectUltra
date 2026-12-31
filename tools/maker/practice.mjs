/** @file 从普通剧本打包图集、弹谱和实测录像。发行时用引擎重跑，不能只看文件内的统计。 */
import { strToU8 } from 'fflate'
import { shareChart } from '../../src/chart/index.ts'
import { WaveRun } from '../../src/engine/index.ts'
import { makeGame } from '../../src/maker/project/game.ts'
import { routeFile, inspectTake } from '../../src/maker/recording.ts'
import { artArchive } from './theatre.mjs'
/**
 * @brief 一波一份按键区间。先独立演算，再用导入流程复核同一段录像。
 * @param title 分件包名。
 * @param draft 发行用的剧本。
 * @param rows 与波次同序的文件名、键位与可选的接触次数下限。
 * @param notes 包内说明。
 */
export async function practiceArchive(title, draft, rows, notes) {
  if (draft.waves.length !== rows.length) throw new Error('Missing routes for ' + title)
  const project = makeGame(draft)
  const entries = Object.create(null)
  for (const [index, w] of draft.waves.entries()) {
    const [label, buttons, counts] = rows[index]
    if (!buttons || !/^[a-z][a-z-]*$/.test(label))
      throw new Error('Invalid practice row ' + title + ' ' + index)
    const name = 'Patterns/' + String(index + 1).padStart(2, '0') + '-' + label
    entries[name + '.chart.json'] = strToU8(JSON.stringify(shareChart(w.chart, draft.art, w)) + '\n')
    const run = new WaveRun(project, 'dusk', index)
    try {
      while (!run.done) {
        const keys = buttons.find(([from, to]) => run.frames >= from && run.frames < to)
        run.step(new Set(keys?.slice(2)))
      }
      const take = inspectTake(draft, index, run.tape())
      if (take.status !== 'clear') throw new Error('Unverified ' + name + ' ' + (take.status ?? take))
      for (const [kind, min] of Object.entries(counts ?? {})) {
        const count = take.cues.filter((c) => c.kind === kind).length
        if (count < min) throw new Error(name + ' expected ' + min + ' ' + kind + ', got ' + count)
      }
      entries[name + '.route.json'] = strToU8(routeFile(w, take))
    } finally {
      run.dispose()
    }
  }
  return artArchive(title, draft.art, notes, entries)
}
