/** @file 小型合奏的乐器。时值按十六分音符记谱，声像单位为左右声道之间的位置。 */
import type { WriteTone } from './program.ts'

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
type Part = 'bass' | 'pulse' | 'lead' | 'answer' | 'air'
type Voice = 'sine' | 'triangle' | 'chip' | 'square' | 'sawtooth'
/** @brief 每一小节都以零为起点，尾音可跨过小节线。 */
export function instruments(at: WriteTone, unit: number, bar: number) {
  const offset = bar * 16
  function note(
    part: Part,
    step: number,
    pitch: number,
    len: number,
    gain: number,
    voice: Voice,
    pan = 0,
    attack = 0.004,
    lag = 0,
    bend = 0,
  ) {
    at(offset + step, part, [
      voice,
      hz(pitch),
      hz(pitch + bend),
      unit * len,
      gain,
      unit * lag,
      pan,
      attack,
    ])
  }
  return {
    note,
    bell(step: number, pitch: number, len: number, gain: number, pan: number, part: Part = 'lead') {
      note(part, step, pitch, len, gain, 'sine', pan, 0.007)
      note(part, step, pitch + 12.04, len * 0.45, gain * 0.29, 'triangle', pan, 0.003)
      note(part, step, pitch + 19.46, len * 0.16, gain * 0.22, 'sine', -pan, 0.002)
    },
    drum(step: number, gain: number, pan = 0, high = false) {
      at(
        offset + step,
        'pulse',
        ['sine', high ? 290 : 154, high ? 108 : 48, high ? 0.175 : 0.32, gain, 0, pan],
        ['noise', high ? 5280 : 2250, 740, high ? 0.088 : 0.038, gain * 0.46, 0, pan],
      )
    },
    click(step: number, gain: number, pan: number) {
      at(
        offset + step,
        'pulse',
        ['noise', 7000, 3600, 0.066, gain, 0, pan],
        ['triangle', 973, 865, 0.036, gain * 0.48, 0, pan],
      )
    },
  }
}
