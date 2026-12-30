/** @file 示例游戏的美术分派。引擎和默认播放器无需知道任何角色 ID。 */
import { mailKinds, paperBullet } from './tide/paper.ts'
import { drawPost, postalBubbles } from './tide/operators.ts'
import { callBullet, drawOperator, relayBubbles, relayKinds } from './relay/art.ts'
import type { Skin, Theme } from '../player/index.ts'
import { drawParty, envoyInks } from '../kit/party.ts'
import { drawEnemy } from '../kit/moth.ts'
import { drawMap, portrait } from './map.ts'
import { scene } from './scenes.ts'
import { drawMaestro } from './maestro.ts'
import { drawWarden } from './warden.ts'
import { drawSniplet, railwayBullet } from './railway/sniplet.ts'
import { anglerBullet, anglerKinds, drawAngler } from './angler/art.ts'

type Painter = Skin['drawEnemy']
const hurt = (state: string) => state === 'hurt' || state === 'frozen' || state === 'defeated'
const art = new Map<string, Painter>([
  ['relay', drawOperator],
  ['post', drawPost],
  [
    'angler',
    (c, i, x, y, t, _, battle, pose) => drawAngler(c, x, y, t, pose, battle.combat.enemies[i].stage),
  ],
  ['warden', (c, _i, x, y, t, mercy, _b, pose) => drawWarden(c, x, y, t, mercy, hurt(pose.state))],
  [
    'maestro',
    (c, _i, x, y, t, mercy, _b, pose) =>
      drawMaestro(c, x, y, t, mercy, hurt(pose.state), !!pose.talking, pose.tired),
  ],
  [
    'snip',
    (c, i, x, y, t, _m, _b, pose) => {
      c.save()
      c.translate(x, y)
      c.scale(3, 3)
      drawSniplet(
        c,
        t,
        {
          hurt: hurt(pose.state),
          tired: pose.tired,
          friendly: pose.mercy >= 100,
          speak: !!pose.talking,
        },
        i === 1,
      )
      c.restore()
    },
  ],
])

/** @brief 同一组主题可传给主页面、独立游戏和开发者预览。 */
export const theme: Theme = {
  bubbles: { ...relayBubbles, variants: { ...relayBubbles.variants, ...postalBubbles } },
  arena: {
    customKinds: ['ticket', 'seal', 'confetti', ...anglerKinds, ...relayKinds, ...mailKinds],
    drawBullet: (c, b) =>
      paperBullet(c, b) || callBullet(c, b) || anglerBullet(c, b) || railwayBullet(c, b),
  },
  drawEnemy(c, i, x, y, t, mercy, b, pose) {
    const painter = art.get(b.spec.art ?? '')
    if (painter) painter(c, i, x, y, t, mercy, b, pose)
    else drawEnemy(c, i, x, y, t, mercy, hurt(pose.state), pose.tired)
  },
  portrait,
  scene,
  drawParty,
  drawMap,
  worldMusic: (g) => (g.world.room.id === 'vault' ? 'quiet' : 'world'),
  colors: ['#42eaff', '#ff56b1', '#63f4a6'],
  extraColors: envoyInks,
}
