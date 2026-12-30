/** @file 《蒸笼打拍子》。摊主的两件乐器从左右声道互相插话，最后四小节一起落拍。 */
import { composeLoop } from './program.ts'
import { instruments } from './instruments.ts'
const bars = [
  [36, 55, 58, 63],
  [41, 57, 60, 63],
  [44, 55, 60, 63],
  [43, 53, 59, 62],
  [36, 55, 58, 63],
  [41, 57, 60, 63],
  [38, 53, 57, 60],
  [43, 53, 59, 65],
  [44, 55, 60, 63],
  [46, 56, 62, 65],
  [39, 55, 58, 62],
  [36, 55, 58, 63],
  [41, 56, 60, 63],
  [38, 56, 60, 65],
  [43, 53, 59, 62],
  [43, 53, 59, 63],
]
const call = [
  [
    [0, 72, 4],
    [3, 67, 3],
    [6, 75, 2],
    [8, 77, 3],
    [11, 70, 4],
  ],
  [
    [0, 69, 5],
    [6, 72, 3],
    [9, 75, 5],
    [14, 69, 3],
  ],
  [
    [0, 68, 3],
    [3, 67, 4],
    [8, 72, 3],
    [11, 75, 3],
    [14, 72, 3],
  ],
  [
    [0, 71, 6],
    [10, 65, 3],
    [13, 67, 3],
  ],
  [
    [1, 72, 4],
    [4, 67, 3],
    [7, 75, 2],
    [9, 77, 3],
    [12, 70, 4],
  ],
  [
    [1, 69, 3],
    [5, 72, 3],
    [9, 79, 5],
    [15, 77, 2],
  ],
  [
    [0, 74, 5],
    [5, 69, 3],
    [8, 65, 5],
    [14, 62, 2],
  ],
  [
    [0, 65, 5],
    [4, 71, 6],
    [10, 74, 3],
    [13, 77, 3],
  ],
  [
    [3, 75, 6],
    [10, 72, 5],
  ],
  [
    [1, 74, 5],
    [8, 70, 4],
    [11, 68, 3],
  ],
  [
    [0, 67, 5],
    [7, 63, 4],
    [12, 70, 3],
  ],
  [
    [2, 72, 7],
    [10, 67, 6],
  ],
  [
    [0, 68, 3],
    [3, 72, 4],
    [6, 77, 6],
    [12, 80, 4],
  ],
  [
    [0, 77, 5],
    [5, 74, 3],
    [8, 68, 3],
    [11, 65, 4],
  ],
  [
    [0, 67, 4],
    [3, 74, 4],
    [6, 71, 3],
    [9, 65, 4],
    [13, 62, 4],
  ],
  [
    [2, 63, 3],
    [5, 65, 4],
    [10, 59, 6],
  ],
]
export function clatter(bpm: number) {
  return composeLoop({ bpm, steps: 256 }, (at, unit) => {
    for (let i = 0; i < 16; i++) {
      const [root, ...triad] = bars[i]
      const { note, bell, click, drum } = instruments(at, unit, i)
      const answer = i % 2 === 1,
        breakdown = i >= 8 && i < 12
      const part = answer ? 'answer' : 'lead',
        back = answer ? 'lead' : 'answer'
      for (const [s, k, l] of call[i]) {
        if (answer) bell(s, k, l * 1.9, 0.155, 0.35, part)
        else {
          note(part, s, k, l * 1.86, 0.106, 'chip', -0.27, 0.008)
          note(part, s, k - 12, l * 1.15, 0.078, 'triangle', -0.33)
        }
        if (i >= 12) note(back, s, k - 12, l * 1.72, 0.067, 'sine', answer ? -0.28 : 0.31, 0.016, 0.3)
      }
      for (const [j, k] of triad.entries()) {
        note(
          back,
          [2, 7, 12][j],
          k + 12,
          breakdown ? 5.4 : 3,
          0.052,
          answer ? 'triangle' : 'sine',
          answer ? -0.43 : 0.42,
        )
        if (!breakdown)
          for (const s of [4, 12]) note('air', s, k, 2.9, 0.042, 'chip', (j - 1) * 0.4, 0.008, j * 0.15)
      }
      for (const s of breakdown ? [0, 3, 8, 14] : [0, 3, 6, 8, 11, 14]) {
        const pitch = root + (s === 3 || s === 11 ? 12 : s === 14 ? 7 : 0)
        note('bass', s, pitch, 4.8, 0.19, 'triangle')
        note('bass', s, pitch, 3.1, 0.064, 'chip')
      }
      for (const s of breakdown ? [0, 8] : [0, 6, 8, 11]) drum(s, 0.208)
      for (const s of [4, 12]) drum(s, 0.158, 0.19, true)
      for (const s of [2, 6, 10, 14]) click(s, 0.103, s < 8 ? -0.48 : 0.48)
      if (i % 4 === 3) {
        drum(13, 0.1, -0.5, true)
        drum(15, 0.139, 0.44, true)
      }
    }
  })
}
