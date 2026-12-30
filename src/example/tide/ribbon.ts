/** @file 折页拨盘、目标文字与就近交互标。对话、菜单和存档页打开时自动退场。 */
import { topActivity, type Game } from '../../engine/index.ts'
import { Pixel, facet } from '../../kit/art/pixel.ts'
import { text, type Ink } from '../../player/paint.ts'
import { fontFace } from '../../player/typography.ts'
import type { PixelStage } from '../../player/space/stage.ts'
import { viewOrder, stand } from './layout.ts'
import { flightLevel } from './messenger.ts'
import { dial } from './fold.ts'
import type { TideScene } from './scene.ts'
import { gold, ink, mint, navy, paper, steel, white } from './figures.ts'

function tabs(c: Ink, scene: TideScene) {
  const { x, y, unit, height } = dial
  const p = new Pixel(c)
  p.rect(x - 32, y + 4, 31, height - 8, ink)
  p.rect(x - 28, y + 7, 23, height - 14, paper)
  p.rect(x - 26, y + 9, 19, height - 18, navy)
  text(c, 'V', x - 16, y + height / 2 - 1, 16, paper)
  p.rect(x - 2, y - 2, unit * 3 + 4, height + 4, ink)
  for (let i = 0; i < 3; i++) {
    const on = scene.mode.state === viewOrder[i]
    const px = x + i * unit
    const mid = px + unit / 2
    const bg = on ? gold : steel
    p.rect(px + 1, y, unit - 2, height, bg)
    p.rect(px + 3, y + 2, unit - 6, height - 4, on ? ink : navy)
    p.rect(px + 6, y + height - 3, unit - 12, 3, on ? gold : steel)
    if (on) facet(p, gold, [mid - 5, y + height], [mid + 5, y + height], [mid, y + height + 6])
    text(c, ['2½', '2D', '3D'][i], mid, y + height / 2 - 1, 18, on ? gold : paper)
  }
}

const anchor: Record<string, number> = {
  bell: 12,
  'tide-star': 85,
  boat: 69,
  gull: 33,
  keeper: 99,
  postmark: 69,
  letter: 65,
}

export function ribbon(
  c: Ink,
  game: Game,
  scene: TideScene,
  stage: PixelStage,
  fold: number,
  t: number,
) {
  const w = game.world
  if (w.dialogue || game.shop || w.encounter || topActivity(game.events)) return
  c.save()
  tabs(c, scene)
  const p = new Pixel(c)
  const n = w.nearby
  const on = scene.mode.state === 'page'
  const message = !w.has('tide.rung')
    ? 'stepBell'
    : !w.has('tide.mail')
      ? on
        ? 'jump'
        : 'fold'
      : !w.has('tide.done')
        ? 'bring'
        : 'back'
  if (!scene.rig.moving) {
    if (n && !(on && n.id === 'bell' && w.has('tide.rung'))) {
      const pos = stage.camera.project(stand(n, fold, n.id === 'gull' ? flightLevel(w, fold) : 0))
      if (pos) {
        const x = Math.round(pos.x),
          y = Math.round(
            Math.max(72, pos.y - (anchor[n.id] ?? 61) * pos.scale - 14 + Math.sin(t * 5) * 2),
          )
        p.rect(x - 12, y - 12, 24, 24, ink)
        p.rect(x - 10, y - 10, 20, 20, paper)
        p.rect(x - 8, y - 8, 16, 16, ink)
        text(c, 'Z', x, y - 1, 14, gold)
        facet(p, ink, [x - 8, y + 12], [x + 8, y + 12], [x, y + 20])
        facet(p, paper, [x - 4, y + 12], [x + 4, y + 12], [x, y + 16])
      }
    }
    const caption = w.i18n.t('tide.' + message)
    c.font = fontFace(18)
    const half = Math.min(330, Math.ceil(c.measureText(caption).width / 2) + 26)
    p.rect(384 - half, 388, half * 2, 32, '#0d0b20eb')
    for (const side of [-1, 1]) {
      const x = 384 + side * (half - 12)
      facet(p, side < 0 ? gold : mint, [x, 399], [x + 4, 404], [x, 409], [x - 4, 404])
      p.rect(x, 403, 1, 2, white)
    }
    text(c, caption, 384, 403, 18, paper, 'center', half * 2 - 44)
  }
  c.restore()
}
