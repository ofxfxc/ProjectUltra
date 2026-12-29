/** 像素图案按行存储，原点为角色脚下的中心点。 */
type Pattern = readonly string[]
type Palette = Readonly<Record<string, string>>
type Canvas = CanvasRenderingContext2D

const amber: Palette = {
  '#': '#141834',
  B: '#342742',
  b: '#643540',
  h: '#9a4731',
  o: '#dd7726',
  g: '#ffac25',
  y: '#ffdb42',
  l: '#fff68e',
  p: '#ffbc7a',
  f: '#ffe1a8',
  c: '#fa805a',
  w: '#fff9df',
  r: '#ba2446',
  R: '#f84047',
  s: '#ff8561',
  u: '#225478',
  t: '#46b5bb',
}

function stamp(c: Canvas, x: number, y: number, rows: Pattern, colors: Palette): void {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; ) {
      const color = colors[row[i]]
      let end = i + 1
      while (end < row.length && row[end] === row[i]) end++
      if (color) {
        c.fillStyle = color
        c.fillRect(x + i, y + j, end - i, 1)
      }
      i = end
    }
  })
}

function begin(c: Canvas, x: number, y: number, width: number): void {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(2, 2)
  c.fillStyle = 'rgba(12, 15, 44, .46)'
  c.fillRect(-width, -1, 2 * width, 2)
  c.fillRect(2 - width, -2, 2 * width - 4, 1)
  c.fillRect(2 - width, 1, 2 * width - 4, 1)
}

const marine: Palette = {
  ...amber,
  I: '#283467',
  i: '#345896',
  a: '#338ec2',
  A: '#50cae2',
  m: '#95f1ee',
  W: '#d3fbf8',
  C: '#91b6cd',
  d: '#5a769a',
}

const captain = [
  '.......######.......',
  '....###WWwwwW###....',
  '...#WWwwwwwwwwWC#...',
  '..#CWwwwgwwgwwwWC#..',
  '..#CWWWwggggwWWWC#..',
  '...#CIIIoggoIIIi#...',
  '.#..#iiIIyyIIii#..#.',
  '.A###BBBBBBBBBB###A.',
  '.#AaIIIIiiiiIIIIaA#.',
  '.#iaAmmaaiiaammaAi#.',
  '.#iAWwwWAaaAWwwWAi#.',
  '#iaWwgggwAAwgggwWai#',
  '#iaWyg#wgAAgw#gyWai#',
  '#iaWyg##gyyg##gyWai#',
  '.#iAWggWgoogWggWAi#.',
  '.#iaAWWCgoogCWWAai#.',
  '..#IiaACWggWCAaiI#..',
  '.#aiIiiACwwCAiiIia#.',
  '#AaiiIggCwwCggIiiaA#',
  '#aaiiiIiyWWyiIiiiaa#',
  '#iaiaiIigCCgiIiaiai#',
  '.#aiaIiiiyyiiiIaia#.',
  '..###IIIiiiiIII###..',
]

const claws = ['...#ygg#..#ggy#...', '..#gogog##gogog#..', '..######..######..']

/**
 * @brief 绘制蓝鸮守灯人及其呼吸和眨眼动画。
 * @param c 游戏画布上下文。
 * @param x 脚底中心的横坐标。
 * @param y 脚底中心的纵坐标。
 * @param time 游戏累计秒数。
 */
export function keeper(c: Canvas, x: number, y: number, time: number): void {
  begin(c, x, y, 9)
  stamp(c, -9, -3, claws, marine)
  const top = Math.sin(time * 2.4) > 0.45 ? -26 : -25
  stamp(c, -10, top, captain, marine)
  if (time % 4.5 > 4.34) {
    for (const x of [-6, 2]) stamp(c, x, top + 12, ['wwww', '####'], marine)
  }
  c.restore()
}

const copper: Palette = {
  ...amber,
  T: '#ad7350',
  D: '#784047',
  G: '#f1b85e',
  L: '#ffeb95',
  X: '#225282',
  A: '#348abe',
  M: '#54e5ee',
  W: '#d9ffff',
}
const lit: Palette = {
  ...copper,
  X: '#b73729',
  A: '#ff7132',
  M: '#ffd65d',
  W: '#ffffcb',
}

const lamp = [
  '.......##.......',
  '......#LG#......',
  '.....#T##D#.....',
  '.....#G##T#.....',
  '......#GT#......',
  '.....#GTTD#.....',
  '....#GTBTDD#....',
  '...#GTDBTTDD#...',
  '..#LGGGGGGTTD#..',
  '..############..',
  '...#GXAAAAXT#...',
  '...#GXAMMAXT#...',
  '...#TAMWWMAD#...',
  '...#TAMWWMAD#...',
  '...#TXAMMAXD#...',
  '...#DXAAAAXB#...',
  '..############..',
  '..#LGGGGGGTTD#..',
  '...#DTTTTTDD#...',
  '....##TDDD##....',
  '.....#GTBD#.....',
  '.....#GTBD#.....',
  '....#GTTBDD#....',
  '...#GGGGTTTD#...',
  '..#TDDDDDDDBB#..',
  '..############..',
]

/**
 * @brief 绘制铜制航灯。灯芯的亮度随时间变化，点亮后呈暖色。
 * @param c 游戏画布上下文。
 * @param x 灯座底部中心的横坐标。
 * @param y 灯座底部中心的纵坐标。
 * @param time 游戏累计秒数。
 * @param on 航灯是否已被点亮。
 */
export function beacon(c: Canvas, x: number, y: number, time: number, on: boolean): void {
  begin(c, x, y, 8)
  stamp(c, -8, -26, lamp, on ? lit : copper)
  const radius = (on ? 24 : 12) + Math.sin(time * 3 + x) * 1.5
  const glow = c.createRadialGradient(0, -13, 0, 0, -13, radius)
  glow.addColorStop(0, on ? '#fff79d8c' : '#7eeaff66')
  glow.addColorStop(1, on ? '#ff922400' : '#37afff00')
  c.fillStyle = glow
  c.fillRect(-radius, -13 - radius, 2 * radius, 2 * radius)
  c.restore()
}
