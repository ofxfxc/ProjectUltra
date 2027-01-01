/** @file 房间揭幕动画。跟随地图逻辑时钟，离开、换档或返回标题后立即清除。 */
import { visualEffects } from '../../player/index.ts'
import type { Game, World } from '../../engine/index.ts'
import { text, glint, type Ink } from '../../kit/index.ts'
import type { Route } from './route.ts'

type Entry = { age: number; style: Route['effect'] }
const live = new WeakMap<World, Entry>()

/** @brief 旅行成功才启动。暂停或打开物品面板不会吃掉过场时间。 */
export function reveal(world: World, style: Route['effect']) {
  if (style === 'instant') return
  const entry = { age: 0, style }
  live.set(world, entry)
  const clear = () => {
    if (live.get(world) === entry) live.delete(world)
  }
  world.scene.own(clear)
  const stop = world.scene.on('world:step', ({ data }) => {
    entry.age += data.dt
    if (entry.age >= 1.6) {
      clear()
      stop()
    }
  })
}

/** @brief 只覆盖地图，保留对话、活动面板和插件自己的前景层。 */
export function drawReveal(c: Ink, g: Game) {
  const w = g.world
  const entry = live.get(w)
  if (!entry) return
  const { age, style } = entry
  const { reduceMotion, reduceFlashes } = visualEffects(g.events, 'world')
  const { hero } = w
  c.save()
  if (age < 0.36 && !reduceMotion && !reduceFlashes) {
    const t = age / 0.36
    c.fillStyle = '#080715'
    if (style === 'curtain') {
      const width = Math.ceil(384 * (1 - t * t * (3 - 2 * t)))
      c.fillRect(0, 0, width, 432)
      c.fillRect(768 - width, 0, width, 432)
      c.fillStyle = '#ffc05a'
      c.fillRect(width - 3, 0, 3, 432)
      c.fillRect(768 - width, 0, 3, 432)
    } else if (style === 'iris') {
      c.beginPath()
      c.rect(0, 0, 768, 432)
      const x = Math.round(hero.x),
        y = Math.round(hero.y) - 18
      const radius = Math.max(Math.hypot(Math.max(x, 768 - x), Math.max(y, 432 - y)), 1) * t * t
      c.moveTo(x + radius, y)
      c.arc(x, y, radius, 0, 2 * Math.PI)
      c.fill('evenodd')
    } else {
      c.globalAlpha = 1 - t
      c.fillRect(0, 0, 768, 432)
    }
  }
  if (age > 0.16) {
    const y = hero.y < 126 ? 375 : 39
    const name = g.i18n.t('map.' + w.room.id)
    c.globalAlpha = Math.max(0, Math.min(1, (age - 0.16) / 0.2, (1.6 - age) / 0.3))
    const half = Math.max(66, Math.min(276, Math.ceil(name.length * 11 + 30)))
    c.fillStyle = '#080715ec'
    c.fillRect(384 - half, y - 18, 2 * half, 36)
    for (const sign of [-1, 1]) glint(c, 384 + sign * (half - 12), y, 4, '#ffe394')
    text(c, name, 384, y, 21, '#fff3c4', 'center', 2 * half - 48)
  }
  c.restore()
}
