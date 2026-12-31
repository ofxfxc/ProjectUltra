/** @file 从编队配置生成画笔。布景重绘不写战斗状态，也不推进任何事件游标。 */
import type { GameScope, Encounter } from '../../engine/index.ts'
import { drawBackdrop, layers } from '../../player/index.ts'
import type { Draft } from './draft.ts'
import { layerStyle, type SceneLayer } from './backdrop.ts'
import { fits } from './conditions.ts'

export function visibleWhen(l: SceneLayer, b: Encounter) {
  return (l.during === 'always' || l.during === b.stage) && fits(l, b)
}
/** @brief 素材引用只在载入时解析。保留默认背景画笔供其他插件在布景前后组合。 */
export function scenePainter(d: Draft) {
  const scenes = new Map(
    (d.lineups ?? []).flatMap((g) => {
      if (!g.backdrop) return []
      const rows = g.backdrop.layers.flatMap((layer) => {
        const asset = d.art?.sources.find((s) => s.id === layer.source)?.asset
        if (!asset) return []
        return [{ asset, layer, on: layerStyle(layer, true), off: layerStyle(layer, false) }]
      })
      return [[g.id, { rows, grid: g.backdrop.grid }] as const]
    }),
  )
  if (!scenes.size) return
  return (scope: GameScope) =>
    layers.background.wrap(
      scope,
      (view, next) => {
        const { battle, c, time } = view,
          scene = scenes.get(battle.id)
        if (!scene) return next()
        if (scene.grid === 'under') next()
        for (const { asset, layer, on, off } of scene.rows) {
          const style = visibleWhen(layer, battle) ? on : off
          const paint = () => {
            if (style.opacity) drawBackdrop(c, asset, style, time)
          }
          if (layers.backdrop.active(battle.events))
            layers.backdrop.draw(
              battle.events,
              { ...view, asset, id: layer.id, source: layer.source, style },
              paint,
            )
          else paint()
        }
        if (scene.grid === 'over') next()
      },
      -10,
    )
}
