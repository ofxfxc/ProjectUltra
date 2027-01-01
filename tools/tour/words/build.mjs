/** @file 报告不附玩家程序或内部词典。图片路径只用工具生成的编号。 */
import { localPage } from '../local-page.mjs'
const render = localPage(import.meta.url)

export function wordsPage(transcript, run) {
  return render({
    ...transcript,
    locale: run.locale,
    shots: run.shots.map(({ frame, title }) => ({ frame, title })),
  })
}
