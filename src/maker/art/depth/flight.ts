/** @file 纸雨燕的关键帧。翼尖、喙、尾羽与重心分别取样。帧表可重复使用。 */
export const poses = [
  'idle',
  'talk',
  'cast',
  'hurt',
  'ready',
  'droop',
  'tilt',
  'ice',
  'flee',
  'bow',
] as const
export type Posture = (typeof poses)[number]
export interface Flight {
  dx: number
  dy: number
  dip: number
  wing: number
  tail: number
  gap: number
  eye: 'open' | 'closed' | 'hurt' | 'smile' | 'shut'
  storm: boolean
}
const hover = [0, 1, 3, 4, 3, 1, 0, -1]
const wing = [0, 6, 14, 32, 42, 38, 18, 4]
const tail = [0, 0, 2, 3, 4, 3, 1, -1]
/** @brief 受击时先向后缩，蓄力时抬起前翼，发招时向前冲。 */
export function flight(pose: Posture, i: number): Flight {
  const s: Flight = {
    dx: 0,
    dy: hover[i],
    dip: 0,
    wing: wing[i],
    tail: tail[i],
    gap: 0,
    eye: i === 6 ? 'closed' : 'open',
    storm: false,
  }
  switch (pose) {
    case 'idle':
      break
    case 'talk':
      s.wing = Math.round(s.wing * 0.54)
      s.dip = [0, -1, -2, 0, 1, 2, 1, 0][i]
      s.gap = [1, 3, 0, 3, 5, 0, 2, 1][i]
      break
    case 'cast':
      s.dx = [0, 2, 3, 3, -1, -6, -3, 0][i]
      s.dy = [1, 0, -1, -3, -2, 3, 5, 1][i]
      s.wing = [33, 22, 8, 0, 19, 63, 45, 21][i]
      s.tail = [4, 3, 2, 0, -2, -3, 0, 3][i]
      s.dip = i < 4 ? 2 : -2
      s.storm = true
      s.gap = i === 4 || i === 5 ? 5 : 0
      break
    case 'hurt':
      s.dx = [2, 4, 5, 4, 3, 1, 1, 0][i]
      s.dy = [0, -4, 0, 6, 6, 4, 3, 1][i]
      s.wing = [18, 2, 6, 32, 57, 43, 23, 9][i]
      s.dip = i < 5 ? 5 : 2
      s.eye = i < 6 ? 'hurt' : 'shut'
      s.gap = i < 4 ? 4 : 0
      break
    case 'ready':
      s.eye = 'smile'
      s.wing = Math.round(s.wing * 0.7)
      s.tail -= 4
      s.dip = 1
      break
    case 'droop':
    case 'ice':
      s.dy = 6 + Math.round(s.dy * 0.65)
      s.wing = 49 + tail[i]
      s.dip = 6
      s.tail = 6
      s.eye = 'shut'
      break
    case 'tilt':
      s.dx = -3
      s.dip = -3
      s.gap = i === 4 ? 3 : 0
      s.wing = 10 + tail[i] * 3
      s.eye = 'open'
      break
    case 'flee':
      s.dy = [2, 3, 6, 2, 0, -2, -4, -5][i]
      s.wing = [15, 8, 3, 0, 8, 27, 41, 55][i]
      s.eye = 'smile'
      break
    case 'bow':
      s.dy = [0, 1, 4, 8, 7, 5, 1, 0][i]
      s.dip = [1, 3, 6, 10, 11, 8, 2, -1][i]
      s.wing = [29, 16, 9, 3, 2, 6, 17, 24][i]
      s.eye = i >= 2 && i <= 5 ? 'shut' : 'open'
      break
  }
  return s
}
