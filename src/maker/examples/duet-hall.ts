/** @file 六排绒椅和通往舞台的过道。演出开始前能走到开场铃，演出后会留下一张赠票。 */
import { gardenId, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows, size, type PatchKey } from '../project/ground.ts'
import { newPiece, type Piece, type Operation } from '../project/pieces.ts'
import { duetText as t } from './duet-lines.ts'

/** @brief 座椅的碰撞来自地板，显隐和发光由可编辑的信号图层控制。 */
export function auditorium() {
  const g = blankGround()
  function set(x: number, y: number, kind: GardenTile, solid = false, key?: PatchKey) {
    const target = key ? (g.layers[key] ??= Array<number>(size).fill(0)) : g.base
    target[x + y * cols] = gardenId(kind, solid)
  }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = Math.min(x, cols - 1 - x)
      if (i === 0 || y < 7 || y > 16) {
        set(x, y, 'deep', true)
        continue
      }
      if (i === 1 || y === 7) {
        set(x, y, i % 4 === 0 ? 'light' : 'wall', true)
        continue
      }
      if (y === 16) {
        set(x, y, i >= 14 ? 'wood' : 'rail', i < 14)
        continue
      }
      if (i === 2 || i === 12) {
        set(x, y, y % 3 ? 'brass' : 'star')
      } else if (i >= 14) {
        set(x, y, y === 11 || y === 15 ? 'star' : 'marble')
        set(x, y, y % 2 ? 'petals' : 'light', false, 'safe')
        set(x, y, 'slate', false, 'quiet')
      } else {
        const seat = i >= 5 && i <= 10 && (y === 11 || y === 13 || y === 15)
        set(x, y, i === 13 || y === 8 ? 'brass' : seat ? 'slate' : 'wood', seat)
      }
    }
  for (const x of [9, 22]) {
    const key = x === 9 ? 'C' : 'D'
    set(x, 9, 'switch')
    set(x, 9, 'light', false, key)
    g.plates.push({ cell: x + 9 * cols, edge: 'enter', channel: key, write: 'on' })
    for (const col of [x - 1, x, x + 1]) set(col, 8, 'light', false, key)
  }
  for (const x of [4, 11, 20, 27])
    for (let y = 10; y <= 15; y++) {
      set(x, y, y % 2 ? 'star' : 'brass', false, 'A')
      set(x, y, y % 2 ? 'light' : 'petals', false, 'E')
      set(x, y, 'slate', false, 'G')
    }
  return g
}
function piece(id: string, x: number, y: number, act: Operation, patch: Partial<Piece>) {
  return { ...newPiece('prop-' + id, { x, y }, act), ...patch }
}
const backdrop = { solid: false, show: 'always' } as const
/** @brief 一块布景与左右两位演员分别绑定。收场时把换好位置的演员请回来，复用原图。 */
export function theatrePieces() {
  const seats: Piece[] = []
  for (const x of [192, 576])
    for (const y of [282, 330, 378])
      seats.push(piece('seat' + seats.length, x, y, 'idle', { ...backdrop, label: t.chair }))
  return [
    piece('hall', 384, 171, 'idle', { ...backdrop, label: t.stage, pose: 'E' }),
    piece('sun', 297, 173, 'idle', { ...backdrop, show: 'before', label: t.day }),
    piece('moon', 471, 173, 'idle', { ...backdrop, show: 'before', label: t.night }),
    piece('dawn', 416, 173, 'idle', { ...backdrop, show: 'safe', label: t.day }),
    piece('dusk', 352, 173, 'idle', { ...backdrop, show: 'safe', label: t.night }),
    ...seats,
    piece('save', 304, 275, 'save', { label: t.save, reach: 56 }),
    piece('sign', 464, 275, 'talk', { label: t.program, text: t.sign }),
    piece('bell', 124, 227, 'talk', {
      label: t.bell,
      text: t.ring,
      icon: 'lever',
      write: 'on',
      channel: 'B',
    }),
    piece('flowers', 644, 227, 'drop', {
      label: t.roses,
      text: t.basket,
      gift: 'tea',
      amount: 1,
      channel: 'A',
      write: 'on',
    }),
    piece('pair', 524, 219, 'talk', { label: t.note, text: t.back, show: 'safe' }),
    piece('lost', 524, 219, 'talk', { label: t.note, text: t.missing, show: 'quiet' }),
  ]
}
