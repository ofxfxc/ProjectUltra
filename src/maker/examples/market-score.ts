/** @file 夜市纸鱼沿飞行方向转身，票根随本体旋转。 */
import type { Picture } from '../../chart/index.ts'
import type { glintTags } from '../art/market/glints.ts'
import { scoreBook } from './score.ts'
export { listen } from './score.ts'
export const score = scoreBook<(typeof glintTags)[number]>('Whalelight Fair', (light) => {
  const turn: Picture['turn'] =
    light === 'sprat' || light === 'comet' ? 'flight' : light === 'ticket' ? 'body' : 'upright'
  return { source: 'glints', clip: light, turn, draw: 'instead', scale: 110, rate: 100 }
})
