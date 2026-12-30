/** @file 可选的原创像素画素材与绘制工具。导入时不创建画布，不依赖示例剧本。 */
import { castAreas, castFocus } from './areas.ts'
export { castAreas, castFocus, castBody } from './areas.ts'
import { drawPrompt } from './prompt.ts'
export {
  drawPrompt,
  layoutPrompt,
  placePrompt,
  type PromptOptions,
  type PromptLayout,
} from './prompt.ts'
import type { Theme } from '../player/index.ts'
import type { Ink } from '../player/paint.ts'
import { sky, twinkle } from './art/sky.ts'
import { tower, light } from './art/tower.ts'
import { island } from './art/island.ts'
import { Pixel, layer } from './art/pixel.ts'
import { drawCast } from './cast.ts'
import { drawParty, envoyInks } from './party.ts'
import { drawPortrait } from './walkers.ts'
import { drawEnemy } from './moth.ts'
import { keeper } from './sprites.ts'

export { type Ink, stamp, glint, frame, text, grid, outlined, glow } from '../player/paint.ts'
export type { StampKey, LocalStamp, InkVersion } from './field/stamp.ts'
export { ProjectedField, type FieldPaint } from './field/field.ts'
export { screenFacing, inFront } from './field/facing.ts'
export { foldPanel, type FieldPanel, type PanelPose } from './field/panels.ts'
export { tileContour, type TileEdge, type TileContour } from './field/contour.ts'
export { parallaxOffset, type Parallax, type ParallaxItem } from './field/parallax.ts'
export { fieldCards, type FieldCard, type FieldAppearance } from './field/cards.ts'
export { drawCast, collectCast, paintCastItem, type CastItem, type Prop, type Cast } from './cast.ts'
export { drawParty, envoyInks } from './party.ts'
export { drawEnemy } from './moth.ts'
export { walkerFrame, drawWalker, drawPortrait } from './walkers.ts'
export {
  gardenTiles,
  gardenId,
  gardenKind,
  gardenSolids,
  gardenSize,
  type GardenTile,
} from './garden/palette.ts'
export { drawGardenTile, drawGarden, type GardenPaint, type GardenReader } from './garden/draw.ts'
export { fixtureIcons, drawFixture, type FixtureIcon, type FixturePose } from './fixtures.ts'
export { keeper, beacon } from './sprites.ts'
export { Pixel, layer, random, facet } from './art/pixel.ts'
export { sky, twinkle } from './art/sky.ts'
export { island } from './art/island.ts'
export { tower, light } from './art/tower.ts'

let night: HTMLCanvasElement | undefined

/** @brief 768 × 432 星夜码头背景，适合脚底 y 在 278 至 380 之间的场景。 */
export function drawHarbor(c: Ink, t: number, brightness = 1) {
  night ??= layer((p) => {
    sky(p)
    tower(p, 274, 132)
    island(p)
  })
  c.drawImage(night, 0, 0)
  c.save()
  c.scale(2, 2)
  const p = new Pixel(c)
  light(p, 274, 132, t, brightness)
  twinkle(p, t)
  c.restore()
}

/** @brief 可局部替换的主题。前三名角色有各自造型，更多成员使用旅人配色，NPC 头像键为 guide。 */
export function createTheme(overrides: Partial<Theme> = {}): Theme {
  return {
    colors: ['#42eaff', '#ff56b1', '#63f4a6'],
    extraColors: envoyInks,
    drawParty,
    drawEnemy(c, i, x, y, t, mercy, b, pose) {
      const id = b.combat.agents[i]?.id ?? ''
      const design = /^enemy-\d+$/.test(id) ? Number(id.slice(6)) : i
      drawEnemy(
        c,
        design,
        x,
        y,
        t,
        mercy,
        ['hurt', 'frozen', 'defeated'].includes(pose.state),
        pose.tired,
      )
    },
    drawMap(c, g, t) {
      drawHarbor(c, t)
      drawCast(c, g, t)
      drawPrompt(c, g)
    },
    dialogue(_line, game) {
      if (game) return { avoid: castAreas(game.world), focus: castFocus(game.world) }
    },
    portrait(c, key, t, speaking, mood) {
      c.save()
      c.beginPath()
      c.rect(-46, -46, 92, 92)
      c.clip()
      if (key === 'guide') {
        c.scale(1.9, 1.9)
        keeper(c, 0, speaking ? 30 + Math.round(Math.sin(t * 22) * 2) : 30, t)
      } else drawPortrait(c, Math.max(0, Number.parseInt(key, 10) || 0), t, speaking, mood)
      c.restore()
    },
    ...overrides,
  }
}

export {
  WeatherField,
  weatherState,
  clearWeather,
  phenomena,
  weatherRanges,
  type Weather,
  type WeatherOptions,
  type WeatherChange,
  type Phenomenon,
  type Drift,
} from './weather/index.ts'
