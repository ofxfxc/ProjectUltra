/** @file 灯从深海里浮到水面的短过场。 */
import { Cutscene, type I18n } from '../../engine/index.ts'
import { sfx } from '../../player/audio.ts'
import { text, type Ink } from '../../player/paint.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import { drawAngler } from './art.ts'

/** @brief 泡沫与悬灯先出现，角色游近后再揭示场景标题。 */
export function undertow(tr: I18n) {
  return new Cutscene<Ink>(
    {
      at: 0,
      duration: 2.7,
      enter: () => sfx('bellLow'),
      draw(c, f, t) {
        c.save()
        const p = new Pixel(c)
        c.globalAlpha = Math.min(1, t * 3)
        p.rect(0, 0, 768, 432, '#04041d')
        p.glow(376, 243, 310, '#184f84', 0.7)
        for (let i = 0; i < 49; i++) {
          const x = Math.round(21 + ((i * 99) % 732) + 6 * Math.sin(i + t * 5))
          const y = Math.floor(432 - ((i * 63 + t * (65 + i)) % 432))
          const r = 1 + (i % 4)
          p.oval(x, y, r, r, '#56bddb')
          if (r > 1) p.oval(x, y, r - 1, r - 1, '#111b46')
        }
        const k = 1 - (1 - Math.min(1, t * 0.66)) ** 3
        c.save()
        c.translate(Math.round(388 + 500 * (1 - k)), Math.round(180 + 54 * (1 - k)))
        c.scale(1.55, 1.55)
        drawAngler(c, 0, 0, t, { state: 'idle' }, 1)
        c.restore()
        p.rect(0, 0, 768, 26, '#000')
        p.rect(0, 406, 768, 26, '#000')
        c.globalAlpha = Math.max(0, (f - 0.86) / 0.14)
        p.rect(0, 0, 768, 432, '#04041d')
        c.restore()
      },
    },
    {
      at: 1.1,
      duration: 1.5,
      enter: () => sfx('bellHigh'),
      draw(c, f) {
        c.save()
        c.globalAlpha = Math.min(1, f * 6, (1 - f) * 6)
        text(c, tr.t('angler.title'), 384, 348, 35, '#fff7ab', 'center', 640)
        c.restore()
      },
    },
  )
}
