/** @file 一个只依赖宿主公开接口的 TypeScript 扩展，打包后可以离线加载。 */
import type { Plugin } from 'project-ultra'
import type { PluginKit } from 'project-ultra/player'
import { installRecall } from './recall.ts'

const buoy = ['..#..', '.#.#.', '#...#', '.#.#.', '..#..']

/** @brief 调用方提供正在使用的画笔和图层，插件无需再打包一份引擎。 */
export default function recall({ layers, paint }: PluginKit): Plugin {
  return {
    id: 'example/recall',
    version: '1.0.0',
    api: 1,
    setup(api) {
      api.forArenas((arena, scope) => {
        const read = installRecall(arena, scope)
        layers.graze.wrap(scope, ({ c, arena: current }, next) => {
          const marker = read()
          if (current === arena && marker && arena.mode === 'free') {
            const dx = marker.x - current.x,
              dy = marker.y - current.y
            const d = Math.hypot(dx, dy)
            const color = marker.pulling ? '#ffe69d' : '#7af6fc'
            c.save()
            c.fillStyle = color
            c.globalAlpha = marker.pulling ? 0.74 : 0.45
            for (let k = 14; k < d - 7; k += 10) {
              c.fillRect(
                Math.round(current.x + (k * dx) / d),
                Math.round(current.y + (k * dy) / d),
                2,
                2,
              )
            }
            c.globalAlpha =
              marker.until - arena.time < 0.55 && !marker.pulling
                ? 0.62 + 0.3 * Math.sin(arena.time * 30)
                : 0.92
            paint.stamp(c, buoy, marker.x - 5, marker.y - 5, 2, color)
            c.restore()
          }
          next()
        })
      })
    },
  }
}
