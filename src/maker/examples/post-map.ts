/** @file 夜邮局坐落在一座信封形的石台上。把画法展开为可编辑的普通格子，没有玩家专用地形分支。 */
import { gardenId, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows, size, type PatchKey } from '../project/ground.ts'
import { newPiece, type Piece, type Operation } from '../project/pieces.ts'
import { postText as t } from './post-lines.ts'

export function postYard() {
  const g = blankGround()
  function set(x: number, y: number, tile: GardenTile, solid = false, key?: PatchKey) {
    const sheet = key ? (g.layers[key] ??= Array<number>(size).fill(0)) : g.base
    sheet[x + y * cols] = gardenId(tile, solid)
  }
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const i = Math.min(col, cols - 1 - col)
      const wave = (13 * row + col * 3) % 7
      set(col, row, i + row > 7 && row > 3 && wave > 0 ? 'pool' : 'deep', true)
      if (row <= 4 || i < 2) continue
      if (i >= 14 && row >= 16) {
        set(col, row, 'wood')
        continue
      }
      if (row > 15 || (row === 15 && i < 6)) continue
      if (i < 4 && !(row >= 8 && row <= 12)) continue
      if (row === 5 || i === 2 || row === 15) {
        set(
          col,
          row,
          row === 15 && i > 13 ? 'brass' : i % 5 === 1 ? 'brass' : 'wall',
          !(row === 15 && i > 13),
        )
        continue
      }
      if (row < 7) {
        set(col, row, i >= 8 ? 'slate' : 'hedge', true)
        continue
      }
      if (i < 6) {
        set(
          col,
          row,
          i === 3 && (row === 8 || row === 12)
            ? 'light'
            : row === 9 || row === 10 || row === 11
              ? 'grass'
              : 'bloom',
        )
        continue
      }
      if (i === 6 || row === 7 || row === 14) {
        set(
          col,
          row,
          i === 6 && (row === 10 || row === 11)
            ? 'wood'
            : i === 7 || i === 12 || row === 13
              ? 'star'
              : 'brass',
        )
        continue
      }
      const fold = 8 + Math.floor((i - 7) / 2)
      set(col, row, row === fold ? 'marble' : row > fold ? 'slate' : i >= 14 ? 'marble' : 'slate')
      if (i >= 14 && row === 12) set(col, row, 'star')
    }
  for (const x of [8, 23]) {
    set(x, 10, 'switch')
    const channel = x === 8 ? 'C' : 'D'
    g.plates.push({ cell: x + cols * 10, channel, edge: 'enter', write: 'on' })
    set(x, 10, 'light', false, channel)
    for (let y = 8; y < 14; y++) set(x + (x === 8 ? -1 : 1), y, 'petals', false, channel)
  }
  for (const x of [10, 12, 19, 21]) set(x, 7, 'light', false, 'A')
  for (let x = 4; x <= 6; x++) set(x, 11, x === 4 ? 'star' : 'petals', false, 'B')
  for (let x = 18; x <= 26; x++) set(x, 11, x === 26 ? 'star' : 'light', false, 'F')
  for (let x = 11; x < 21; x++) {
    set(x, 13, x % 3 === 0 ? 'light' : 'petals', false, 'safe')
    set(x, 13, 'slate', false, 'quiet')
  }
  return g
}

function piece(id: string, x: number, y: number, act: Operation, options: Partial<Piece> = {}): Piece {
  return { ...newPiece('prop-' + id, { x, y }, act), ...options }
}

export function station() {
  return [
    piece('station', 384, 157, 'idle', { solid: false, show: 'always', label: t.station }),
    piece('bike', 117, 260, 'talk', { label: t.bike, text: t.atBike, pose: 'B', reach: 68 }),
    piece('empty', 638, 255, 'talk', {
      label: t.box,
      text: t.empty,
      watch: 'F',
      show: 'off',
      pose: 'F',
      reach: 66,
    }),
    piece('letter', 638, 255, 'talk', {
      label: t.read,
      text: t.letter,
      watch: 'F',
      show: 'on',
      pose: 'F',
      reach: 66,
    }),
    piece('lamp', 231, 316, 'save', { label: t.clock }),
    piece('height', 536, 316, 'talk', { label: t.sign, text: t.scale }),
    piece('parcel', 211, 213, 'drop', {
      label: t.gift,
      show: 'safe',
      gift: 'tea',
      amount: 1,
      landing: { dx: 50, dy: 0, radius: 30, route: true, clear: true },
    }),
    ...[181, 586].map((x, i) =>
      piece('light' + i, x, 184, 'idle', { icon: 'lantern', solid: false, show: 'always', pose: 'A' }),
    ),
  ]
}
