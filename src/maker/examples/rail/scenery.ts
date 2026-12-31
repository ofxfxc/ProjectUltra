/** @file 搭建每一站的公共图层。每次调用同时创建物件和对应的图集绑定，存档只引用短编号。 */
import type { ArtBinding } from '../../../author/index.ts'
import { type Zone } from '../../art/rail/platform.ts'
import type { District } from '../../project/atlas.ts'
import type { Translation } from '../../project/schema.ts'
import { freshScroll } from '../../project/lens/panorama.ts'
import { frontWall } from '../../project/lens/mount.ts'
import { newPiece, type Piece, type Operation } from '../../project/pieces.ts'
import { names } from './language.ts'
import { actor, pose, stock, type Sheet } from './art.ts'
import { groundPlan, lenses } from './camera.ts'

export const wall = (w: number) => ({
  fold: frontWall(),
  body: { x: -Math.floor(w / 2), y: -14, w, h: 17 },
})
export const low = { plane: 'floor', solid: false, dim: false, show: 'always' } as const
export function scenery(zone: Zone, slots: Record<string, ArtBinding>) {
  const pieces: Piece[] = []
  const add = (
    id: string,
    x: number,
    y: number,
    act: Operation,
    label: Translation,
    art: ArtBinding,
    detail: Partial<Piece> = {},
  ) => {
    const key = 'prop-' + id
    slots['npc/' + key] = art
    pieces.push({ ...newPiece(key, { x, y }, act), label, ...detail })
  }
  const i = zone === 'platform' ? 0 : zone === 'cabin' ? 1 : 2
  const riding = zone === 'cabin',
    late = zone === 'terminus'
  const backdrop = (source: Sheet, bottom: number, offset: number, driftX: number, x: number) => {
    const phase = late ? pose('night') : riding ? pose('idle', 'night') : {}
    add(
      source + i,
      384,
      Math.min(bottom, 392),
      'idle',
      stock[source],
      actor(source, { dy: Math.max(0, bottom - 392), ...phase }),
      {
        ...low,
        offset,
        ...(riding ? { pose: 'H' as const } : {}),
        scroll: { ...freshScroll(), x, y: 0, driftX, width: x ? 768 : 0, turn: x * 72 },
      },
    )
  }
  backdrop('skies', 432, -1480, 0, 0)
  backdrop('cirrus', 160, -1170, riding ? -45 : -7, 5)
  backdrop('ironworks', 248, -936, riding ? -195 : 0, 16)
  add(
    'path' + i,
    384,
    392,
    'idle',
    stock.path,
    actor('path', { dy: 40, ...pose(i ? zone : 'idle', late ? 'lit' : undefined) }),
    {
      ...low,
      offset: -528,
      ...(late ? { pose: 'I' as const } : {}),
    },
  )
  const mount = (
    sheet: Sheet,
    x: number,
    y: number,
    offset: number,
    style: Partial<ArtBinding> = {},
  ) => {
    add(sheet + i, x, y, 'idle', stock[sheet], actor(sheet, style), {
      ...low,
      offset,
      fold: frontWall(),
      ...(riding ? { pose: 'H' as const } : {}),
    })
  }
  if (riding) {
    mount('lounge', 384, 240, -140, pose('idle', 'night'))
  } else if (!late) {
    mount('vapor', 352, 96, -285)
    mount('swallow', 276, 224, -246)
    mount('roof', 384, 240, -150)
  }
  const save = (x: number, y: number) =>
    add('save' + i, x, y, 'save', names.save, actor('fixtures'), { ...wall(48), reach: 71 })
  const page: District = { place: names[zone], map: groundPlan(zone), lens: lenses(zone), pieces }
  return { add, save, page, mount }
}
