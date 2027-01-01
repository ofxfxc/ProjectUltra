/** @file 三间房的层次和相机挂点。独立物件仍由普通地图编辑器缩放、搬动和换图。 */
import type { ArtBinding } from '../../../author/index.ts'
import type { District } from '../../project/atlas.ts'
import { frontWall } from '../../project/lens/mount.ts'
import { freshScroll } from '../../project/lens/panorama.ts'
import { newPiece, type Operation, type Piece } from '../../project/pieces.ts'
import type { Translation } from '../../project/schema.ts'
import { crossing } from '../../art/stitch/gap.ts'
import { names } from './words.ts'
import { actor, pose, stock, type Slots, type Sheet } from './art.ts'
import { layout, lenses, type Scene } from './camera.ts'

export const footprint = (w: number, h = 24) => ({
  fold: frontWall(),
  body: { x: -Math.floor(w / 2), y: 3 - h, w, h },
})
export const under = { plane: 'floor', solid: false, dim: false, show: 'always' } as const
export function stage(scene: Scene, slots: Slots) {
  const pieces: Piece[] = []
  const page: District = { map: layout(scene), place: names[scene], lens: lenses(scene), pieces }
  function add(
    id: string,
    x: number,
    y: number,
    act: Operation,
    label: Translation,
    binding: ArtBinding,
    props: Partial<Piece> = {},
  ) {
    const key = 'prop-' + id
    slots['npc/' + key] = binding
    pieces.push({ ...newPiece(key, { x, y }, act), label, ...props })
  }
  function prop(
    id: string,
    x: number,
    y: number,
    source: Sheet,
    offset: number,
    wall = false,
    props: Partial<Piece> = {},
  ) {
    const at = Math.min(y, 392)
    add(id, x, at, 'idle', stock[source], actor(source, y !== at ? { dy: y - at } : {}), {
      ...under,
      offset,
      ...(wall ? { fold: frontWall() } : {}),
      ...props,
    })
  }
  if (scene === 'shop') {
    prop('floor', 384, 432, 'floor', -710)
    prop('shopwall', 384, 208, 'shopWall', -318, true)
  } else if (scene === 'mill') {
    prop('table', 384, 432, 'cuttingMat', -712)
    prop('machine', 384, 204, 'workshop', -381, true)
    // 裁剪机和背景共用门槛转轴，前移两像素，斜视时叶片始终位于墙前。
    prop('wheel', 384, 168, 'millwheel', -324, true, { fold: { ...frontWall(), y: 38 } })
    prop('bridge', crossing.x, crossing.y, 'stitches', -479, false, { show: 'on', watch: 'D' })
  } else {
    prop('city', 384, 432, 'port', -1420, false, { pose: 'P', scroll: { ...freshScroll(), x: 0, y: 0 } })
    prop('glint', 384, 248, 'ripples', -1190, false, {
      show: 'off',
      watch: 'P',
      scroll: { ...freshScroll(), x: 0, y: 0 },
    })
    prop('roof', 384, 432, 'rooftop', -874)
    prop('rail', 384, 264, 'fence', -320, true)
  }
  const save = (id: string, x: number, y: number) =>
    add(id, x, y, 'save', names.save, actor('notions'), { ...footprint(44, 16), reach: 68 })
  const flats = (
    key: string,
    x: number,
    y: number,
    to: string,
    label: Translation,
    route: Partial<Piece['route']> = {},
    props: Partial<Piece> = {},
  ) => {
    add(key, x, y, 'door', label, actor('notions', pose('mark')), {
      solid: false,
      opacity: 0,
      reach: 64,
      route: { to, effect: 'curtain', facing: 'down', ...route },
      ...props,
    })
  }
  return { add, save, door: flats, page }
}
