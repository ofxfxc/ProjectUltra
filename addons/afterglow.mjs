/** @file 独立 ESM 示例。按菜单焦点和实际命中时标触发短暂星屑，卸载后撤回画笔与粒子。 */
/** @param {import('project-ultra/player').PluginKit} kit */
export default function afterglow({ engine, layers, drawParticles }) {
  return {
    id: 'ultra/afterglow',
    version: '1.0.0',
    api: 1,
    setup(api) {
      api.forBattles((battle, scope) => {
        const stars = new engine.Particles(scope, { name: 'afterglow', seed: 718, capacity: 72 })
        const scatter = (x, y, n, color) =>
          stars.burst(n, (_, r) => {
            const angle = r.roll() * Math.PI * 2,
              speed = 26 + r.roll() * 78
            return {
              x,
              y,
              dx: Math.cos(angle) * speed,
              dy: Math.sin(angle) * speed - 43,
              ay: 186,
              size: 2 + Math.floor(r.roll() * 3),
              color,
              kind: r.chance(0.3) ? 'star' : 'point',
              lifetime: 0.22 + r.roll() * 0.36,
            }
          })
        scope.on('menu:focus', ({ data }) => {
          if (data.battle !== battle) return
          const button = battle.buttons.find((row) => row.index === data.index)
          if (!button) return
          scatter(button.x + button.w / 2, button.y, 8, '#ffdf79')
        })
        const marked = new Set()
        scope.on('action:cue', ({ data }) => {
          if (data.battle !== battle || data.moment !== 'impact') return
          for (const hit of data.result.changes) {
            if (hit.side === 'enemy') marked.add(hit.target)
          }
        })
        // 把发射时刻和实际绘图位置分离。位置只读缓存，不在重绘时生成粒子。
        const anchors = new Map()
        layers.enemy.wrap(scope, ({ battle: b, index, x, y }, next) => {
          if (b === battle) anchors.set(index, { x, y })
          next()
        })
        scope.on('battle:step', ({ data }) => {
          if (data.battle !== battle) return
          for (const i of marked) {
            const at = anchors.get(i)
            if (at) scatter(at.x, at.y, 18, '#74edff')
          }
          marked.clear()
        })
        layers.battle.wrap(scope, ({ c, battle: b }, next) => {
          next()
          if (b === battle) drawParticles(c, stars)
        })
      })
    },
  }
}
