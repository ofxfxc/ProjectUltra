/** @file 码头几何画笔。平面的细节由四个角定义，不需要为一条线生成六个面。 */
import type { PixelGeometry } from '../../player/space/model.ts'
import type { FaceColors } from '../../player/space/stage.ts'
import type { Point3 } from '../../engine/index.ts'

export type Pigment = number | FaceColors
export const ink = 0x130f29,
  plum = 0x2b1d44,
  shadow = 0x37214d,
  violet = 0x55406b
export const copper = 0xb55859,
  brass = 0xf59058,
  gold = 0xffcd71,
  pale = 0xfff3b3
export const jade = 0x4bd6c9,
  light = 0x9dfbeb,
  ocean = 0x164468,
  blue = 0x297c96
export const darkIron = { top: violet, left: shadow, front: plum, right: ink }
export const metal = { top: copper, left: brass, front: 0x833850, right: 0x5c2e4d }
export const gilt = { top: gold, left: pale, front: brass, right: copper }

/** @brief 相同的拾取名可以由若干个实体和装饰面共同组成。 */
export class Mason {
  readonly stage: PixelGeometry
  readonly id?: string
  constructor(stage: PixelGeometry, id?: string) {
    this.stage = stage
    this.id = id
  }
  box(x: number, y: number, z: number, width: number, length: number, height: number, c: Pigment) {
    this.stage.box({ x, y, z }, { x: width, y: length, z: height }, c, this.id)
  }
  ground(x: number, y: number, z: number, w: number, d: number, color: number) {
    this.quad(color, [x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z])
  }
  facade(x: number, y: number, z: number, w: number, h: number, color: number) {
    this.quad(color, [x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h])
  }
  quad(color: number, ...vertices: [number, number, number][]) {
    this.stage.face(
      vertices.map(([x, y, z]): Point3 => ({ x, y, z })),
      color,
      this.id,
    )
  }
  /** @brief 以垂直平面上的线为中心的细梁。 */
  beam(x: number, y: number, z: number, toX: number, toZ: number, width: number, color: number) {
    const a = Math.atan2(toZ - z, toX - x)
    const dx = (-Math.sin(a) * width) / 2,
      dz = (Math.cos(a) * width) / 2
    this.quad(
      color,
      [x - dx, y, z - dz],
      [toX - dx, y, toZ - dz],
      [toX + dx, y, toZ + dz],
      [x + dx, y, z + dz],
    )
  }
  /** @brief 由八边形环构成的收分塔身，各面用独立色阶。 */
  drum(x: number, y: number, z: number, r: number, top: number, h: number, shades: number[]) {
    const ring = (i: number, r: number, z: number): [number, number, number] => {
      const a = ((i - 0.5) * Math.PI) / 4
      return [x + Math.sin(a) * r, y + Math.cos(a) * r, z]
    }
    for (let i = -2; i <= 2; i++)
      this.quad(
        shades[i + 2],
        ring(i, r, z),
        ring(i + 1, r, z),
        ring(i + 1, top, z + h),
        ring(i, top, z + h),
      )
    if (top > 0) this.quad(shades[0], ...Array.from({ length: 8 }, (_, i) => ring(i, top, z + h)))
  }
}
