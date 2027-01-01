/** @file 演员图集共用的拍表。样例可以选择该表，也可以给 strip 传入自己的动作和帧号。 */
import type { strip } from './strip.ts'

/**
 * @brief 49 格的攻击、施法与反应。保留连贯挥击，分段播放时在出手判定处衔接。
 * @details cue 的下标是对应片段内的画格序号。合并和拆分的出手都只响一次。
 */
export function performanceClips(): Parameters<typeof strip>[1] {
  const from = (start: number, n: number) => Array.from({ length: n }, (_, i) => start + i)
  return {
    idle: [[0, 1, 2, 1, 0, 1, 2, 1, 0, 3, 0, 1], 6],
    walk: [[0, 1, 2, 1], 10],
    attack: [from(4, 15), 18, false, { 9: 'swing' }],
    'attack.prepare': [from(4, 8), 16, false],
    'attack.recover': [from(12, 7), 19, false, { 1: 'swing' }],
    guard: [[19], 1],
    hit: [[20, 21, 20, 21, 1], 14, false],
    ko: [[22], 1],
    cast: [from(23, 8), 12, true, { 3: 'shine' }],
    act: [from(31, 8), 12],
    item: [from(39, 4), 8],
    victory: [from(43, 6), 9],
  }
}

/** @brief 32 格的交谈、出招、受伤、结果与伙伴退场反应。预备和持续蓄力阶段不会再次触发发射。 */
export function opponentClips(): Parameters<typeof strip>[1] {
  const octave = Array.from({ length: 8 }, (_, i) => i)
  return {
    idle: [[0, 1, 2, 1, 0, 1, 2, 1, 3, 0, 1], 6],
    walk: [[0, 1, 2, 1], 10],
    talk: [[4, 5, 6, 4, 7, 6], 11],
    speak: [[4, 5, 6, 7], 11],
    alert: [[1, 8, 10, 9, 8, 1], 8],
    bow: [[1, 8, 9, 10, 20, 21, 9, 8, 0], 12, false, { 4: 'nod' }],
    cast: [octave.map((i) => i + 8), 12, false, { 4: 'strike' }],
    'cast.prepare': [[8, 9, 10], 12, false],
    'cast.hold': [[11], 8, false],
    'cast.release': [[12, 13], 14, false, { 0: 'strike' }],
    'cast.recover': [[14, 15], 12, false],
    volley: [[9, 10, 11, 12, 13, 14, 15], 19, false, { 3: 'strike' }],
    hurt: [[16, 17, 16, 18, 17, 19, 0], 20, false],
    defeated: [[16, 17, 18, 19, 21, 22], 9, false],
    tired: [[20, 21, 22, 23], 5],
    ready: [[24, 25, 26, 27, 26, 25], 7],
    alone: [[28, 29, 30, 31, 30, 29], 5],
    frozen: [[17], 1],
    pacified: [[18, 19, 20, 21, 22], 8, false],
    spared: [[24, 25, 26, 27], 8, false],
  }
}

/** @brief 敌方 32 格的参考重心曲线，附发射与说话的分帧标志。各图集单独决定如何运用。 */
const sw = [0, 1, 2, 1, 0, -1, -2, -1]
export function cue(n: number) {
  const i = n & 7
  const hit = n >= 16 && n < 20,
    sleep = n >= 20 && n < 24,
    grin = n >= 24 && n < 28,
    alone = n >= 28 && n < 32
  const cast = n >= 8 && n < 16,
    shoot = cast && (i === 4 || i === 5),
    blink = n === 3 || n === 7 || n === 31
  const cry = shoot || n === 4 || n === 6 || n === 7
  const dx = cast ? [0, 1, 2, 5, -4, -3, -1, 0][i] : hit ? [6, 4, 2, 0][i] : 0
  const dy = cast ? [0, 1, 2, 4, -3, -2, -1, 0][i] : hit ? 3 : sleep || alone ? 4 + sw[i] : sw[i]
  return { n, i, dx, dy, hit, sleep, grin, alone, cast, shoot, blink, cry }
}
export type Cue = ReturnType<typeof cue>
