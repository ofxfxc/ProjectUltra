/** @file 晚风蝶的两种伴生蝶。用整数扫描线画到画布，不必每帧重画翅纹。 */
type Ink = CanvasRenderingContext2D
type Point = readonly [number, number]
const midnight = '#110f28',
  gold = '#ffc46e',
  bright = '#fffbd0',
  pearl = '#ffdfeb'

/** @brief 落在整数像素上，顶点只计入相邻两条边的一条。 */
function membrane(c: Ink, points: Point[], color: string) {
  const ys = points.map((p) => p[1])
  const bottom = Math.max(...ys)
  c.fillStyle = color
  for (let y = Math.min(...ys); y < bottom; y++) {
    const xs: number[] = []
    let [x0, y0] = points.at(-1)!
    for (const [x1, y1] of points) {
      if (y0 > y !== y1 > y) xs.push(Math.round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)))
      x0 = x1
      y0 = y1
    }
    xs.sort((a, b) => a - b)
    for (let i = 1; i < xs.length; i += 2) c.fillRect(xs[i - 1], y, xs[i] - xs[i - 1] + 1, 1)
  }
}

function jewel(c: Ink, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  for (let h = 1 - r; h < r; h++) {
    const w = r - Math.abs(h) - 1
    c.fillRect(x - w, y + h, w * 2 + 1, 1)
  }
}

/** @brief 绒尾扇。四枚贝壳形翅瓣逐层遮住根部，尾突末端有一滴亮珠。 */
function rose(c: Ink) {
  const fill = (color: string, ...points: Point[]) => membrane(c, points, color)
  fill(midnight, [5, 44], [38, 48], [40, 66], [31, 71], [29, 80], [26, 77], [27, 68], [14, 60])
  fill('#963461', [7, 46], [37, 50], [37, 65], [29, 69], [28, 76], [26, 64])
  jewel(c, 28, 78, 5, midnight)
  jewel(c, 28, 78, 3, pearl)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(6, 45)
    c.rotate(0.48 - i * 0.34)
    const d = 42 + i * 3
    fill(
      midnight,
      [0, -5],
      [d - 12, -17],
      [d - 1, -14],
      [d + 6, -4],
      [d + 5, 4],
      [d, 10],
      [d - 15, 12],
      [0, 2],
    )
    fill(
      '#863262',
      [1, -3],
      [d - 11, -15],
      [d - 1, -12],
      [d + 4, -4],
      [d + 3, 4],
      [d, 8],
      [d - 15, 10],
      [1, 2],
    )
    fill('#ef537b', [8, -3], [d - 11, -13], [d - 1, -11], [d + 3, -4], [d - 10, 3], [d - 20, 3])
    fill('#ff9ca7', [21, -5], [d - 10, -12], [d - 1, -10], [d + 2, -6], [d - 8, -8])
    fill('#641e53', [4, 1], [d - 10, -5], [d - 16, -2], [d - 10, 0])
    jewel(c, d - 3, 0, 6, midnight)
    jewel(c, d - 3, 0, 4, pearl)
    jewel(c, d - 3, 0, 2, gold)
    c.restore()
  }
  jewel(c, 32, 29, 12, midnight)
  jewel(c, 32, 29, 10, '#bf487b')
  jewel(c, 32, 29, 8, pearl)
  jewel(c, 32, 29, 6, '#481946')
  jewel(c, 32, 29, 3, '#ff7187')
  jewel(c, 31, 27, 2, bright)
}

/** @brief 月梭。上下两片翼面留一道暗缝，外沿是一圈锯齿。 */
function shuttle(c: Ink) {
  const fill = (color: string, ...points: Point[]) => membrane(c, points, color)
  fill(midnight, [7, 44], [51, 54], [57, 76], [43, 70], [42, 76], [30, 67], [30, 72], [10, 55])
  fill('#905031', [8, 46], [49, 55], [54, 73], [42, 67], [41, 72], [29, 64], [29, 69], [12, 54])
  fill('#fa8b3d', [17, 47], [48, 55], [51, 65], [40, 62], [39, 66], [26, 58])
  for (let i = 0; i < 3; i++) jewel(c, 25 + i * 10, 55 + i * 3, 3, gold)
  fill(
    midnight,
    [4, 48],
    [14, 18],
    [35, 2],
    [31, 20],
    [63, 8],
    [59, 27],
    [64, 24],
    [60, 42],
    [49, 51],
    [24, 50],
  )
  fill(
    '#d0642a',
    [6, 46],
    [16, 19],
    [32, 7],
    [28, 24],
    [61, 12],
    [55, 31],
    [62, 28],
    [58, 41],
    [48, 49],
    [24, 48],
  )
  fill(gold, [6, 47], [18, 19], [32, 7], [27, 24], [61, 12], [58, 20], [47, 38])
  fill(bright, [6, 47], [22, 21], [29, 13], [23, 28], [56, 16], [43, 25], [29, 30])
  fill('#923356', [10, 45], [39, 18], [54, 16], [45, 34], [58, 24], [52, 41], [38, 46])
  fill('#42275f', [15, 45], [38, 23], [48, 20], [37, 39], [51, 32], [45, 43])
  fill('#6b51a3', [25, 42], [40, 27], [43, 26], [40, 37], [34, 40])
  jewel(c, 36, 35, 11, midnight)
  jewel(c, 36, 35, 9, gold)
  jewel(c, 36, 35, 7, '#471943')
  jewel(c, 36, 35, 4, '#ff7f35')
  jewel(c, 37, 33, 2, bright)
  for (let i = 0; i < 3; i++) jewel(c, 53 + i * 3, 42 - i * 4, 2, bright)
}

export function wingPrint(form: number) {
  const image = document.createElement('canvas')
  image.width = 65
  image.height = 84
  const c = image.getContext('2d')!
  if (form === 1) rose(c)
  else shuttle(c)
  return image
}
