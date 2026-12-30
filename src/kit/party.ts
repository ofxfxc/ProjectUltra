/** @file 队员与临时访客的分层像素图。画布只用于绘制，不参与动作状态判断。 */
import type { ActionPose, PartyPose as Pose } from '../player/index.ts'
import { SpriteCache } from '../player/cache.ts'

const poses = new SpriteCache(128, 104, 96)
type Bitmap = readonly string[]
type Stamp = (x: number, y: number, rows: Bitmap) => void
type Palette = Readonly<Record<string, string>>

const steel = {
  '#': '#100e26',
  D: '#212045',
  B: '#37316a',
  S: '#706aaa',
  P: '#adbdf0',
  W: '#f6feff',
  H: '#d16736',
  G: '#ffb438',
  Y: '#fff595',
  n: '#b8595c',
  p: '#f39771',
  f: '#ffe0a7',
  c: '#fd7f72',
}

export const colors: Palette[] = [
  { ...steel, a: '#233b8c', b: '#1765d3', m: '#21b9ff', w: '#82fbff', z: '#12526f' },
  {
    ...steel,
    a: '#762269',
    b: '#c32d76',
    m: '#ff528b',
    w: '#ffacbc',
    z: '#afff77',
    n: '#8e404e',
    p: '#cb6051',
    f: '#fa9965',
    c: '#ef6648',
  },
  { ...steel, a: '#14636c', b: '#119e83', m: '#5df5b5', w: '#ccffcf', z: '#fe833b' },
]

/** @brief 对应三套风帽的状态栏、战斗与换装界面主色。 */
export const envoyInks = ['#ffab79', '#beadff', '#67e4ef'] as const

const guestColors: Palette[] = [
  { ...steel, a: '#6e337c', b: '#95488e', m: '#ef9269', w: '#ffe3a5', z: '#ffeb9e' },
  { ...steel, a: '#252b67', b: '#5a5fc0', m: '#a796f4', w: '#ffcfff', z: '#68f1ff' },
  { ...steel, a: '#0f3b57', b: '#157597', m: '#3dc9ca', w: '#adfcdb', z: '#fa8e98' },
]

/** @brief 大队伍的默认画笔共享前三名的专属配色与循环的访客配色。 */
export function costume(index: number) {
  return !Number.isSafeInteger(index) || index < 0
    ? 0
    : index < 3
      ? index
      : 3 + ((index - 3) % guestColors.length)
}
export function partyPalette(index: number) {
  const i = costume(index)
  return colors[i] ?? guestColors[i - 3]
}

const visor = [
  '........##........',
  '.......#YW#.......',
  '.....###GG####....',
  '...##wwwwwmmmm##..',
  '..#wwmbbbbaaaamm#.',
  '.#wmbbbbmmmmmmmm#.',
  '.#wmbmmwwwwwwwww#.',
  '#mbam###########..',
  '#mbb#DDDDDDDDDD#..',
  '#mbb#DDDwDDDDwD#..',
  '.#baBDDDWDDDDWD#..',
  '.#baaDDDwDDDDwD#..',
  '..#a#DDDDDDDDDD#..',
  '...##baaaabbbb#...',
  '...#mmwwwwwmmm#...',
  '..#bbmmYYGmbbba#..',
  '..#aaabGGHabbb#...',
  '...#bbaaaabb##....',
]

// 发梢、眼睛和金属发饰位于不同色阶，缩小后仍可辨认。
const knight = [
  '........##...........',
  '....##.#WP##..##.....',
  '....#P#PWWWP##WP#....',
  '..##PWWWWWWWWWWP#....',
  '...#PWWPPPPWWWWP##...',
  '.##PWWPPWWWPPWWWWP#..',
  '..#PWPPSPWWWPWPWWP#..',
  '#WWPPPSaSPWPPSWPWPP#.',
  '.#wWPmbbaSPPSppSpp#..',
  '..#mmwmbGaSSf#ppf##..',
  '.#babbGYGHSpfm#ffm#..',
  '..#aaSbHGpnfffzffz#..',
  '.#SaPSanppfccfffff#..',
  '..#aSaS#npffffffp#...',
  '...#S##.##nppppp#....',
  '....#....#######.....',
]

const armor = [
  '....##mmmbbmmw#..',
  '...#bmwmmmbbmb#..',
  '..#Ww#bbbbbaa#...',
  '.#Wmbb#aaammPP#..',
  '.#mbba#bPPWWYG#..',
  '#bbaa#DaSPPwGH#..',
  '.#aa#DabbSPPS#...',
  '.#PD#baabbSSa#...',
  '.#BB#DDDGGDDD#...',
  '.####bbaHHaba#...',
  '...#bmbaaDbbba#..',
  '..#mbaD###Daab#..',
  '..####....#####..',
]

const fighter = [
  '......##.....##...........',
  '...##.#m#..##wm#...##.....',
  '...#m##wm##wwmm#.##mb#....',
  '...#mwwmwmwmwmm##wmm#.....',
  '.###bmmmwmmwmmwwwmmm###...',
  '..#bmmmmmmmwmmmmmmmmmw#...',
  '##bmmwmmmwmmbmmmmmmmb#....',
  '.#mmmbmmmbmmmbbmmmmbbm#...',
  '.#mbbmmmbbmmmbbbmmbppb#...',
  '#mbbbmmbbammbpppbpfppf#...',
  '##babbbaGabbpff##pff##....',
  '.#bbabaGYGnppffWz#ffz#....',
  '#babbaa#GnnpffcfDfffD#....',
  '.#abbaa#Y#nppffffffpf#....',
  '..#aa##.#.#nppfffWWf#.....',
  '.#aa#.....##nnppfff#......',
  '..##........#######.......',
]

const jacket = [
  '...#PP##nnn##PW#..',
  '..#PSaW#ppp#WSP#..',
  '.#mmbbSP#p#PSam#..',
  '.#bbaaDSPYGSDbb#..',
  '.#nabbbDBGBDDa#...',
  '.#p#abbDDBBDBa#...',
  '.#p#abDnnnnn#a#...',
  '.###a#ppfffp#b#...',
  '...#b#DDGGDD#b#...',
  '...#mbbbHHbbbba#..',
  '..#bbaaa##abaa#...',
  '..#aDD##..##DD#...',
  '...###......##....',
]

const fist = [
  '...#..#...',
  '..#W##W##.',
  '.#PSPSSPP#',
  '#PSSBBBBP#',
  '#SBb#YDSS#',
  '#bmm#GDBP#',
  '.#bbDDDSS#',
  '..#aBBSB#.',
  '...#####..',
]

const witch = [
  '......#bbbbbbmmmb#....',
  '.....#bmwwmmmwwmmb#...',
  '.....#mmwmwwmmwmmm#...',
  '....#bmmmbmmbppbpb#...',
  '....#bmbabmbf##ff##...',
  '....#bmbpabbfGzffz#...',
  '...#bmmGnnpfffDffD#...',
  '...#bmbYGnffccffcf#...',
  '..#bmmbG#npffpppf#....',
  '..#bmbba##nnpppp#.....',
  '.#bmba##.#######......',
  '.#ba##................',
]

const hat = [
  '.......######..............',
  '......#bmmmww###...........',
  '.....#abaabbmmwm#..........',
  '....#aa##DBBbbmmm#.........',
  '....#Y#DBBBBSSbbmm#........',
  '....#bbbaBBBBBBHGYY#.......',
  '...#baaabbbbbbbGY#G#..####.',
  '..#bmmbaaaaabba#GYG###bmm#.',
  '.#mwwwmmmmmmmmmm###bmmwb#..',
  '#mbbaaabbbmmmwwwwwwmbba#...',
  '.#aDDDDDDaaaabbbbbbaa##....',
  '..#####........######......',
]

const cloak = [
  '.....#mwwmmmm#...',
  '....#bmmbbwwmb#..',
  '...#abbaaGYGab#..',
  '...#mmbba#G#Db#..',
  '..#wmbbaBBGBDB#..',
  '.#mbbaBBBSGBDB#..',
  '.#baaBBBBSGBDb#..',
  '#baDBBBBPSYPSDb#.',
  '#aDGBBSSSSSSSBG#.',
  '.#bmYGaaaabbGYm#.',
  '#mmmbbGYYYGbbbm#.',
  '.##abmmmmmmmba#..',
  '...####..#####...',
]

const boots = ['..####..', '..#DB#..', '.#bma#..', '.#baD#..', '.#BDDP#.', '.#DDDBS#', '.######.']

function folds(wave: number) {
  return Array.from({ length: 15 }, (_, i) =>
    Math.round(Math.sin(wave + i * 0.34) * (i * 0.12) - i * 0.16),
  )
}
function scarf(draw: Stamp, offsets: number[]) {
  for (const [i, offset] of offsets.entries()) {
    draw(-3 - i, -17 + offset, i < 12 ? ['#', 'm', 'b', 'a', '#'] : ['#', 'w', '#', '.', 'b', '#'])
  }
}

function sword(draw: Stamp, pose: Pose, action?: ActionPose) {
  if (pose === 'attack' && action) {
    // 沿剑刃逐列落像素。腕部、剑尖和护手共用同一转轴，挥剑期间保持剑长。
    const [x, y, angle] = [
      [6, -13, -1.0],
      [5, -16, -1.55],
      [8, -15, -0.66],
      [11, -12, 0.18],
      [9, -9, 0.54],
      [7, -10, -0.12],
    ][action.frame]
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    const dot = (d: number, w: number, color: string) => {
      draw(Math.round(x + d * cos - w * sin), Math.round(y + d * sin + w * cos), [color])
    }
    for (let j = -3; j <= 15; j += 0.5) {
      const strip =
        j < 2
          ? '#H#'
          : j < 3
            ? '#YGYYGY#'
            : j < 4
              ? '#GmG#'
              : j < 12
                ? '#Wwmba#'
                : j < 14
                  ? '#Wwm#'
                  : '#W#'
      for (let k = 0; k < strip.length; k++) dot(j, k - Math.floor(strip.length / 2), strip[k])
    }
    for (let j = 0; j < 6; j++)
      draw(3 + Math.round(((x - 4) * j) / 6), -14 + Math.round(((y + 12) * j) / 6), [
        '###',
        '#mb',
        'Pab',
        '###',
      ])
    draw(x - 2, y - 2, ['.###.', '#bwm#', '#abm#', '.###.'])
    return
  }
  const x = pose === 'attack' ? 8 : 6
  const y = pose === 'guard' ? -14 : -10
  const dx = pose === 'attack' ? 1 : pose === 'guard' ? 0.09 : 0.53
  const dy = pose === 'attack' ? -0.08 : pose === 'guard' ? -1 : -0.8
  if (pose === 'attack') draw(3, -13, ['.#####', '#wmWPB#', '#mbbPB#', '#abbBB#', '.#####'])
  for (let i = 14; i >= -3; i--) {
    const px = Math.round(x + i * dx),
      py = Math.round(y + i * dy)
    const strip =
      i < 2
        ? '#H#'
        : i === 2
          ? '#YGYYGY#'
          : i === 3
            ? '#GmG#'
            : i < 12
              ? '#Wwmba#'
              : i < 14
                ? '#Wwm#'
                : '#W#'
    if (pose === 'attack') draw(px, py - Math.floor(strip.length / 2), [...strip])
    else draw(px - Math.floor(strip.length / 2), py, [strip])
  }
  draw(x - 2, y - 1, ['.###.', '#bwm#', '#abm#', '.###.'])
}

function staff(draw: Stamp, pose: Pose, bob: number, action?: ActionPose) {
  const dx =
    pose === 'attack' ? (action ? [1, -3, 3, 8, 6, 2][action.frame] : 5) : pose === 'guard' ? 0 : 1
  for (let i = 0; i < 17; i++) {
    draw(9 + Math.round((dx * (i - 7)) / 10), -5 - i, ['#YH#'])
  }
  draw(6 + dx, -27, [
    '...#..#....',
    '..#Y##G#...',
    '.#Y#..#G#..',
    '.#G#..#H#..',
    '.#HG##GH#..',
    '..#HGGH#...',
    '...#YG#....',
    '....##.....',
  ])
  draw(8 + dx, -26 - bob, ['..m..', '.mwm.', 'mwWwm', '.mwm.', '..m..'])
  draw(5, -14, ['.######', '#Wmbpff#', '#babbpp#', '.######'])
}

/**
 * @brief 绘制一名朝右的队员。造型、武器和动作由独立像素图层组成。
 * @param c 游戏画布上下文，可先缩放和镜像以适应地图与头像框。
 * @param i 队员序号，0 为骑士，1 为拳手，2 为魔女。
 * @param x 脚底中心横坐标。
 * @param y 脚底中心纵坐标。
 * @param time 动画时钟，单位为秒。
 * @param pose 待机、防御、受击、进攻、倒下或行走。
 * @param action 当前行动的离散武器帧。缺省值用于静态预览。
 */
export function drawParty(
  c: CanvasRenderingContext2D,
  i: number,
  x: number,
  y: number,
  time: number,
  pose: Pose,
  action?: ActionPose,
): void {
  if (!Number.isSafeInteger(i) || i < 0) return
  const palette = partyPalette(i)
  const walk = pose === 'walk'
  const step = walk ? Math.round(Math.sin(time * 12) * 3) : 0
  const bob = pose !== 'ko' && Math.sin(time * 4 + i * 1.8) > 0 ? 1 : 0
  const offsets = i === 0 ? folds(time * 6) : []
  const frame =
    pose === 'cast' ? Math.floor(time * 10) % 3 : pose === 'act' ? Math.floor(Math.sin(time * 14)) : 0
  const swing = action?.frame ?? -1
  const shift = swing < 0 ? 0 : [0, -2, 0, 3, 2, 0][swing]
  const key = [i, pose, step, bob, frame, swing, ...offsets].join(',')
  poses.draw(c, key, Math.round(x) - 64, Math.round(y) - 84, (c) => {
    const draw: Stamp = (x, y, rows) => {
      rows.forEach((row, j) => {
        for (let k = 0; k < row.length; k++) {
          const color = palette[row[k]]
          if (!color) continue
          const start = k
          while (row[k + 1] === row[start]) k++
          c.fillStyle = color
          c.fillRect(x + start, y + j, k - start + 1, 1)
        }
      })
    }
    c.save()
    c.translate(64, 84)
    c.scale(2, 2)
    const guard = pose === 'guard'
    const attack = pose === 'attack'
    const gesture = pose === 'cast' || pose === 'act' || pose === 'item' || pose === 'victory'
    const lift = gesture
      ? (pose === 'victory' ? 7 : pose === 'cast' ? 5 : 2) +
        (swing < 0 ? 0 : [0, 1, 2, 0, -1, -2][swing])
      : 0
    if (pose === 'ko') {
      c.translate(-16, i === 2 ? -13 : -10)
      c.rotate(Math.PI / 2)
      c.globalAlpha *= 0.7
    }
    draw(-8 - step - Math.max(0, shift), -7 - (step < 0 ? 2 : 0), boots)
    draw(1 + step + Math.max(0, shift), -7 - (step > 0 ? 2 : 0), boots)
    c.translate(
      attack ? (action ? shift : 2) : pose === 'hit' ? -2 : 0,
      guard ? 3 : walk ? -Math.abs(step % 2) : -bob,
    )
    if (i === 0) {
      scarf(draw, offsets)
      draw(-8, -17, armor)
      draw(-10, -31, knight)
      draw(-5, -17, ['.##mmmbbbbbb#', '#bwmmmmmbba#', '.##bbbbba#'])
      if (pose !== 'ko' && !gesture) sword(draw, pose, action)
    } else if (i === 1) {
      draw(-9, -17, jacket)
      draw(-14, -32, fighter)
      if (attack) {
        const reach = swing < 0 ? 10 : [5, 2, 7, 15, 12, 6][swing]
        const lift = swing < 0 ? 0 : [2, -2, -2, -1, 1, 2][swing]
        for (let j = 4; j < reach + 3; j++) draw(j, -14 + lift, ['##', 'pp', 'ff', 'nn', '##'])
        draw(reach, -16 + lift, fist)
      } else if (!gesture) draw(guard ? 4 : pose === 'ko' ? 0 : 4, guard ? -21 : -15, fist)
      draw(guard ? -5 : -11, guard ? -19 : -12, fist)
    } else {
      draw(-8, -16, cloak)
      if (i === 2) {
        draw(-10, -24, witch)
        draw(-14, -32, hat)
      } else draw(-9, -31, visor)
      if (pose !== 'ko' && !gesture) staff(draw, pose, bob, action)
    }
    if (gesture) {
      for (let j = 0; j < 7; j++)
        draw(5 + j, -14 - Math.floor((j * lift) / 6), ['###', '#m#', '#b#', '###'])
      draw(10, -16 - lift, ['.####.', '#Wffp#', '#wmpn#', '.####.'])
      if (pose === 'cast') {
        draw(9, -25 - lift, [
          '...W...',
          '..mwm..',
          '.mwWwm.',
          'wwWWWww',
          '.mwWwm.',
          '..mwm..',
          '...W...',
        ])
        for (let a = 0; a < 6; a++) {
          const theta = (a * Math.PI) / 3 + frame * 0.25
          draw(12 + Math.round(6 * Math.cos(theta)), -22 - lift + Math.round(6 * Math.sin(theta)), ['Y'])
        }
      } else if (pose === 'item') {
        draw(9, -24 - lift, [
          '..###..',
          '..#G#..',
          '..#W#..',
          '.##W##.',
          '#Wwwmw#',
          '#Wmmmb#',
          '#wbbba#',
          '.#####.',
        ])
      } else if (pose === 'act') {
        draw(12, -23 - lift + frame, ['.####.', '.GYYG.', '.G..G.', '.G....', 'GG....', 'YY....'])
      } else {
        draw(9, -23 - lift, ['.#..#.', '#f##f#', '#p##p#', '.p##p.', '.ffff.', '.nnnn.'])
      }
    }
    if (i < 3 && (pose === 'hit' || pose === 'ko')) {
      draw(i === 0 ? 2 : 1, -21, ['fffffff', 'f##ff##', 'fffffff'])
    }
    c.restore()
  })
}
