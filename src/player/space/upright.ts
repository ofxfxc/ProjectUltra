/** @file 面朝镜头的角色保留原来的像素大小，同时按经过脚底的竖直平面计算遮挡。 */
import { projectionLimit, type Projected, type CameraPose } from '../../engine/view/projection.ts'

/** @internal 倒数深度沿屏幕方向线性变化。纯俯视或镜头处在参考平面内时回退到锚点深度。 */
export function uprightDepth(
  p: Projected,
  { cx, cy, tilt, roll, perspective, zoom }: Readonly<CameraPose>,
) {
  const s = Math.sin(tilt),
    c = Math.cos(tilt)
  if (Math.abs(s) < 1e-5) return
  const u = Math.sin(roll),
    v = -Math.cos(roll)
  const h = u * (p.x - cx) + v * (p.y - cy)
  const distance = s * p.depth - (c * h) / p.scale
  const denom = s - distance * perspective
  if (Math.abs(denom) < 1e-5 || Math.sign(denom) !== Math.sign(s)) return
  const slope = c / denom
  return {
    x: u * slope,
    y: v * slope,
    ox: p.x,
    oy: p.y,
    near: perspective ? ((projectionLimit - 1) * zoom) / perspective : Infinity,
    far: perspective ? -zoom / perspective : -Infinity,
  }
}
