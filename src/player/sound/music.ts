/** @file 原创芯片乐。每拍分为四步，16 小节一循环。 */
import type { Bus, Tone } from './synth.ts'
import { composeLoop, playLoop, type WriteTone, type SynthScore } from './program.ts'
import { fair } from './fair.ts'
import { clatter } from './clatter.ts'
import { ascent } from './ascent.ts'
import { duskwing } from './duskwing.ts'
import { punchcard } from './punchcard.ts'
import { homebound } from './homebound.ts'
import { buttonhole } from './buttonhole.ts'
import { selvage } from './selvage.ts'
import { firstlight } from './firstlight.ts'
const band = { buttonhole, selvage, firstlight, fair, clatter, ascent, duskwing, punchcard, homebound }

/** @brief 场景名和每分钟四分音符数。 */
export const tempo = Object.freeze({
  world: 99,
  battle: 146,
  boss: 168,
  quiet: 76,
  fair: 108,
  clatter: 174,
  ascent: 138,
  duskwing: 116,
  punchcard: 162,
  homebound: 82,
  buttonhole: 106,
  selvage: 156,
  firstlight: 84,
})

/** @brief off 停止配乐，保留界面与战斗音效。 */
export type MusicScene = keyof typeof tempo | 'off'

type Track = keyof typeof tempo
type Group = keyof typeof band
type Classic = Exclude<Track, Group>
type Chord = readonly [number, number, number, number]
const minor = (n: number): Chord => [n, n + 3, n + 7, n + 10]
const major = (n: number): Chord => [n, n + 4, n + 7, n + 11]
const suspended = (n: number): Chord => [n, n + 5, n + 7, n + 10]
const sharp = (n: number): Chord => [n, n + 3, n + 6, n + 10]

// 两段乐句交接处改变和声，结尾留下衔接下一循环的弱起。
const harmony: Record<Classic, Chord[]> = {
  world: [
    major(41),
    minor(45),
    suspended(43),
    major(36),
    minor(38),
    minor(40),
    major(41),
    suspended(43),
    major(41),
    minor(45),
    major(48),
    minor(40),
    minor(38),
    major(46),
    minor(45),
    suspended(43),
  ],
  battle: [
    minor(40),
    suspended(45),
    major(43),
    major(38),
    minor(40),
    major(48),
    minor(47),
    suspended(42),
    major(36),
    minor(40),
    minor(45),
    major(43),
    minor(40),
    major(41),
    sharp(42),
    suspended(47),
  ],
  boss: [
    minor(37),
    sharp(43),
    major(38),
    minor(37),
    minor(40),
    suspended(42),
    sharp(43),
    minor(44),
    major(33),
    minor(37),
    suspended(47),
    sharp(43),
    minor(37),
    major(38),
    minor(45),
    sharp(44),
  ],
  quiet: [
    major(46),
    minor(41),
    minor(43),
    suspended(48),
    major(39),
    minor(38),
    major(46),
    suspended(41),
    major(39),
    minor(41),
    suspended(43),
    minor(38),
    major(46),
    major(44),
    minor(43),
    suspended(41),
  ],
}

// 每个数字选择当前和弦中的级数，4 至 7 为高八度。留白让战斗提示保持清晰。
type Motif = readonly [offset: number, degree: number, gate: number][]
const lead: Record<Classic, Motif[]> = {
  world: [
    [
      [2, 1, 3],
      [5, 3, 5],
      [12, 2, 3],
    ],
    [
      [0, 4, 5],
      [7, 1, 2],
      [10, 3, 4],
    ],
    [
      [3, 2, 3],
      [8, 1, 2],
      [11, 0, 3],
      [14, 3, 2],
    ],
    [
      [0, 2, 8],
      [10, 1, 3],
    ],
    [
      [0, 3, 4],
      [6, 4, 2],
      [9, 5, 5],
    ],
    [
      [2, 4, 2],
      [5, 2, 3],
      [8, 3, 6],
    ],
    [
      [1, 1, 2],
      [4, 3, 4],
      [10, 4, 4],
    ],
    [
      [0, 2, 6],
      [8, 0, 4],
      [14, 1, 2],
    ],
  ],
  battle: [
    [
      [0, 4, 2],
      [3, 2, 2],
      [6, 1, 3],
      [10, 3, 2],
      [12, 4, 3],
    ],
    [
      [2, 3, 2],
      [5, 2, 4],
      [10, 1, 1],
      [12, 0, 2],
      [15, 1, 1],
    ],
    [
      [0, 2, 3],
      [4, 4, 3],
      [7, 5, 2],
      [10, 4, 2],
      [13, 3, 2],
    ],
    [
      [0, 1, 6],
      [7, 3, 2],
      [11, 2, 4],
    ],
    [
      [1, 4, 2],
      [4, 3, 2],
      [7, 4, 2],
      [10, 5, 4],
      [15, 4, 1],
    ],
    [
      [0, 2, 4],
      [6, 1, 1],
      [8, 3, 2],
      [11, 0, 4],
    ],
    [
      [2, 2, 2],
      [5, 3, 2],
      [8, 4, 4],
      [14, 5, 2],
    ],
    [
      [0, 4, 3],
      [5, 2, 2],
      [8, 1, 5],
      [14, 3, 2],
    ],
  ],
  boss: [
    [
      [0, 4, 2],
      [2, 3, 2],
      [5, 1, 2],
      [8, 0, 3],
      [11, 2, 2],
      [14, 1, 2],
    ],
    [
      [0, 2, 6],
      [7, 4, 2],
      [10, 3, 2],
      [12, 2, 2],
      [14, 3, 2],
    ],
    [
      [1, 1, 3],
      [4, 0, 2],
      [6, 2, 3],
      [10, 3, 3],
      [13, 5, 2],
    ],
    [
      [0, 4, 6],
      [8, 2, 2],
      [11, 3, 2],
      [14, 4, 1],
    ],
    [
      [0, 1, 3],
      [3, 2, 2],
      [6, 4, 3],
      [9, 2, 2],
      [12, 5, 4],
    ],
    [
      [0, 4, 2],
      [4, 1, 3],
      [7, 3, 3],
      [11, 2, 2],
      [14, 0, 2],
    ],
    [
      [0, 4, 3],
      [3, 5, 3],
      [6, 4, 3],
      [9, 3, 2],
      [11, 2, 2],
      [14, 1, 2],
    ],
    [
      [0, 0, 5],
      [6, 2, 2],
      [10, 4, 2],
      [13, 3, 3],
    ],
  ],
  quiet: [
    [
      [4, 2, 8],
      [13, 3, 3],
    ],
    [[1, 1, 7]],
    [
      [2, 3, 4],
      [8, 4, 6],
    ],
    [
      [0, 1, 8],
      [10, 0, 4],
    ],
    [
      [3, 4, 6],
      [11, 2, 4],
    ],
    [
      [0, 3, 5],
      [8, 1, 7],
    ],
    [
      [3, 2, 5],
      [10, 0, 5],
    ],
    [[4, 1, 9]],
  ],
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** @brief 根据强拍和小节位置切换底鼓、军鼓、踩镲与过门。 */
function drums(bus: Pick<Bus, 'play'>, t: number, beat: number, bar: number, track: Classic) {
  const boss = track === 'boss'
  const world = track === 'world'
  if (beat === 0 || beat === 8 || (boss && [3, 6, 10, 14].includes(beat)) || (!world && beat === 11)) {
    bus.play(t, ['sine', world ? 120 : 171, 40, 0.26, world ? 0.115 : 0.245])
    bus.play(t, ['noise', 3500, 1100, 0.032, world ? 0.05 : 0.14])
  }
  if (beat === 4 || beat === 12 || (bar % 4 === 3 && beat === 15)) {
    bus.play(t, ['noise', world ? 2800 : 4900, 1350, world ? 0.092 : 0.193, world ? 0.092 : 0.217])
    bus.play(t, ['triangle', world ? 390 : 193, 104, 0.124, world ? 0.06 : 0.15])
  }
  if (beat % 2 === 0 || (boss && beat % 8 === 7)) {
    bus.play(t, [
      'noise',
      8500,
      world ? 4100 : 5800,
      beat === 14 ? 0.165 : 0.062,
      beat % 4 ? 0.072 : 0.036,
      0,
      beat % 4 ? -0.29 : 0.31,
    ])
  }
}

/**
 * @brief 按乐曲步号在音频时间轴上预约音符，独立于显示帧率。
 * @param bus 配乐总线。
 * @param track 场景曲目。
 * @param step 从 0 开始的十六分音符步号。
 * @param time Web Audio 上下文的绝对起音时刻。
 */
export function playStep(bus: Pick<Bus, 'play'>, track: Track, step: number, time: number) {
  playLoop(bus, sceneLoop(track), step % 256, time)
}
type Part = 'bass' | 'pulse' | 'air' | 'lead' | 'answer'
function classic(at: WriteTone, track: Classic, step: number) {
  const beat = step % 16,
    bar = Math.floor(step / 16) % 16
  const chord = harmony[track][bar]
  const unit = 15 / tempo[track]
  const world = track === 'world',
    quiet = track === 'quiet',
    boss = track === 'boss'
  const pitch = (degree: number) => chord[degree % 4] + Math.floor(degree / 4) * 12
  function note(
    part: Part,
    wave: Tone[0],
    midi: number,
    gate: number,
    peak: number,
    pan = 0,
    delay = 0,
    attack = 0.005,
  ) {
    const f = hz(midi)
    at(step, part, [wave, f, f, gate * unit, peak, delay * unit, pan, attack])
  }
  if (!quiet) drums({ play: (_, tone) => at(step, 'pulse', tone) }, 0, beat, bar, track)
  if (world || quiet) {
    if (beat === 0) {
      note('bass', 'triangle', chord[0], quiet ? 18 : 9, 0.17)
      for (let j = 1; j < 4; j++)
        note('air', 'sine', chord[j] + 12, quiet ? 24 : 16, 0.065, (j - 2) * 0.61, j * 0.11, 0.24)
    }
    if (world && beat === 9) note('bass', 'triangle', chord[2], 6, 0.104)
    if ([1, 6, 10, 14].includes(beat) && (!quiet || beat === 6 || beat === 14)) {
      const n = pitch([2, 0, 3, 1][Math.floor(beat / 4)]) + 12
      note('air', 'triangle', n, quiet ? 8 : 4, quiet ? 0.048 : 0.067, beat % 3 === 0 ? -0.46 : 0.46)
    }
  } else {
    const accents = boss ? [0, 2, 3, 6, 8, 10, 11, 14] : [0, 3, 6, 8, 11, 14]
    if (accents.includes(beat)) {
      const n = beat === 6 || beat === 14 ? chord[2] : chord[0] + (beat === 3 || beat === 11 ? 12 : 0)
      note('bass', 'triangle', n, 3.6, 0.191)
      note('bass', 'chip', n, 2.6, 0.061)
    }
    if (beat % 2 === 1 || (bar % 4 === 3 && beat >= 12)) {
      const n = pitch([0, 2, 1, 3, 4, 3, 1, 2][Math.floor(beat / 2)]) + 12
      note('air', 'chip', n, 1.8, 0.048, beat % 4 === 1 ? -0.38 : 0.38)
    }
    if (boss && beat % 4 === 0) note('air', 'sawtooth', chord[2] + 12, 2, 0.032, 0.2)
  }
  const phrase = lead[track][(bar + (bar >= 8 ? 3 : 0)) % 8]
  for (const [offset, degree, gate] of phrase) {
    if (beat !== offset) continue
    const n = pitch(degree) + 24
    const attack = quiet ? 0.039 : 0.007
    const wave = quiet ? 'sine' : world ? 'triangle' : boss ? 'square' : 'chip'
    note('lead', wave, n, gate * 1.6, boss ? 0.063 : 0.118, -0.09, 0, attack)
    if (!quiet) note('lead', 'triangle', n - 12, gate * 1.35, 0.069, 0.14)
    note('answer', 'sine', n, gate * 1.36, 0.039, 0.42, world || quiet ? 3 : 2)
    if (bar >= 8 && offset === phrase[0][0])
      note('answer', 'triangle', pitch((degree + 2) % 4) + 24, gate * 2, 0.045, -0.47, 1)
  }
}

function isBand(track: Track): track is Group {
  return Object.hasOwn(band, track)
}
const compiled = new Map<Track, SynthScore>()

/** @brief 按需取得一份内置乐谱，供 arrangeLoop 按乐器编配。同曲复用同一份只读时间轴。 */
export function sceneLoop(track: Track): SynthScore {
  if (!Object.hasOwn(tempo, track)) throw RangeError('无效的场景音轨')
  const old = compiled.get(track)
  if (old) return old
  const bpm = tempo[track]
  const song = isBand(track)
    ? band[track](bpm)
    : composeLoop({ bpm, steps: 256 }, (at) => {
        for (let i = 0; i < 256; i++) {
          classic(at, track, i)
        }
      })
  compiled.set(track, song)
  return song
}
