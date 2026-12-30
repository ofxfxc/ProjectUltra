/** @file 把任意绘制回调接到角色自身的绘制顺序里。每帧读取当前姿态，不生成第二个碰撞体或存档副本。 */
import type { Cancel, GameScope, Point } from '../engine/index.ts'
import { layers, type PaintLayer } from './layers.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import type { Ink } from './paint.ts'

/** @brief 地图人物、NPC、战斗队员及敌人。 */
export type AttachmentLayer = 'walker' | 'npc' | 'party' | 'enemy'
/** @brief 按绘制层推导当前帧的视图。挂件在同步回调中读取宿主、画布与姿态，离开回调后请勿留存。 */
export type AttachmentView<K extends AttachmentLayer> = Parameters<(typeof layers)[K]['draw']>[1]
/** @brief 原点默认是脚底，敌方原点在敌人中心。偏移与旋转跟随角色层的缩放、位移与透明度。 */
export interface AttachmentPose {
  dx?: number
  dy?: number
  /** @brief 旋转角，单位为弧度。 */
  angle?: number
  scale?: number
  flip?: boolean
  opacity?: number
  behind?: boolean
  /** @brief 默认就近取整。平滑移动时可关闭。 */
  snap?: boolean
}
/** @brief locate 可返回自定义字段供 draw 使用。返回空表示本帧隐藏。 */
export interface Attachment<K extends AttachmentLayer, P extends AttachmentPose = AttachmentPose> {
  locate: (view: Readonly<AttachmentView<K>>) => P | undefined
  draw: (view: Readonly<AttachmentView<K>>, pose: Readonly<P>) => void
  priority?: number
}

type AnchorView = { c: Ink; npc?: Point; actor?: Point; x?: number; y?: number }
function origin(layer: AttachmentLayer, v: Readonly<AnchorView>): Point {
  if (layer === 'npc' && v.npc) return v.npc
  if (layer === 'walker' && v.actor) return v.actor
  // 敌人所在画布已跟随受击、退场与队形做了平移和缩放。
  if (layer === 'enemy') return { x: 0, y: 0 }
  if (v.x !== undefined && v.y !== undefined) return { x: v.x, y: v.y }
  throw new TypeError('attachment.origin')
}
function paint(c: Ink, point: Point, pose: AttachmentPose, draw: () => void) {
  const { dx = 0, dy = 0, scale = 1, angle = 0, opacity = 1, snap = true } = pose
  if (![dx, dy, scale, angle, opacity].every(Number.isFinite) || scale < 0 || opacity < 0 || opacity > 1)
    throw new RangeError('attachment.transform')
  if (!opacity || !scale) return
  const x = point.x + dx,
    y = point.y + dy
  c.save()
  try {
    c.translate(snap ? Math.round(x) : x, snap ? Math.round(y) : y)
    if (angle) c.rotate(angle)
    if (scale !== 1 || pose.flip) c.scale(pose.flip ? -scale : scale, scale)
    if (opacity !== 1) c.globalAlpha *= opacity
    draw()
  } finally {
    c.restore()
  }
}

/**
 * @brief 绑定到一个表现层，可在角色前或后绘制。返回值或作用域结束时解除。
 * @details draw 的原点在偏移后的位置。重复使用同一角色层画装饰时跳过自身，避免递归。
 * 未命中条件时不分配画布状态，出错时沿用 PaintLayer 的诊断与回退。
 * @returns 主动解除绑定的函数。传入的作用域结束时也会自动解除。
 */
export function bindAttachment<K extends AttachmentLayer, P extends AttachmentPose = AttachmentPose>(
  scope: GameScope,
  layer: K,
  options: Attachment<K, P>,
): Cancel {
  const target = layers[layer] as PaintLayer<AttachmentView<K>>
  let drawing = false
  return target.wrap(
    scope,
    (view, next) => {
      if (drawing) return next()
      const pose = options.locate(view)
      synchronous(pose)
      if (!pose) return next()
      if (!pose.behind) next()
      drawing = true
      try {
        paint(view.c, origin(layer, view), pose, () => synchronous(options.draw(view, pose)))
      } finally {
        drawing = false
      }
      if (pose.behind) next()
    },
    options.priority ?? 20,
  )
}
