/** @file 《鲸灯夜市》的共用色板。海面用靛青和青绿，摊位、鱼灯和人物的受光面用暖朱红。 */
import { strip, type Strip } from '../strip.ts'
export { at, disc, wrap, box } from '../shapes.ts'
export { type Pixel, tile, facet } from '../iris/ink.ts'
export { random } from '../../../kit/art/pixel.ts'

export const ink = '#0d0a24',
  night = '#1c133d',
  iris = '#302052',
  plum = '#51305e',
  wine = '#70254c',
  maroon = '#a12848',
  scarlet = '#e54141',
  red = '#ff6040',
  apricot = '#ff9355',
  peach = '#ffbd79',
  bronze = '#a9573a',
  ochre = '#e98834',
  gold = '#ffbf47',
  butter = '#ffe988',
  light = '#fff9c0',
  white = '#fffef2',
  navy = '#14234a',
  blue = '#21427a',
  azure = '#2e74bc',
  mist = '#699fdc',
  sky = '#9edaf1',
  ice = '#cefff4',
  pool = '#105572',
  bay = '#107e97',
  jade = '#16b4b2',
  mint = '#61f0cc',
  lilac = '#d39bea',
  grape = '#79569b',
  pink = '#f77498',
  rose = '#ffb9b6'
export const swing = [0, 1, 2, 1, 0, -1, -2, -1],
  octave = swing.map((_, i) => i)
export function sheet(spec: Strip, clips: Parameters<typeof strip>[1]) {
  return strip(spec, clips, 'Whalelight Fair · ProjectUltra / MIT')
}
