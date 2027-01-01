/** @file 可选的店主活动。未安装插件的游戏继续使用紧凑背包式商店。 */
import type { Game, GameScope, ActivityInput, Activity, Plugin } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { present } from '../activity.ts'
import { storeHit } from './layout.ts'
import type { StorefrontOptions } from './model.ts'
import { StoreSession } from './session.ts'
import { paintStore } from './view.ts'

function step(s: StoreSession, { dt, pressed, pointer, activity }: ActivityInput) {
  s.tick(dt)
  if (!activity.active || !pressed.size) return
  const ok = pressed.has('ok'),
    tap = ok && pointer ? storeHit(s.view, pointer) : undefined
  if (pressed.has('back') || tap === 'back' || tap === 'no') return s.back()
  if (ok && pointer && tap === undefined) return
  const move = pressed.has('up') ? -1 : pressed.has('down') ? 1 : 0
  const jump =
    pressed.has('left') || tap === 'previous' ? -1 : pressed.has('right') || tap === 'next' ? 1 : 0
  if (s.asking) {
    if (tap === 'yes') return s.choose()
    if (move || jump) {
      s.yes = !s.yes
      s.sound('move')
    } else if (ok) return s.yes ? s.choose() : s.back()
    return
  }
  if (s.mode !== 'list') {
    if (ok || pressed.has('menu')) s.more()
    return
  }
  if (pressed.has('menu') || tap === 'more') return s.more()
  const cursor = s.cursor
  if (typeof tap === 'number') {
    if (cursor.at(tap)) {
      s.focused()
      // 触屏也能先比较不同的装备和材料，不必通过取消确认来查看说明。
      if (cursor.row.confirm) return
    }
    if (activity.active) s.choose()
  } else if (move || jump) {
    if (cursor.move(move || jump, !move)) s.focused()
  } else if (ok) s.choose()
}

/** @brief 为已打开的商店叠加店主界面。活动跟随店铺关闭、切换场景或插件卸载自动释放。 */
export function storefront(g: Game, options: StorefrontOptions = {}, owner: GameScope = g.world.scene) {
  const id = g.world.shop
  if (!id || !g.shop) return
  let session: StoreSession
  return present(owner, {
    id: 'store/' + id,
    start(activity) {
      session = new StoreSession(g, id, options, activity)
    },
    step(input) {
      step(session, input)
    },
    draw(c) {
      const v = session.view
      const paint = () => paintStore(c, v, options)
      if (options.draw) synchronous(options.draw(c, v, paint))
      else paint()
    },
  })
}

/** @brief 为指定商店装配店主。进入商店、载入店内存档、运行中安装时均生效。 */
export function shopkeepers(
  shops: Readonly<Record<string, StorefrontOptions>>,
  id = 'ultra.shopkeepers',
): Plugin {
  return {
    id,
    api: 1,
    setup(api) {
      api.forRooms(({ world }, scope) => {
        let current: Activity | undefined
        const show = () => {
          const key = world.shop
          if (!key || !Object.hasOwn(shops, key) || (current && !current.scope.disposed)) return
          current = storefront(api.game, shops[key], scope)
        }
        scope.on('shop:open', show)
        show()
      })
    },
  }
}
