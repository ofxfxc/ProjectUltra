/** @file 月池图块的稳定编号。碰撞与画面分离，同一块水面可以允许涉水或阻挡通行。 */

/** @brief 按编号列出的地面画笔。追加画笔不会改变旧图的编号。 */
export const gardenTiles = Object.freeze([
  'slate',
  'marble',
  'grass',
  'bloom',
  'wood',
  'brass',
  'glass',
  'star',
  'pool',
  'deep',
  'wall',
  'hedge',
  'rail',
  'petals',
  'switch',
  'light',
] as const)
/** @brief 月池画笔的稳定名称。阻挡状态由 gardenId 的第二个参数单独设置。 */
export type GardenTile = (typeof gardenTiles)[number]
/** @brief 图块宽高均为 24 逻辑像素，每个美术像素占 2 × 2。 */
export const gardenSize = 24
const barrier = 256

/** @brief 用原生 GID 表示图案与阻挡属性。0 保留给空格。 */
export function gardenId(tile: GardenTile, solid = false) {
  const i = gardenTiles.indexOf(tile)
  if (i < 0) throw new RangeError('未知月池地面图案')
  return i + 1 + (solid ? barrier : 0)
}

/** @brief 取回原始图案。高 4 位按 Tiled 规则忽略，空格或其他编号返回 undefined。 */
export function gardenKind(value: number): GardenTile | undefined {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) return
  const gid = value & 0xfffffff
  return gardenTiles[(gid & ~barrier) - 1]
}

/** @brief 适用于 TilePlane.solid 的图块编号表。 */
export const gardenSolids = Object.freeze(gardenTiles.map((tile) => gardenId(tile, true)))
