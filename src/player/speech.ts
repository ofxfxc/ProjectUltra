import type { Encounter } from '../engine/index.ts'
import { text, type Ink } from './paint.ts'
export { balloon } from './bubbles.ts'

/** @brief 公告敌方目标，未预定具体目标时仅显示即将使用的操作。 */
export function tell(c: Ink, b: Encounter) {
  const line = b.speech
  if (!line) return
  const intent = b.intents.find((i) => i.source === line.source)
  const target = intent?.target
  const tr = b.i18n
  const whom =
    target === 'all'
      ? tr.t('hint.all')
      : target !== undefined
        ? tr.resolve(b.combat.party[target].name)
        : ''
  text(c, line.speaker + (whom ? '  ▶  ' + whom : ''), 384, 358, 24, '#ffe55b', 'center', 716)
  text(c, line.done ? tr.t('ui.next') : tr.t('ui.skip'), 384, 402, 18, '#fff', 'center', 716)
}
