/** @file 角色、台词和谱面编辑共用的输入边界。 */
import { voices } from '../../player/index.ts'

/** @brief 这里的上限按浏览器输入框的 UTF-16 码元计。对白由播放器分页。 */
export const textLimits = {
  title: 32,
  guide: 16,
  hero: 14,
  friend: 14,
  hello: 420,
  yes: 26,
  no: 26,
  safe: 420,
  quiet: 420,
  moth: 20,
  dance: 22,
  sing: 22,
  rain: 26,
  flavor: 84,
  taunt: 112,
} as const
/** @brief 导入与编辑控件共用的数值范围，依次为最小值、最大值。 */
export const ranges = {
  voice: [0, voices.length - 1],
  enemyVoice: [0, voices.length - 1],
  rate: [8, 60],
  hp: [30, 300],
  mercy: [15, 85],
  speed: [80, 300],
  beat: [300, 1250],
  damage: [1, 25],
  tilt: [0, 15],
} as const

export const blockingBounds = {
  dx: [-200, 180],
  dy: [-96, 128],
  size: [10, 240],
  alone: [10, 240],
  waveX: [-200, 180],
  waveY: [-96, 128],
  waveSize: [10, 240],
  waveAlone: [10, 240],
  edge: [0, 256],
  travel: [0, 3000],
} as const
export const partBounds = { shift: [0, 7], delay: [0, 3000] } as const
export const maxWaves = 12
