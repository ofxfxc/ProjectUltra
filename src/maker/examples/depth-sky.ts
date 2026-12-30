/** @file 各楼层的环境优先级。雨从屋顶追着玩家回到值班室。 */
import { freshClimate, type Climate } from '../project/climate.ts'

function sky(kind: Climate['kind'], values: Partial<Climate> = {}): Climate {
  return { ...freshClimate(), kind, ...values }
}
export function forecast(floor: number): Climate[] {
  const base: Climate[] = [
    sky('bubbles', { density: 19, wind: 7, song: 'quiet' }),
    sky('bubbles', { density: 34, wind: -19, song: 'world' }),
    sky('embers', { density: 14, wind: 56, tint: '#aa3759', wash: 5 }),
    sky('fireflies', { density: 28, wind: 14, tint: '#c26947', wash: 7, song: 'quiet' }),
  ]
  const bloom = sky('petals', { when: 'safe', density: 17, wind: 22, tint: '#ff9171', wash: 6 })
  const dry = sky('clear', { when: 'quiet', song: 'off', tint: '#473663', wash: 26, fade: 1100 })
  const rain = sky('rain', {
    when: 'E',
    wind: -72,
    density: floor === 3 ? 78 : 26,
    tint: '#304580',
    wash: floor === 3 ? 25 : 12,
    song: 'quiet',
    fade: 1350,
  })
  const morning = sky('fireflies', {
    when: 'F',
    density: 18,
    tint: '#ffc650',
    wash: 12,
    song: 'world',
    fade: 1600,
  })
  return [base[floor], bloom, rain, ...(floor ? [] : [morning]), dry]
}
