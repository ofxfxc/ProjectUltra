import { Animator, type Actor } from '../engine/index.ts'
import { costume, partyPalette } from './party.ts'
import { lantern } from './art/envoy.ts'
import { head, type Stamp } from './art/heads.ts'

type Canvas = CanvasRenderingContext2D
const poses = new WeakMap<Readonly<Actor>, { last: number; player: Animator<number> }>()
const cache = new Map<string, HTMLCanvasElement>()
const steps = (duration: number) => [1, 0, -1, 0].map((value) => ({ value, duration }))

/** @brief 停步时合脚，奔跑时更快换脚。逐个角色保存相位，不能因同屏而同步踏步。 */
function gait(actor: Readonly<Actor>) {
  if (actor.walk < 0) {
    poses.delete(actor)
    return 0
  }
  let track = poses.get(actor)
  const id = actor.running ? 'run' : 'walk'
  if (!track || actor.walk < track.last) {
    track = {
      last: 0,
      player: new Animator(
        {
          walk: { frames: steps(0.13), repeat: 'loop' },
          run: { frames: steps(0.082), repeat: 'loop' },
        },
        id,
      ),
    }
    poses.set(actor, track)
  }
  track.player.play(id)
  track.player.update(actor.walk - track.last)
  track.last = actor.walk
  return track.player.value
}

const coats = [
  [
    '.#wmmmmmmw#.',
    '#mbbbGGbbbm#',
    '#babPGGPbab#',
    '#baaPWWPaab#',
    '#b#aSPPSa#b#',
    '#b#aaDDaa#b#',
    '.##GGHHGG##.',
    '..#bb##bb#..',
  ],
  [
    '.#mwwmmwwm#.',
    '#bmmYmmYmmB#',
    '#baaGbbGaab#',
    '#baPaaaaPab#',
    '#b#PBBBBP#b#',
    '#b#GPPPPG#b#',
    '.##aHHHHa##.',
    '..#aa##aa#..',
  ],
  [
    '...#mwwm#...',
    '..#mmGGmm#..',
    '.#wbGYYGbm#.',
    '.#bbmGGmbb#.',
    '.#bbmmmmba#.',
    '#mbbabbabbm#',
    '#mmmbbbbmwm#',
    '.##########.',
  ],
]
const backs = [
  [
    '.#wwmwwmmb#.',
    '#bbbmmmmmbb#',
    '#babbaaaabb#',
    '#babbmmmabb#',
    '#b#abbbaab##',
    '#b#aaDaaa#b#',
    '.##aabbaaa#.',
    '..#ba##ab#..',
  ],
  [
    '.#mwwmmmmw#.',
    '#bbmmmmmmmb#',
    '#babYYYYbab#',
    '#baabYYbaab#',
    '#b#aYbaYa#b#',
    '#b#bbbbbb#b#',
    '.##aHHHHa##.',
    '..#aa##aa#..',
  ],
  [
    '...#mmmm#...',
    '..#mwwwwm#..',
    '.#bbmmmmmb#.',
    '.#bbbbbbbb#.',
    '.#babbbbba#.',
    '#bbbaaaabbb#',
    '#mmmbbbbmwm#',
    '.##########.',
  ],
]

function walker(
  i: number,
  side: boolean,
  back: boolean,
  step: number,
  blink: boolean,
  running: boolean,
  down: boolean,
) {
  const key = [i, side, back, step, blink, running, down].join(':')
  const existing = cache.get(key)
  if (existing) return existing
  const tile = document.createElement('canvas')
  tile.width = 40
  tile.height = 40
  const c = tile.getContext('2d', { willReadFrequently: true })!
  const palette = partyPalette(i)
  const draw: Stamp = (x, y, rows) => {
    rows.forEach((row, j) => {
      for (let k = 0; k < row.length; k++) {
        const color = palette[row[k]]
        if (!color) continue
        c.fillStyle = color
        c.fillRect(x + k, y + j, 1, 1)
      }
    })
  }
  c.translate(20, 37)
  const swing = running ? 3 : 2
  const lift = running ? 3 : 1
  for (const dir of [-1, 1]) {
    const offset = dir * step
    const fx = side ? dir + offset * swing : dir * 3
    draw(fx - 2, -6 - (offset > 0 ? lift : 0), ['.###.', '#BSB#', '#BDa#', '#DaD#', '#bmb#', '#####'])
  }
  c.translate(side && running ? 1 : 0, (step ? (running ? -2 : -1) : 0) + (down ? 3 : 0))
  draw(-3, -16, ['#aaaD#', '#abba#', '#bnnm#', '#mwwm#', '#mbbm#'])
  draw(-6, -12, (back ? backs : coats)[Math.min(i, 2)])
  for (const dir of [-1, 1]) {
    if (side && dir === 1) continue
    const off = dir * step
    if (side && off !== 0) {
      if (off < 0) draw(-6, -11, ['...###.', '..#mbb#', '.#bba#.', '#ppb#..', '#ff#...', '.##....'])
      else draw(-3, -11, ['.###...', '#mmb#..', '#bbba##', '.#bppf#', '..#fff#', '...###.'])
    } else {
      const x = side ? -3 : dir * 6 - 1
      draw(x - 1, -11 - (off > 0 ? lift : 0), ['.##.', '#mb#', '#bb#', '#ba#', '#pp#', '#ff#', '.##.'])
    }
  }
  if (i === 0) {
    const flutter = step === 1 ? 1 : 0
    if (side)
      draw(
        -14,
        -14 + flutter,
        running
          ? ['mmwwmmmmmmb', '.#bbmbbmmba', '...###aabb#', '......####.']
          : ['...###.....', '..#wmm#####', '.#mbbmmmbba', '#mba##abba#', '###...####.'],
      )
    if (back) draw(-3, -11, ['bmmb', 'bwmmb', 'bbmmmb', '.#bbbm', '#mmmb#', 'bmb##', '##'])
    draw(-5, -13, ['.mmmmmmmm.', 'bmwwmmmmbb', '.bbbbbbba.'])
  }
  if (i === 2 && !back) draw(-5, -12, ['.mmmGGmmm.', 'bwwGYYGwwb'])
  c.translate(0, -17)
  if (i >= 3) lantern(draw, side, back, blink || down)
  else head(draw, i, side, back, blink || down, false)
  if (down) {
    c.fillStyle = '#160e3159'
    c.globalCompositeOperation = 'source-atop'
    c.fillRect(-20, -20, 40, 40)
  }
  cache.set(key, tile)
  return tile
}

/** @brief 当前行走图的未翻转帧。相同造型复用同一画布，便于作为纹理缓存的键。 */
export function walkerFrame(i: number, actor: Readonly<Actor>, time: number, down = false) {
  const side = actor.dir === 'left' || actor.dir === 'right'
  return walker(
    costume(i),
    side,
    actor.dir === 'up',
    gait(actor),
    (time + i * 0.9) % 3.3 < 0.12,
    !!actor.running,
    down,
  )
}

/** @brief 以脚底为锚点的四向行走图。左右共用镜像，正背面分别绘制。 */
export function drawWalker(
  c: Canvas,
  i: number,
  actor: Readonly<Actor>,
  time: number,
  down = false,
  lift = 0,
) {
  const frame = walkerFrame(i, actor, time, down)
  c.save()
  c.translate(Math.round(actor.x), Math.round(actor.y))
  c.fillStyle = '#0a102b80'
  c.fillRect(-15, -3, 30, 6)
  c.fillRect(-10, -5, 20, 10)
  c.imageSmoothingEnabled = false
  if (actor.dir === 'left') c.scale(-1, 1)
  c.drawImage(frame, -40, -74 - Math.round(lift), 80, 80)
  c.restore()
}
/** @brief 供对白使用的半身像。与地图角色共享发型和衣装，表情可独立于走路动作。 */
export function drawPortrait(c: Canvas, index: number, t: number, talking: boolean, mood?: string) {
  const i = costume(index)
  const size = i === 2 ? 4 : 5
  const palette = partyPalette(i)
  const draw: Stamp = (x, y, rows) => {
    for (let j = 0; j < rows.length; j++)
      for (let k = 0; k < rows[j].length; k++) {
        const color = palette[rows[j][k]]
        if (color) {
          c.fillStyle = color
          c.fillRect(x + k, y + j, 1, 1)
        }
      }
  }
  c.save()
  c.translate(0, i === 2 ? 8 : -2)
  c.scale(size, size)
  draw(-6, 5, coats[Math.min(i, 2)])
  if (i === 0) draw(-7, 4, ['mmmwwmmmmmmmb', 'bbmmmmwwmmbbb', '..bbmmmmbbb..'])
  else if (i === 1) draw(-6, 4, ['.mmwGbbGwmm.', '..mmYmmYmm..'])
  else draw(-6, 4, ['.wmmYGGYmmw.', 'mbbbmYYmbbbm'])
  const blink = t % 3.37 < 0.1,
    speak = talking && Math.sin(37 * t) > -0.35
  if (i >= 3) lantern(draw, false, false, blink, speak, mood)
  else head(draw, i, false, false, blink, speak, mood)
  c.restore()
}
