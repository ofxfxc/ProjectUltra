/** @file 一幕剧场与图集间的事件名称。新项目可以完全替换这些映射。 */
import type { Cue } from '../../player/index.ts'
import { channels, writes, type Channel, type Write } from './signals.ts'

export const mapTriggers = ['arrive', 'interact', 'talkStart', 'talkEnd', 'pickup', 'win'] as const
export const battleTriggers = [
  'start',
  'menu',
  'targetAttack',
  'targetAct',
  'targetSpare',
  'targetExit',
  'attack',
  'act',
  'magic',
  'defend',
  'item',
  'spare',
  'ready',
  'wave',
  'graze',
  'hit',
  'full',
  'round',
  'volley',
  'mateSpared',
  'mateDefeated',
  'matePacified',
  'mateFrozen',
] as const
export const motionSounds = [
  'bellLow',
  'bellHigh',
  'pulse',
  'railway',
  'door',
  'step',
  'jump',
  'chest',
  'save',
  'magic',
  'heal',
  'attack',
  'foeHit',
  'defend',
  'graze',
  'freeze',
  'spare',
  'equip',
  'notice',
  'projector',
  'chuckle',
  'shutter',
  'filmBreak',
] as const satisfies readonly Cue[]

/** @brief 保存的是稳定键。发行页不依赖编辑器词典。 */
export const switchSignal = (key: Channel, write: Write) => 'switch/' + key + '/' + write
export const soundSignal = (key: Cue) => 'sound/' + key

const wires = new Map(
  channels.flatMap((channel) =>
    writes.map((write) => [switchSignal(channel, write), { channel, write }] as const),
  ),
)
const sounds = new Map(motionSounds.map((k) => [soundSignal(k), k]))

/** @brief 只允许已知的声音和开关。其他输出仍能被作者的 user:pier.output 监听器接收。 */
export function effectOf(
  signal: string,
): { sound: Cue } | { channel: Channel; write: Write } | undefined {
  const sound = sounds.get(signal)
  if (sound) return { sound }
  const link = wires.get(signal)
  return link ? { ...link } : undefined
}
