import type { Encounter } from '../../engine/index.ts'
import { frame, text, glint, type Ink } from '../paint.ts'

/** @brief 所有攻击条同时向左行进。最左侧白线为靶心，黄色范围对应实际的满伤窗口。 */
export function timing(c: Ink, b: Encounter, colors: readonly string[]) {
  const track = b.timing!
  const stride = 31
  const target = 195,
    start = 747
  const speed = (start - target) / track.lead
  const perfect = Math.max(2, Math.round(track.perfect * speed))
  const next = track.next!
  const rows = track.rows
  const first = Math.max(0, rows.indexOf(next) - 2)
  const visible = rows.slice(first, first + 3)
  const top = Math.round(379 - ((visible.length - 1) * stride) / 2)
  const tr = b.i18n
  visible.forEach(({ actor, at, judged, quality }, index) => {
    const center = top + index * stride
    const color = colors[actor] ?? '#fff'
    text(c, tr.resolve(b.combat.party[actor].name), 21, center, 22, color, 'left', 87)
    frame(c, 115, center - 13, 634, 26, actor === next.actor ? color : '#44374b', '#040308', 2)
    const dt = (judged ?? track.time) - at
    const x = Math.round(target - dt * speed)
    c.save()
    c.beginPath()
    c.rect(117, center - 14, 630, 28)
    c.clip()
    c.fillStyle = color
    c.globalAlpha = 0.4
    for (let i = 1; i <= 15; i++) c.fillRect(target + 34 * i, center - 1, 3, 3)
    c.fillStyle = '#ffe536'
    c.globalAlpha = 0.29
    c.fillRect(target - perfect, center - 11, 2 * perfect, 22)
    c.globalAlpha = 1
    c.fillStyle = '#fff496'
    c.fillRect(target - perfect, center - 10, 2, 20)
    c.fillRect(target + perfect - 2, center - 10, 2, 20)
    c.fillStyle = '#fff'
    c.fillRect(target - 2, center - 12, 4, 24)
    if (judged !== undefined) {
      const tint = quality === 1 ? '#fff228' : quality ? color : '#ff5361'
      const burst = Math.min(1, (track.time - judged) * 6)
      c.fillStyle = tint
      if (quality) c.fillRect(x - 3, center - 11, 6, 22)
      if (quality === 1) glint(c, x, center, Math.round((1 - burst) * 15 + 3), tint)
      text(
        c,
        quality ? Math.round(quality * 100) + '%' : tr.t('ui.miss'),
        727,
        center,
        18,
        tint,
        'right',
        108,
      )
    } else {
      if (x > 745) {
        c.fillStyle = color
        for (let j = -4; j <= 4; j++) c.fillRect(733 + Math.abs(j) * 2, center + j * 2, 3, 2)
      } else {
        for (let j = 5; j > 0; j--) {
          c.globalAlpha = (6 - j) * 0.1
          c.fillStyle = color
          c.fillRect(x + j * 6, center - 10, 4, 20)
        }
        c.globalAlpha = 1
        frame(c, x - 5, center - 13, 10, 26, '#fff', color, 2)
      }
    }
    c.restore()
  })
  if (rows.length === 1) {
    const hint = tr.t('ui.timing', { hero: b.combat.party[next.actor].name })
    text(c, hint, 384, 415, 18, '#fff', 'center', 719)
  }
}
