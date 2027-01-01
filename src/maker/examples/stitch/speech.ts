/** @file 头像、字音和对话位置只给初始值。任何一行都可在创作器中独立覆盖。 */
import type { Speech } from '../../project/speech.ts'
import type { Channel } from '../../project/signals.ts'
import type { Translation } from '../../project/schema.ts'
import type { PatchKey } from '../../project/ground.ts'
import { names } from './words.ts'
export const is = (key: PatchKey, off = false) => ({ key, off })
export const send = (channel: Channel, on = true) => ({
  channel,
  write: on ? ('on' as const) : ('off' as const),
})
const voice = {
  roan: { name: names.roan, voice: 3, face: 'hero', speed: 30 },
  tin: { name: names.tin, voice: 6, face: 'ally', speed: 35 },
  tuft: { name: names.tuft, voice: 2, face: 'portrait/prop-counter', speed: 27 },
  inch: { name: names.inch, voice: 7, face: 'portrait/prop-inch', speed: 24 },
  spool: { name: names.spool, voice: 1, speed: 28 },
  snips: { name: names.snips, voice: 5, speed: 37 },
  sign: { voice: 4, speed: 30 },
} as const
export function say(who: keyof typeof voice, text: Translation, more: Partial<Speech> = {}): Speech {
  const right = who === 'tin' || who === 'snips' || who === 'tuft'
  return {
    ...voice[who],
    text,
    ...more,
    panel: {
      dock: 'top',
      size: 22,
      nameSize: 19,
      choiceSize: 19,
      height: more.answers ? 192 : 152,
      portraitSide: right ? 'right' : 'left',
      portraitSize: 88,
      speakerColor: who === 'inch' ? '#98ffda' : right ? '#ffdd80' : '#ffb698',
      ...more.panel,
    },
  }
}
