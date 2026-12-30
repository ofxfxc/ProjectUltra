/** @file 原创示例“夜班信使”。生成后与导入的 PNG 图集共用同一个播放器，没有角色专用运行逻辑。 */
import { Stamp } from '../stamp.ts'
import { createSpriteAsset, type SpriteAsset } from '../../../author/index.ts'
import { spriteGrid, type Clip, type SpriteFrame } from '../../../engine/index.ts'
import {
  Pixel,
  facet,
  tile,
  night,
  shade,
  paper,
  white,
  ink,
  mint,
  lemon,
  brick,
  gold,
  red,
} from './ink.ts'
import { pose, rows, type Moment, type Pose } from './pose.ts'
import { coat, arms, wings, feet } from './coat.ts'
import { head } from './cap.ts'

function paperPlane(p: Pixel, t: Pose) {
  const n = t.frame
  if (t.guard) {
    const x = t.x - 11,
      y = t.y + 40 + Math.round(t.flutter / 2)
    tile(p, shade, ink, [x - 10, y - 6], [x + 10, y - 6], [x + 10, y + 6], [x - 10, y + 6])
    facet(p, paper, [x - 9, y + 5], [x, y - 2], [x + 9, y + 5])
    tile(p, white, night, [x - 10, y - 6], [x + 10, y - 6], [x, y + 1])
    p.oval(x, y + 1, 2, 2, brick)
    p.rect(x - 1, y, 2, 2, red)
  }
  if (t.casting) {
    const x = t.x - 12 - t.lift,
      y = t.y + 37 - 2 * t.lift - Math.max(0, n - 3)
    if (n >= 1 && n < 4) {
      p.star(x, y - 3, n + 1, mint)
      p.star(x - 6, y + 4 - n, 1, gold)
    }
    if (n >= 4 && n <= 6) {
      const u = x - 1 - 3 * (n - 4)
      tile(p, white, night, [u - 7, y - 3], [u + 8, y - 6], [u + 3, y - 1], [u + 5, y + 3])
      facet(p, shade, [u - 5, y - 3], [u + 3, y - 1], [u + 1, y + 4])
      p.line(u + 4, y, u + 9, y + 1, mint)
      p.star(u + 6, y - 5, 2, lemon)
    }
  }
  if (t.hit && n < 4) p.star(t.x - 17, t.y + 24 - n * 3, 4 - n, lemon)
  if (t.row === 'glad')
    for (const i of [-1, 1])
      p.star(t.x + i * 23, t.y + 21 + i * t.flutter, 1 + Math.abs(t.flutter), i === 1 ? mint : lemon)
}

export const unit = 64
function sketch(p: Pixel, row: Moment, n: number) {
  const t = pose(row, n)
  wings(p, t)
  feet(p, t)
  coat(p, t)
  arms(p, t)
  head(p, t)
  paperPlane(p, t)
}
/** @brief 姿势复用同一排里的不同区间。图集标签全都可在创作页里换成其他名称。 */
function labels() {
  const clips: Record<string, Clip<SpriteFrame>> = Object.create(null)
  const line = (name: string, row: Moment, fps = 8, from = 0, to = 7, loop = true) => {
    const ids = Array.from({ length: to - from + 1 }, (_, i) => rows.indexOf(row) * 8 + from + i)
    clips[name] = {
      ...spriteGrid({ columns: 8, w: unit, h: unit }, ids, fps),
      repeat: loop ? 'loop' : 1,
    }
  }
  line('idle', 'idle', 5)
  line('speak', 'idle', 7)
  line('talk', 'talk', 12)
  line('hurt', 'hurt', 22, 0, 7, false)
  line('hit', 'hurt', 16)
  line('guard', 'guard')
  line('block', 'guard')
  line('tired', 'rest', 4)
  line('ready', 'glad', 6)
  line('victory', 'glad')
  line('cast', 'cast', 13)
  line('cast.prepare', 'cast', 10, 0, 3, false)
  line('cast.hold', 'cast', 8, 3, 3, false)
  line('cast.release', 'cast', 10, 4, 5, false)
  line('cast.recover', 'cast', 10, 6, 7, false)
  line('attack', 'cast', 14)
  line('act', 'glad')
  line('item', 'guard')
  line('dodge', 'run', 20)
  line('walk', 'left', 10)
  for (const d of ['left', 'down', 'up'] as const) {
    const start = d === 'left' ? 0 : d === 'down' ? 3 : 6
    line('idle.' + d, 'stand', 2, start, Math.min(start + 2, 7))
    line('walk.' + d, d, 10)
  }
  line('run.left', 'run', 14)
  line('ko', 'sleep', 8, 7, 7)
  line('frozen', 'hurt', 1, 1, 1)
  line('spared', 'glad', 12)
  line('defeated', 'sleep', 20, 0, 7, false)
  line('pacified', 'sleep', 20, 0, 7, false)
  return clips
}
let cache: SpriteAsset | undefined
/** @brief 首次选择样例才创建离线图集。每格单独裁切，避免越格。 */
export function iris(): SpriteAsset {
  if (cache) return cache
  const width = unit * 8,
    height = unit * rows.length
  const image = { width, height, data: new Uint8Array(width * height * 4) }
  const p = new Pixel(new Stamp(unit))
  for (const [i, row] of rows.entries())
    for (let n = 0; n < 8; n++) {
      sketch(p, row, n)
      p.c.print(image, n * unit, i * unit, true)
    }
  return (cache = createSpriteAsset(image, labels(), 'Iris · ProjectUltra / MIT'))
}
