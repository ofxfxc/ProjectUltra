/** @file 汇总玩家实际词典和作者设定的触发位置。不构造 Game，不安装插件。 */
import { transcript } from '../../author/transcript.ts'
import { I18n } from '../../engine/i18n.ts'
import { playerMessages } from '../../player/locales/index.ts'
import type { Draft } from '../project/draft.ts'
import { makeGame } from '../project/game.ts'
import { battleCues } from './battle-cues.ts'
import { mapCues } from './map-cues.ts'
import { counterCues } from './counter-cues.ts'

/**
 * @brief 从已裁剪的公开稿建立可比对的审读记录。
 * @param data 使用 preparePage 或 webPackage 返回的 data，不接收原始工程或角色运行状态。
 * @details 每个文案按语种、键、复数列出一次。再用键关联任意数量的审读位置，不重复计算译文。
 */
export function scriptReport(data: Draft) {
  const p = makeGame(data)
  const { locales = {} } = p
  const tr = new I18n(p.locale, playerMessages, locales)
  const languages = Object.keys(locales)
  const text = transcript(tr, languages).map((row) => ({
    ...row,
    source: Object.hasOwn(locales[row.locale], row.key)
      ? 'project'
      : Object.hasOwn(playerMessages[row.locale as keyof typeof playerMessages] ?? {}, row.key)
        ? 'player'
        : 'engine',
  }))
  const keys = new Set(text.map((t) => t.key))
  const cues = [...mapCues(data), ...counterCues(data), ...battleCues(data)].filter((c) =>
    keys.has(c.key),
  )
  return { format: 'ultra.script/1', project: data.id, languages, text, cues }
}
