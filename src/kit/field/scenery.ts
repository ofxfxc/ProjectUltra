/** @file 复用上一帧地表和未放置演员的舞台。纯动画可以另外启用定额的帧差缓存。 */
import { poseFields, type Projection } from '../../engine/view/projection.ts'
import { GroundCycle } from './cycle.ts'
import { PixelStage } from '../../player/space/stage.ts'
import type { PixelTexture } from '../../player/space/billboard.ts'

/** @internal 不提供版本时每帧调用地面画笔。纹理版本不含相机参数，场景版本自动比较相机和底色。 */
export class Scenery {
  private slab?: PixelStage
  private saved?: {
    background?: number
    layer: string | number
    floor: PixelTexture
  }
  private texture?: { key: string | number; group?: string | number; pixels: PixelTexture }
  private previous?: Projection
  private cycle?: GroundCycle

  sample(key: string | number | undefined, paint: () => PixelTexture, group?: string | number) {
    if (group === undefined || key === undefined) this.cycle = undefined
    if (key !== undefined && this.texture?.key === key && this.texture.group === group)
      return this.texture.pixels
    this.texture = undefined
    this.saved = undefined
    let pixels: PixelTexture
    try {
      pixels =
        group === undefined || key === undefined
          ? paint()
          : (this.cycle ??= new GroundCycle()).read(group, key, paint)
    } catch (error) {
      this.cycle = undefined
      throw error
    }
    if (key !== undefined) this.texture = { key, group, pixels }
    return pixels
  }

  /**
   * @brief 静止镜头连续出现两帧时开始留底。只有留底时才单独绘制可复用的布景。
   * @returns 本帧是否已包含这些布景。移动或没有版本时，可与其余物件合批绘制。
   */
  project(
    stage: PixelStage,
    camera: Projection,
    background: number | undefined,
    floor: PixelTexture,
    layer: string | number | undefined,
    build: () => void,
    decorate?: () => void,
  ) {
    const last = this.previous
    this.previous = camera
    const still = last && poseFields.every((k) => camera.pose[k] === last.pose[k])
    const saved = this.saved
    if (
      still &&
      saved &&
      saved.background === background &&
      saved.layer === layer &&
      saved.floor === floor &&
      this.slab
    ) {
      stage.beginFrom(this.slab)
      return true
    }
    this.saved = undefined
    stage.begin(camera, background)
    stage.surface(
      {
        at: { x: 0, y: 0, z: 0 },
        across: { x: stage.width, y: 0, z: 0 },
        down: { x: 0, y: stage.height, z: 0 },
      },
      floor,
      'field/floor',
    )
    build()
    if (still && layer !== undefined && floor === this.texture?.pixels) {
      decorate?.()
      this.slab ??= new PixelStage(stage.width, stage.height, stage.pixel)
      this.slab.beginFrom(stage)
      this.saved = { background, floor, layer }
      return true
    }
    return false
  }
}
