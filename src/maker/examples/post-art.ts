/** @file 所有演出都保存成普通的标签和连接。运行时不读取示例代码。 */
import type { ArtBook, ArtRoute } from '../../author/index.ts'
import { sample } from '../art/sample.ts'
import { retime } from '../art/timing.ts'
import { box } from '../art/post/letter.ts'
import { office } from '../art/post/office.ts'
import { bicycle } from '../art/post/cycle.ts'
import type { Locale } from '../project/draft.ts'
import { postText as text } from './post-lines.ts'

const play = (input: string, clip: string, cue: string, ...outputs: string[]): ArtRoute => ({
  input,
  clip,
  outputs: outputs.map((signal) => ({ cue, signal })),
})

/** @brief F 记下是否看清信封。仅仅打开攻击菜单会先举信，角标出现后才收到地址。 */
export function postArt(locale: Locale): ArtBook {
  let iris = retime(sample(), 'guard', 2, { cue: 'address', ms: 270 })
  iris = retime(iris, 'cast', 4, { cue: 'unfold' })
  iris = retime(iris, 'victory', 3, { cue: 'sign' })
  const bike = retime(bicycle(), 'ring', 2, { cue: 'ding' })
  const mailbox = { source: 'box', scale: 1 }
  return {
    format: 'ultra.art/1',
    sources: [
      { id: 'iris', name: text.courier[locale], asset: iris },
      { id: 'station', name: text.station[locale], asset: office() },
      { id: 'bike', name: text.bike[locale], asset: bike },
      { id: 'box', name: text.box[locale], asset: box() },
    ],
    bindings: {
      'npc/guide': {
        source: 'iris',
        scale: 1,
        dy: 2,
        aliases: { greet: 'victory' },
        routes: [play('arrive', 'cast', 'unfold', 'sound/bellLow', 'switch/A/on')],
      },
      'portrait/guide': { source: 'iris', scale: 2, dy: 8 },
      'enemy/enemy-0': {
        source: 'iris',
        scale: 3,
        routes: [
          {
            ...play('targetAttack', 'guard', 'address', 'sound/bellHigh', 'switch/F/on'),
            until: 'targetExit',
          },
          play('act', 'victory', 'sign', 'sound/equip'),
        ],
      },
      'npc/prop-station': { source: 'station', scale: 2 },
      'npc/prop-bike': {
        source: 'bike',
        scale: 1,
        routes: [play('interact', 'ring', 'ding', 'sound/bellHigh', 'switch/B/on')],
      },
      'npc/prop-letter': { ...mailbox },
      'npc/prop-empty': { ...mailbox },
    },
  }
}
