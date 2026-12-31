/** @file 检票员的画笔。控制避让逻辑的碰撞体属于每颗弹，换原画不会改变手感。 */
import { scoreBook } from '../score.ts'
import type { Fare } from '../../art/rail/fares.ts'
export { listen } from '../score.ts'
export const score = scoreBook<Fare>('One Stop Further', (clip) => ({
  source: 'tickets',
  clip,
  turn:
    clip === 'swallow'
      ? 'flight'
      : clip === 'ticket' || clip === 'hand' || clip === 'feather' || clip === 'valid'
        ? 'body'
        : 'upright',
  draw: 'instead',
  fit:
    clip === 'ticket' || clip === 'hand' || clip === 'feather' || clip === 'valid'
      ? 'stretch'
      : 'contain',
  scale: clip === 'swallow' ? 118 : 105,
  rate: 100,
}))
