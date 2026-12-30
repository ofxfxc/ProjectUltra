/** @file 导出可以阅读和编辑的独立事件计数器。只写入经过校验的事件标识。 */

/** @brief 用内置事件名生成插件。监听、绘图和清理由运行时提供。 */
export function counterPlugin(key: string) {
  if (!/^[a-z]+:[a-zA-Z]+$/.test(key)) throw new TypeError('Invalid event name')
  return `/** @file ProjectUltra • ${key} */
/** @param {import('project-ultra/player').PluginKit} kit */
export default function counter({ layers, engine }) {
  return {
    id: 'counter/${key.replace(':', '-')}',
    api: 1,
    setup(api) {
      let count = 0
      let until = 0

      api.on('${key}', event => {
        count++
        until = event.time + 1.5
      })

      function paint({ c }, next) {
        next()
        if (!count || api.events.clock.time >= until) return
        if (api.game.role === 'practice') c.translate(0, -engine.practiceTop)
        const label = '${key}  ' + count
        c.font = 'bold 13px monospace'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        const half = Math.ceil(c.measureText(label).width / 2) + 10
        c.fillStyle = '#0a0b19e6'
        c.fillRect(384 - half, 5, half * 2, 22)
        c.fillStyle = '#81f5da'
        c.fillText(label, 384, 16)
      }
      layers.world.wrap(api, paint)
      layers.battle.wrap(api, paint)
      if (api.game.role === 'practice') layers.arena.wrap(api, paint)
    },
  }
}
`
}
