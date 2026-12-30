/** @file 木偶戏的关键姿势。手和脚使用二维关节坐标，头、袖口、衣摆有各自的延迟。 */
export const acts = [
  'idle',
  'talk',
  'cast',
  'hurt',
  'ready',
  'bow',
  'startle',
  'alone',
  'smile',
  'reach',
  'exit',
  'freeze',
] as const
export type Act = (typeof acts)[number]
export type Puppet = 'day' | 'night'
type Point = [x: number, y: number]
export type Pose = {
  act: Act
  beat: number
  sway: number
  head: Point
  waist: Point
  left: Point
  right: Point
  toe: Point
  closing: boolean
  mouth: number
  sad: boolean
  lift: number
  flash: boolean
}

const frame = (row: number[], i: number) => row[i % 8]
const breath = [0, -1, -2, -2, -1, 0, 1, 1]
const rock = [0, 1, 2, 1, 0, -1, -2, -1]
const step = [0, 1, 2, 4, 5, 3, 2, 1]
const swell = [0, 1, 3, 6, 8, 7, 4, 1]

/** @brief 坐标以一格 76 × 76 为基准，足尖在基线 70。两只木偶在呼吸时略有错拍。 */
export function pose(kind: Puppet, act: Act, i: number): Pose {
  const day = kind === 'day',
    beat = i + (day ? 0 : 2)
  const bounce = frame(breath, beat)
  let sway = frame(rock, beat)
  const q = frame(swell, i)
  let bow = 0,
    tilt = 0,
    jump = 0
  let left: Point = day ? [16 + sway, 44 + bounce] : [14, 40 + sway]
  let right: Point = day ? [56, 36 - sway] : [61, 31 + bounce]
  let toe: Point = day ? [51, 69] : [54, 64 + bounce]
  let sad = false,
    closing = i === 6,
    mouth = 0
  let lift = frame(step, beat),
    flash = false
  switch (act) {
    case 'talk':
      mouth = frame([1, 4, 3, 0, 2, 4, 1, 0], i)
      left = [13, 36 - q]
      right = [49, 40 + bounce]
      break
    case 'cast':
      left = [frame([23, 28, 31, 25, 11, 8, 11, 16], i), frame([45, 39, 32, 28, 21, 23, 33, 42], i)]
      right = [55 + frame(rock, i), 39 - q * 2]
      toe = [53, 68 - q]
      jump = -Math.floor(q / 2)
      sway = frame([1, 3, 4, 3, -1, -3, -3, -1], i)
      lift = q + 2
      flash = i === 4 || i === 5
      closing = false
      mouth = i >= 4 && i <= 5 ? 3 : 0
      break
    case 'hurt':
      sway = frame([7, 5, 3, 1, 2, 1, 0, 0], i)
      bow = frame([2, 3, 6, 8, 6, 4, 4, 3], i)
      right = [60, 41 - bow]
      left = [28, 43 + bow]
      sad = true
      closing = i < 5
      mouth = i < 3 ? 3 : 0
      break
    case 'ready':
    case 'smile':
      jump = -Math.round(q / 2)
      left = [21 + Math.round(q / 2), 39 - q]
      right = [52 - Math.round(q / 2), 39 - q]
      toe = [54, 64 - q]
      closing = act === 'smile' || i === 4
      lift = q
      mouth = 2
      break
    case 'bow':
      bow = Math.round(q * 1.6)
      left = [35, 43 + Math.round(q / 2)]
      right = [55 + Math.round(q / 2), 40 - q]
      toe = [50, 69]
      closing = i > 1 && i < 7
      lift = q
      break
    case 'startle':
      jump = frame([0, -3, -5, -4, -2, 1, 1, 0], i)
      right = [53, 39 + Math.ceil(q / 2)]
      left = [26, 34 + Math.ceil(q / 2)]
      closing = i >= 5
      sad = true
      mouth = i < 6 ? 4 : 0
      tilt = 3
      break
    case 'exit':
      jump = -Math.floor(i / 2)
      right = [56 + sway, 22 - i]
      left = [33, 40]
      toe = [55, 66 - i]
      closing = true
      mouth = 2
      break
    case 'reach':
      left = [14, 43 - q]
      right = [56, 35]
      tilt = -2
      mouth = 1
      break
    case 'freeze':
      left = [17, 29]
      right = [53, 40]
      mouth = 3
      sad = true
      break
    case 'alone':
      bow = 7 + Math.floor(bounce / 2)
      sad = true
      closing = i < 3
      left = [24, 53 + bounce]
      right = [51, 52 - bounce]
      toe = [48, 69]
      lift = 0
      break
  }
  const waist: Point = [38 + sway, 46 + jump + Math.round(bounce / 2)]
  const head: Point = [37 + sway + tilt - Math.round(bow * 0.64), Math.max(17, 22 + bounce + jump + bow)]
  return { act, beat: i, head, waist, left, right, toe, closing, mouth, sad, lift, flash, sway }
}
