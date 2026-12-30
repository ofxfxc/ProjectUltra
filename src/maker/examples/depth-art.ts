/** @file 十三份原画的绑定表。地图、头像与战斗可以指定不同的别名、缩放和事件。 */
import type { ArtBook } from '../../author/index.ts'
import { cord, fold, clip } from '../art/depth/traces.ts'
import { ocean, tea, cup } from '../art/depth/counter.ts'
import { station } from '../art/depth/station.ts'
import { gallery } from '../art/depth/gallery.ts'
import { balloons } from '../art/depth/balloons.ts'
import { laundry } from '../art/depth/laundry.ts'
import { phone } from '../art/depth/phone.ts'
import { umbrella } from '../art/depth/umbrella.ts'
import { swift } from '../art/depth/swift.ts'
import type { Locale } from '../project/schema.ts'
import { labels } from './depth-lines.ts'
const sources = {
  station,
  gallery,
  balloons,
  laundry,
  phone,
  umbrella,
  swift,
  ocean,
  tea,
  cup,
  cord,
  fold,
  clip,
}
const library: Partial<Record<keyof typeof sources, ReturnType<typeof phone>>> = {}

/** @brief 图像不可变，重开或切换语言时可安全共用。事件游标按会话隔离。 */
export function depthArt(locale: Locale): ArtBook {
  const entries = Object.keys(sources) as (keyof typeof sources)[]
  return {
    format: 'ultra.art/1',
    sources: entries.map((id) => ({
      id,
      name: labels[id === 'umbrella' ? 'raincoat' : id][locale],
      asset: (library[id] ??= sources[id]()),
    })),
    bindings: {
      ...Object.fromEntries(
        ['station', 'gallery', 'balloons', 'laundry'].map((source) => [
          'npc/prop-' + source,
          { source, scale: 2 },
        ]),
      ),
      'npc/prop-cord': { source: 'cord', scale: 1 },
      'npc/prop-tea': { source: 'tea', scale: 1 },
      'npc/prop-tea-prize': { source: 'cup', scale: 1 },
      'npc/prop-weight': { source: 'ocean', scale: 1 },
      'npc/prop-peg': { source: 'clip', scale: 1 },
      'npc/prop-fold': { source: 'fold', scale: 1 },
      'npc/prop-phone': {
        source: 'phone',
        scale: 1,
        routes: [
          {
            input: 'interact',
            clip: 'lift',
            outputs: [
              { cue: 'click', signal: 'sound/railway' },
              { cue: 'beep', signal: 'sound/bellHigh' },
            ],
          },
        ],
      },
      'portrait/prop-phone': { source: 'phone', scale: 0 },
      'npc/prop-swift': {
        source: 'swift',
        scale: 1,
        routes: [{ input: 'interact', clip: 'tilt', until: 'talkEnd' }],
      },
      'npc/prop-perch': { source: 'swift', scale: 1, aliases: { idle: 'ready' } },
      'portrait/prop-perch': { source: 'swift', scale: 0 },
      'portrait/prop-swift': { source: 'swift', scale: 0 },
      'enemy/enemy-0': {
        source: 'swift',
        scale: 2,
        routes: [
          { input: 'targetAct', clip: 'tilt', until: 'targetExit' },
          { input: 'act', clip: 'bow', outputs: [{ cue: 'chime', signal: 'sound/bellHigh' }] },
          { input: 'volley', clip: 'volley' },
        ],
      },
      'npc/prop-carry': { source: 'umbrella', scale: 1 },
      'npc/prop-red': {
        source: 'umbrella',
        scale: 1,
        routes: [
          { input: 'switch/E/on', clip: 'unfold', outputs: [{ cue: 'snap', signal: 'sound/bellLow' }] },
        ],
      },
      'portrait/prop-red': { source: 'umbrella', scale: 0 },
    },
  }
}
