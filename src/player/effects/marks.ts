/** @file 原创像素表情。形状独立于文字字体。自定义图形使用相同的画幅、遮挡和透明度。 */
import type { Rect } from '../../engine/index.ts'
import type { DepthContext } from '../styles.ts'
import type { Ink } from '../paint.ts'

/** @brief 以未变换的脚底为原点、相对于画面向右和向下定位。跟随角色偏移，图形始终正立。 */
export interface ActorMark {
  id: string
  /** @brief 默认居中放在脚底上方 78 px。 */
  x?: number
  y?: number
  /** @brief 居中画幅，默认 36 × 36。包含弹出与收回的留白。 */
  width?: number
  height?: number
  /** @brief 0 至 1，省略时使用静态姿势。 */
  progress?: number
  color?: string
  alpha?: number
}
/** @brief 当前演员、单个标记和变换前的局部图形区域。box 坐标使用地图像素。 */
export interface ActorMarkView {
  c: Ink
  who: DepthContext
  mark: Readonly<ActorMark>
  box: Rect
}

const icons = {
  notice: [
    '#ffe044',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
    '..###..',
    '...#...',
    '.......',
    '..###..',
    '..###..',
  ],
  doubt: [
    '#a6eeff',
    '..###..',
    '.#####.',
    '##...##',
    '.....##',
    '....##.',
    '...##..',
    '...#...',
    '.......',
    '...##..',
    '...##..',
  ],
  heart: [
    '#ff7593',
    '.###.###.',
    '#########',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ],
  temper: [
    '#ff684b',
    '..##..##.',
    '..##..##.',
    '###...###',
    '##.....##',
    '.........',
    '###...###',
    '..##.##..',
    '..##.##..',
    '..##.##..',
  ],
  sweat: [
    '#68c8ff',
    '....#....',
    '...##....',
    '...###...',
    '..#####..',
    '..#####..',
    '.#######.',
    '.#######.',
    '..#####..',
    '...###...',
  ],
  dots: ['#efe9ff', '##..##..##', '##..##..##'],
  note: [
    '#ff9cdd',
    '...######',
    '...######',
    '...##..##',
    '...##..##',
    '...##..##',
    '...##.###',
    '..#######',
    '.####.##.',
    '####.....',
    '.##......',
  ],
  glint: [
    '#ffdd61',
    '....#....',
    '...###...',
    '...###...',
    '..#####..',
    '#########',
    '..#####..',
    '...###...',
    '...###...',
    '....#....',
  ],
  idea: [
    '#ffe78b',
    '#...#...#',
    '.........',
    '...###...',
    '..#####..',
    '#.##.##.#',
    '..#####..',
    '...###...',
    '.........',
    '...###...',
    '....#....',
  ],
  rest: [
    '#c7b5ff',
    '.....####',
    '.......#.',
    '......#..',
    '.....####',
    '.........',
    '#####....',
    '...##....',
    '..##.....',
    '.##......',
    '#####....',
  ],
  cloud: [
    '#cabbd8',
    '.##...##.',
    '####.####',
    '#########',
    '#########',
    '.#######.',
    '.........',
    '..#.#.#..',
    '.#.#.#...',
  ],
  smile: [
    '#93ffba',
    '.##...##.',
    '####.####',
    '#..#.#..#',
    '.........',
    '.##...##.',
    '..#####..',
    '...###...',
  ],
} as const

/** @brief 可交给默认画笔的图形名。自定义画笔仍可声明其他字符串 ID。 */
export type ActorIcon = keyof typeof icons
/** @brief 默认图形名列表，供创作工具生成选项和校验输入。 */
export const actorIcons = Object.freeze(Object.keys(icons) as ActorIcon[])
/** @brief 根据脚底位置、标记偏移和画幅求出取整后的矩形。用于平面绘制和投影裁剪。 */
export function actorMarkBox(mark: Readonly<ActorMark>, x: number, y: number): Rect {
  const w = mark.width ?? 36,
    h = mark.height ?? 36
  return { x: Math.round(x + (mark.x ?? 0) - w / 2), y: Math.round(y + (mark.y ?? -78) - h / 2), w, h }
}

function makeIcon([color, ...rows]: readonly string[]) {
  const w = Math.max(...rows.map((r) => r.length)),
    h = rows.length
  const outline = new Set<number>()
  const cells: { x: number; y: number; shade: number }[] = []
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++)
      if (r[x] === '#') {
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) outline.add(x + i + 1 + (y + j + 1) * (w + 2))
        cells.push({
          x,
          y,
          shade: y > h * 0.68 ? 1 : x < w / 2 && y < h * 0.4 && rows[y - 1]?.[x] !== '#' ? -1 : 0,
        })
      }
  })
  return {
    color,
    w,
    h,
    cells,
    edge: [...outline].map((i) => ({ x: (i % (w + 2)) - 1, y: Math.floor(i / (w + 2)) - 1 })),
  }
}
const designs = new Map(actorIcons.map((k) => [k, makeIcon(icons[k])]))

/** @brief 绘制一个带暗描边、反光与入场动作的像素图标。未注册名称交给作者的画笔。 */
export function paintActorMark({ c, mark, box }: Readonly<ActorMarkView>) {
  const art = designs.get(mark.id as ActorIcon)
  if (!art) return
  const { w, h, edge, cells } = art
  const t = mark.progress
  const size = Math.min(box.w / (w + 2), box.h / (h + 2), Math.min(box.w, box.h) / 12)
  const pop = t === undefined ? 1 : Math.min(1, t * 8, (1 - t) * 8)
  const px = Math.min(Math.floor(size), Math.round(size * pop))
  if (!(px > 0)) return
  const gap = (box.h - (h + 2) * px) / 2
  const hop =
    t === undefined
      ? 0
      : Math.min(gap, 4) * Math.sin(t * 2 * Math.PI) * Math.sin((Math.min(1, t * 3) * Math.PI) / 2)
  const left = Math.round(box.x + (box.w - w * px) / 2)
  const top = Math.round(box.y + (box.h - h * px) / 2 - hop)
  const dot = ({ x, y }: { x: number; y: number }) => c.fillRect(left + x * px, top + y * px, px, px)
  c.fillStyle = '#0b0922'
  for (const p of edge) dot(p)
  c.fillStyle = mark.color ?? art.color
  for (const p of cells) dot(p)
  for (const p of cells)
    if (p.shade) {
      c.fillStyle = p.shade > 0 ? '#570b5638' : '#ffffffad'
      dot(p)
    }
}
