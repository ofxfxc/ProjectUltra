/** @file 将数据里的挂件交给公共表现层。剧情判断由 World 提供，拐弯与队形直接读取当前角色。 */
import type { Direction, Plugin, World } from '../../engine/index.ts'
import { bindAttachment, layers, type WorldView } from '../../player/index.ts'
import { drawFixture } from '../../kit/index.ts'
import { districts, type Atlas } from './atlas.ts'
import { fixture } from './fixtures.ts'
import { fixturePose } from './receipt.ts'
import { pinned, type Pin } from './pin.ts'
import type { Piece } from './pieces.ts'

/** @brief 用表现时钟计算轻晃。重绘没有游戏逻辑和随机数副作用。 */
export function pinPose(pin: Pin, time: number, dir?: Direction) {
  const flip = pin.turn && dir === 'left',
    ratio = flip ? -1 : 1
  const bob = pin.bob ? Math.round(Math.sin((time * 2000 * Math.PI) / pin.period) * pin.bob) : 0
  return {
    dx: ratio * pin.dx,
    dy: pin.dy + bob,
    behind: pin.behind,
    angle: (pin.angle * ratio * Math.PI) / 180,
    flip,
  }
}
export function pinOwner(world: World, key: string) {
  if (key === 'leader') return world.hero
  if (key === 'ally') return world.followers[0]
  return world.npcs.find((n) => n.id === key)
}

/** @brief 使用与普通物件相同的贴图、标签和开关，但不添加第二个世界对象。 */
function adornment(p: Piece, world: World) {
  const npc = { ...fixture(p), x: 0, y: 0 }
  return {
    active: () => world.allows(npc),
    draw({ c, game, time }: WorldView) {
      layers.npc.draw(game.events, { c, game, time, npc }, () =>
        drawFixture(c, p.icon, 0, 0, time, fixturePose(world, npc)),
      )
    },
  }
}
export function attachments(d: Atlas): Plugin {
  const list = districts(d).flatMap(([room, page]) =>
    (page.pieces ?? []).flatMap((p) => {
      const pin = pinned(p)
      return pin ? [{ pin, p, room }] : []
    }),
  )
  return {
    id: 'pier/attachments',
    api: 1,
    setup(api) {
      api.forRooms(({ world, room }, scope) => {
        for (const { pin, p, room: from } of list) {
          if (!pin.across && from !== room.id) continue
          const prop = adornment(p, world)
          if (pin.to === 'leader' || pin.to === 'ally') {
            const who = pin.to === 'leader' ? 0 : 1
            bindAttachment(scope, 'walker', {
              locate: (v) =>
                v.index === who && prop.active() ? pinPose(pin, v.time, v.actor.dir) : undefined,
              draw: prop.draw,
            })
          } else {
            bindAttachment(scope, 'npc', {
              locate: ({ npc, time }) => {
                if (npc.id !== pin.to || !prop.active()) return
                return pinPose(pin, time, world.agent(npc.id)?.dir ?? npc.patrol?.facing)
              },
              draw: prop.draw,
            })
          }
        }
      })
    },
  }
}
