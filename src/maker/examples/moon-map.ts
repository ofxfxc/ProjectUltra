/** @file 夜市双桥。只在新建范例时把字模展开成普通图层，播放器不读取这个文件。 */
import { gardenId, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows, size, type PatchKey } from '../project/ground.ts'
import { newPiece, type Operation, type Piece } from '../project/pieces.ts'
import { moonText as text } from './moon-lines.ts'

const terrain: Record<string, GardenTile> = {
  _: 'deep',
  '~': 'pool',
  w: 'wall',
  h: 'hedge',
  f: 'bloom',
  g: 'grass',
  b: 'brass',
  '#': 'marble',
  '.': 'slate',
  '*': 'star',
  ',': 'petals',
  p: 'switch',
  '=': 'wood',
}
const night = [
  '________________________________',
  '_________~~~~~~~~~~~~~~_________',
  '______~~~wwhhhhhhhhhhww~~~______',
  '____~~wwwhfgfbggggbfgfhwww~~____',
  '___~~whfgg..#..**..#..ggfhw~~___',
  '___~wbg..,.#...##...#.,..gbw~___',
  '___~wg..#####..##..#####..gw~___',
  '___~wwbbwwwhwb####bwhwwwbbww~___',
  '____~~~~~~~~~~____~~~~~~~~~~____',
  '______~~~~____________~~~~______',
  '____~~~~~~~~~~____~~~~~~~~~~____',
  '___~wwbbwwwhwb####bwhwwwbbww~___',
  '___~wf...fg.ggb..bgg.gf...fw~___',
  '___~hg.p................p.gh~___',
  '___~wg...,,..b####b..,,...gw~___',
  '___~~whffghhg.****.ghhgffhw~~___',
  '_____~wwwwwwww####wwwwwwww~_____',
  '_________~~~~~====~~~~~_________',
]

/** @brief 东西各一块踏板。两条支路独立开启，中央玻璃路与花径由其他对象改变。 */
export function market() {
  const g = blankGround()
  if (night.length !== rows || night.some((row) => row.length !== cols))
    throw new RangeError('market.size')
  g.base = Array.from(night.join(''), (ch) => gardenId(terrain[ch], '_~wh'.includes(ch)))
  function paint(key: PatchKey, x: number, y: number, tile: GardenTile) {
    const data = (g.layers[key] ??= Array<number>(size).fill(0))
    data[y * cols + x] = gardenId(tile)
  }
  for (const channel of ['A', 'B'] as const) {
    const x = channel === 'A' ? 7 : 24
    g.plates.push({ cell: x + 13 * cols, channel, edge: 'enter', write: 'on' })
    paint(channel, x, 13, 'light')
    for (let y = 8; y <= 10; y++) {
      paint(channel, x, y, 'wood')
      paint(channel, x + (channel === 'A' ? -1 : 1), y, 'wood')
    }
    paint(channel, x, 5, 'star')
  }
  for (let y = 8; y <= 10; y++)
    for (let x = 14; x <= 17; x++) paint('C', x, y, y === 9 && (x === 15 || x === 16) ? 'star' : 'glass')
  for (let x = 10; x <= 21; x++) {
    paint('done', x, 3, 'marble')
    paint('safe', x, 4, x % 3 === 0 ? 'light' : 'bloom')
    paint('quiet', x, 4, x % 3 === 0 ? 'petals' : 'slate')
    if (x < 14 || x > 17) paint('D', x, 6, x % 2 === 0 ? 'petals' : 'light')
  }
  for (let x = 9; x <= 22; x++) {
    paint('safe', x, 14, x % 4 === 0 ? 'bloom' : 'petals')
    paint('quiet', x, 14, 'slate')
  }
  return g
}

function put(key: string, x: number, y: number, op: Operation, patch: Partial<Piece>): Piece {
  return { ...newPiece('prop-' + key, { x, y }, op), ...patch }
}

export function marketStalls() {
  return [
    put('market', 309, 294, 'talk', { label: text.boardName, text: text.sign, reach: 86 }),
    put('soup', 456, 294, 'save', { label: text.soupName, text: text.lamp }),
    put('west', 132, 309, 'idle', { icon: 'lantern', pose: 'A', show: 'always', solid: false }),
    put('east', 636, 309, 'idle', { icon: 'lantern', pose: 'B', show: 'always', solid: false }),
    put('well', 322, 101, 'idle', { icon: 'well', pose: 'C', show: 'always' }),
    put('frog', 452, 111, 'talk', {
      label: text.wellName,
      icon: 'frog',
      pose: 'D',
      text: text.frog,
      show: 'safe',
    }),
    put('bowl', 355, 234, 'talk', {
      label: text.noteName,
      icon: 'bowl',
      text: text.letter,
      show: 'on',
      watch: 'C',
    }),
    put('chip', 528, 112, 'talk', {
      label: text.chipName,
      icon: 'bowl',
      text: text.shard,
      show: 'quiet',
    }),
    put('kettle', 256, 108, 'drop', {
      label: text.kettleName,
      landing: { dx: -52, dy: 4, radius: 36, route: true, clear: true },
      show: 'safe',
      gift: 'tea',
      amount: 2,
      write: 'on',
      channel: 'D',
    }),
    put('tip', 538, 121, 'take', { show: 'on', watch: 'D', amount: 15 }),
    put('mint', 210, 355, 'take', { icon: 'heart', gift: 'heal', show: 'done' }),
  ]
}
