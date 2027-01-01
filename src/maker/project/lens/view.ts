/** @file 房间里的远景、地面、墙面和角色分层。表现层只读游戏状态。 */
import type { Game, Projection } from '../../../engine/index.ts'
import { drawViewSwitch, layers, viewSwitch } from '../../../player/index.ts'
import { drawPrompt, ProjectedField, type Cast, type GardenTile, type Ink } from '../../../kit/index.ts'
import { mapStamp, focusCostume } from '../costumes.ts'
import { drawReceipts } from '../receipt.ts'
import type { RoomLens } from './binding.ts'
import { buildRelief, groundStamp, cutFloor } from './relief.ts'

function horizon(c: Ink, eye: Projection, time: number, { plan }: RoomLens) {
  const g = c.createLinearGradient(0, 0, 0, 432)
  g.addColorStop(0, plan.sky)
  g.addColorStop(0.47, plan.horizon)
  g.addColorStop(1, plan.sky)
  c.fillStyle = g
  c.fillRect(0, 0, 768, 432)
  const shift = Math.round(eye.pose.yaw * 112 + eye.pose.x * 0.032)
  c.save()
  for (let j = 0; j < 112; j++) {
    const k = ((j * 37 + 811) * (j * 53 + 307)) % 11003
    const x = ((k - shift + 1000) % 818) - 24
    const y = (k * 27 + Math.floor(k / 9) * 71) % 432
    c.fillStyle = j % 5 ? '#ffeec9' : '#96ecff'
    c.globalAlpha = 0.42 + 0.36 * Math.sin(time * (0.75 + 0.04 * (j % 7)) + k)
    if (j % 17 === 0) {
      c.fillRect(x - 3, y, 7, 1)
      c.fillRect(x, y - 3, 1, 7)
    } else c.fillRect(x, y, j % 3 ? 2 : 1, j % 3 ? 2 : 1)
  }
  c.restore()
}

/** @brief 场景和物件提示使用同一屏幕快照，遮挡与拾取由同一深度缓冲结算。 */
export function paintField(
  c: Ink,
  game: Game,
  time: number,
  state: RoomLens,
  terrain: (ctx: Ink, cutout?: readonly GardenTile[]) => void,
  cast: Cast,
  hidePrompt: boolean,
  overlay?: (c: Ink) => void,
) {
  const { view, plan } = state
  const camera = view.director.rig.projection()
  const shared = { game, time, camera, view }
  const field = (state.field ??= new ProjectedField(768, 432, plan.pixel))
  layers.horizon.draw(game.events, { c, ...shared }, () => horizon(c, camera, time, state))
  // 本地图的水面与灯光以像素动画帧率采样，图块版本变化即时刷新。插件仍可每帧绘制。
  const grid = game.world.tiles
  const custom = layers.terrain.active(game.events)
  const sample = custom ? undefined : groundStamp(plan, grid, time)
  const relief = layers.relief.active(game.events)
  field.draw(c, game, time, camera, {
    terrainKey: sample,
    cacheGroundFrames: sample !== undefined && !relief,
    stampKey: mapStamp,
    buildKey: relief ? undefined : JSON.stringify([plan.relief, plan.thickness]),
    terrain: (ctx) =>
      layers.terrain.draw(game.events, { c: ctx, ...shared }, () => {
        // 自定义图层可能改变画布变换或裁切方式，保留它原有的完整地表。
        terrain(ctx, custom ? undefined : plan.cutout)
        cutFloor(ctx, plan, grid)
      }),
    build: (stage, floor) =>
      layers.relief.draw(game.events, { c, ...shared, stage, floor }, () =>
        buildRelief(stage, floor, plan, game.world),
      ),
    cast,
    appearance: state.appearance,
  })
  state.last = camera
  const project = state.anchors(camera)
  drawReceipts(c, game.world, project)
  overlay?.(c)
  state.button = plan.controls && !hidePrompt ? viewSwitch(game, view) : undefined
  state.prompt = hidePrompt
    ? undefined
    : drawPrompt(c, game, {
        project,
        fit: 'visible',
        costume: (npc) => focusCostume(game, npc, time),
        visible: (npc) => field.visibleBounds(npc.id),
        avoid: state.button ? [state.button.style] : [],
      })
  drawViewSwitch(c, state.button, camera)
}
