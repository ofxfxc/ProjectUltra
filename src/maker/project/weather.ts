/** @file 地图专用的环境调度。普通脚本、踏板、战斗或插件都能改变同一组条件。 */
import type { Plugin, World } from '../../engine/index.ts'
import { WeatherField, clearWeather } from '../../kit/index.ts'
import { arrangement } from './mix.ts'
import { styles } from '../../player/index.ts'
import { district, type Atlas } from './atlas.ts'
import { forecast, type Climate } from './climate.ts'
import { gateName } from './ground-story.ts'

const active = new WeakMap<World, WeatherField>()
export const weatherIn = (w: World) => active.get(w)

/** @brief 选曲只覆盖地图。战斗音乐、结算与商店仍分别选择，优先级较高的其他插件仍可接管。 */
export function weatherPlan(atlas: Atlas): Plugin {
  return {
    id: 'pier/climate',
    api: 1,
    setup(api) {
      api.forRooms(({ room, world }, scope) => {
        const rows = district(atlas, room.id)?.climate
        if (!rows?.length) return
        const field = new WeatherField(scope, {
          id: 'climate/' + room.id,
          active: (phase) => phase === 'world' || phase === 'dialogue' || phase === 'scene',
        })
        active.set(world, field)
        scope.own(() => {
          if (active.get(world) === field) active.delete(world)
        })
        const tracks = new Map(
          rows.flatMap((row) =>
            row.song === 'auto' ? [] : [[row, arrangement(row.song, row.mix)()] as const],
          ),
        )
        let tried: Climate | undefined, playing: Climate | undefined
        const update = (snap = false) => {
          const next = forecast(rows, (k) => world.has(gateName(k)))
          if (next === tried && !snap) return
          // 记录已评估的条件，避免把同一次遭否决的改变每帧重试。
          tried = next
          if (next === playing) return
          const duration = snap ? 0 : (next?.fade ?? playing?.fade ?? 0) / 1000
          if (field.change(next ?? clearWeather, duration)) playing = next
        }
        update(true)
        scope.on('script:after', () => update())
        scope.on('simulation:step', () => update(), { priority: 20 })
        scope.on('game:restore', () => update(true))
        styles.score.patch(
          scope,
          (base, { scene }) => {
            const song = playing && tracks.get(playing)
            return scene === 'world' && song ? { track: song } : base
          },
          -10,
        )
      })
    },
  }
}
