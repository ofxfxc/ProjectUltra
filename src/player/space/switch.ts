/** @file 可撤销的视角切换器。屏幕点选、提示避让和自定义绘制使用同一份布局。 */
import type { Game, Point, Projection, Rect, WorldCamera } from '../../engine/index.ts'
import { layers } from '../layers.ts'
import { styles } from '../styles.ts'
import { text, type Ink } from '../paint.ts'

/** @brief 换机位按钮的屏幕范围与配色。隐藏后不再接收点击。 */
export interface ViewSwitchStyle extends Rect {
  hidden?: boolean
  accent?: string
  border?: string
  fill?: string
}
/** @brief 当前房间相机及可轮换的机位。index 从 0 开始，不在候选中时为 -1。 */
export interface ViewSwitchContext {
  game: Game
  view: WorldCamera
  keys: readonly string[]
  index: number
}
/** @brief 样式插件处理后的按钮，绘制与触摸命中共用同一矩形。 */
export interface ViewSwitch extends ViewSwitchContext {
  style: ViewSwitchStyle
}
/** @brief 提交给换机位按钮画笔的布局、画布与当前投影。 */
export interface ViewSwitchPanel extends ViewSwitch {
  c: Ink
  camera: Projection
}

/** @brief 解析地图上的换机位按钮。对白、商店、战斗或不足两个候选时不显示。 */
export function viewSwitch(game: Game, view: WorldCamera): ViewSwitch | undefined {
  if (view.scope.disposed || game.world.dialogue || game.shop || game.battle) return
  const keys = view.director.choices
  if (keys.length < 2) return
  const ctx = { game, view, keys, index: keys.indexOf(view.director.current) }
  const style = styles.viewSwitch.resolve(game.events, { x: 624, y: 12, w: 132, h: 40 }, ctx)
  return style.hidden ? undefined : { ...ctx, style }
}
/** @brief 左半边切到上一个镜头，右半边前进。 */
export function switchHit(button: ViewSwitch | undefined, p: Point): 1 | -1 | undefined {
  if (!button) return
  const { x, y, w, h } = button.style
  if (p.x < x || p.y < y || p.x >= x + w || p.y >= y + h) return
  return p.x < x + w / 2 ? -1 : 1
}
function path(c: Ink, color: string, points: Point[]) {
  c.beginPath()
  c.fillStyle = color
  points.forEach((p, i) =>
    i ? c.lineTo(Math.round(p.x), Math.round(p.y)) : c.moveTo(Math.round(p.x), Math.round(p.y)),
  )
  c.closePath()
  c.fill()
}

/** @brief 中间图标直接投影一个小平面。旋转和过渡可以从控制器上读出。 */
export function paintViewSwitch({ c, camera, keys, index, style }: ViewSwitchPanel) {
  const { x, y, w, h, accent = '#ffd974', fill = '#08061c', border = '#e7e7ff' } = style
  c.save()
  try {
    c.translate(Math.round(x), Math.round(y))
    c.scale(w / 132, h / 40)
    c.globalAlpha *= 0.94
    function frame(color: string, d: number) {
      c.fillStyle = color
      c.fillRect(5, d, 122, 40 - 2 * d)
      c.fillRect(d, 5, 132 - 2 * d, 30)
      c.fillRect(2 + d, 2 + d, 128 - 2 * d, 36 - 2 * d)
    }
    frame(border, 0)
    frame(fill, 2)
    c.fillStyle = accent
    for (let j = 0; j < 5; j++)
      for (const side of [-1, 1]) {
        const sx = side > 0 ? 121 - j * 2 : 9 + j * 2
        c.fillRect(sx, 18 - j * 2, 2, j * 4 + 4)
      }
    const { x: a, y: b, z } = camera.pose
    const flat = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([u, v]) => camera.project({ x: a + u * 10, y: b + v * 9, z }))
    const poly = flat
      .map(
        (p) =>
          p && { x: 43 + (p.x - camera.pose.cx) / p.scale, y: 19 + (p.y - camera.pose.cy) / p.scale },
      )
      .filter((p): p is Point => !!p)
    if (poly.length === 4) {
      path(
        c,
        '#7c65bc',
        poly.map((p) => ({ ...p, y: p.y + 4 })),
      )
      path(c, accent, poly)
      path(
        c,
        fill,
        poly.map((p) => ({ x: 43 + (p.x - 43) * 0.76, y: 19 + (p.y - 19) * 0.76 })),
      )
      path(c, border, [poly[0], poly[1], { x: 43, y: 19 }])
    }
    text(
      c,
      (index < 0 ? '·' : String(index + 1)) + ' / ' + keys.length,
      85,
      20,
      17,
      border,
      'center',
      49,
    )
  } finally {
    c.restore()
  }
}

/** @brief 画到 HUD，插件可用 layers.viewSwitch 按视口替换整个控件。 */
export function drawViewSwitch(c: Ink, button: ViewSwitch | undefined, camera: Projection) {
  if (!button) return
  const value = { ...button, c, camera }
  layers.viewSwitch.draw(button.game.events, value, () => paintViewSwitch(value))
}
