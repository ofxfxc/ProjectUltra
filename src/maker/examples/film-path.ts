/** @file 星星电影院的通行层与环境。中景图独立于脚底的地形，改画册不会改变可走范围。 */
import { gardenId } from '../../kit/index.ts'
import { blankGround, cols, rows, size } from '../project/ground.ts'
import { originalMap, type Placement } from '../project/placement.ts'
import { freshClimate, type Climate } from '../project/climate.ts'

/** @brief 影厅左右入口各有一条贯穿过道的踩踏区，从任意一侧进都能点灯。 */
export function floor(i: number): Placement {
  const ground = blankGround()
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const cell = x + y * cols
      const margin = Math.min(x, cols - 1 - x)
      const wall = margin < 2 || y < 10 || y > 14
      ground.base[cell] = gardenId(wall ? 'deep' : i === 0 ? 'slate' : i === 2 ? 'marble' : 'wood', wall)
      if (i !== 1) continue
      const lit = (ground.layers.B ??= Array<number>(size).fill(0))
      if (y === 16 && margin % 4 === 3) lit[cell] = gardenId('light', true)
      if (!wall && margin === 10) {
        ground.plates.push({ cell, edge: 'enter', channel: 'B', write: 'on' })
        ground.base[cell] = gardenId('switch')
        lit[cell] = gardenId('brass')
      }
    }
  return {
    ...originalMap(),
    guide: false,
    behavior: 'absent',
    ground,
    spawn: { x: i === 0 ? 384 : 166, y: 300 },
    facing: i === 0 ? 'up' : 'right',
  }
}

const light = (data: Partial<Climate>): Climate => ({ ...freshClimate(), ...data })
export function lights(i: number): Climate[] {
  const base = [
    light({ kind: 'rain', density: 21, tint: '#142756', wash: 7, wind: -32, song: 'world' }),
    light({ kind: 'clear', tint: '#110826', wash: 38, song: 'off' }),
    light({ kind: 'fireflies', density: 7, wind: 15, tint: '#303554', wash: 4, song: 'quiet' }),
    light({ kind: 'embers', density: 9, wind: -7, tint: '#5b293a', wash: 5, song: 'quiet' }),
  ]
  const changes = [
    light({ when: 'done', kind: 'clear', song: 'quiet', fade: 1400 }),
    light({
      when: 'B',
      kind: 'fireflies',
      density: 10,
      tint: '#ffc26a',
      wash: 3,
      wind: 11,
      song: 'quiet',
      fade: 1300,
    }),
    light({
      when: 'E',
      kind: 'fireflies',
      density: 16,
      wind: 31,
      tint: '#5abbcd',
      wash: 8,
      song: 'world',
    }),
    light({ when: 'L', kind: 'clear', tint: '#151523', wash: 55, song: 'off', fade: 1900 }),
  ]
  return [
    base[i],
    changes[i],
    light({
      when: 'G',
      kind: i ? 'fireflies' : 'petals',
      density: i ? 9 : 27,
      wind: 21,
      tint: '#fa945b',
      wash: 9,
      song: 'world',
      fade: 1400,
    }),
  ]
}
