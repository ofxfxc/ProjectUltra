/** @file 《绳结以上》。低声部三、三、二推进。第二段将小船的旋律倒转，由玻璃音接奏。 */
import { composeLoop } from './program.ts'
import { instruments } from './instruments.ts'

const changes = [
  [35, 54, 57, 62],
  [31, 54, 59, 62],
  [38, 54, 57, 61],
  [33, 52, 59, 61],
  [35, 54, 57, 62],
  [38, 54, 57, 61],
  [40, 55, 59, 62],
  [42, 52, 58, 61],
  [31, 54, 59, 62],
  [33, 52, 57, 61],
  [35, 54, 57, 64],
  [30, 52, 58, 61],
  [31, 54, 59, 62],
  [38, 54, 57, 61],
  [40, 55, 59, 62],
  [42, 52, 58, 61],
]
const flight = [
  [
    [2, 66, 5],
    [5, 73, 4],
    [8, 71, 9],
  ],
  [
    [1, 67, 5],
    [5, 66, 7],
    [12, 62, 4],
  ],
  [
    [0, 61, 5],
    [3, 64, 5],
    [6, 69, 4],
    [9, 74, 9],
  ],
  [
    [4, 73, 10],
    [12, 69, 6],
  ],
  [
    [2, 66, 5],
    [5, 73, 4],
    [8, 71, 7],
    [14, 74, 3],
  ],
  [
    [0, 76, 6],
    [5, 73, 6],
    [11, 69, 7],
  ],
  [
    [3, 67, 6],
    [6, 71, 9],
    [14, 66, 3],
  ],
  [
    [0, 64, 6],
    [5, 61, 7],
    [12, 70, 6],
  ],
  [
    [2, 78, 4],
    [5, 71, 4],
    [8, 74, 8],
  ],
  [
    [0, 76, 5],
    [5, 73, 5],
    [10, 69, 8],
  ],
  [
    [1, 66, 5],
    [4, 71, 8],
    [11, 76, 6],
  ],
  [
    [2, 73, 6],
    [8, 70, 7],
  ],
  [
    [0, 71, 5],
    [3, 74, 5],
    [6, 78, 6],
    [12, 79, 7],
  ],
  [
    [4, 76, 6],
    [10, 73, 7],
  ],
  [
    [0, 74, 6],
    [5, 71, 6],
    [10, 67, 8],
  ],
  [
    [1, 66, 9],
    [8, 61, 5],
    [12, 58, 6],
  ],
]

export function ascent(bpm: number) {
  return composeLoop({ bpm, steps: 256 }, (at, unit) => {
    for (let i = 0; i < 16; i++) {
      const { note, drum, click, bell } = instruments(at, unit, i)
      const [root, x, y, z] = changes[i]
      const high = i >= 8 && i < 12
      for (const [s, k, l] of flight[i]) {
        if (high) bell(s, k, l * 2.55, 0.135, 0.21)
        else {
          note('lead', s, k, l * 2, 0.105, 'chip', -0.12, 0.024)
          note('lead', s, k - 12, l * 2.1, 0.085, 'triangle', 0.16, 0.04)
          note('lead', s, k + 0.06, l * 1.2, 0.039, 'sawtooth', 0.41, 0.014, 0, -0.09)
        }
        note('answer', s, k + (high ? -12 : 0), l * 1.76, 0.05, 'sine', -0.53, 0.04, 2.92)
      }
      for (const [j, k] of [x, y, z].entries()) {
        note('air', 0, k, 24, 0.054, 'sine', (j - 1) * 0.64, 0.29, j * 0.39)
        if (i >= 4) note('air', 8, k + 12, 11, 0.035, 'triangle', (1 - j) * 0.48, 0.12, j * 0.24)
      }
      for (const [j, k] of [x, z, y, z + 12, x + 12, y + 12, z, x + 12].entries()) {
        if (high && j % 2) continue
        note('answer', j * 2 + 1, k, 3.67, 0.065, 'triangle', j % 2 ? -0.37 : 0.38)
      }
      for (const s of high ? [0, 8] : [0, 3, 6, 8, 11, 14]) {
        const pitch = s === 6 || s === 14 ? root + 7 : s === 3 ? root + 12 : root
        note('bass', s, pitch, high ? 12 : 5.1, 0.18, 'triangle')
        note('bass', s, pitch, high ? 8 : 3.2, 0.068, 'chip')
        if (!high) click(s, 0.069, s % 2 ? 0.32 : -0.31)
      }
      if (!high) {
        drum(0, 0.223)
        drum(8, 0.213)
        if (i !== 15) drum(11, 0.19)
        drum(4, 0.142, -0.18, true)
        drum(12, 0.145, 0.16, true)
        if (i % 4 === 3) for (const s of [13, 14, 15]) drum(s, 0.128 + 0.015 * (s - 13), 0.32, true)
      } else if (i % 2 === 0) drum(0, 0.142)
    }
  })
}
