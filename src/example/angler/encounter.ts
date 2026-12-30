/** @file 钟底隐藏遭遇。追光、挡钩和避开渔线都可促成和平结局。 */
import { speakerVoice } from '../voices.ts'
import type { EncounterSpec, Line } from '../../engine/index.ts'
import { bloom, coils, haul } from './waves.ts'

export const angler: EncounterSpec = {
  art: 'angler',
  boss: true,
  flavor: '@angler.flavor',
  rules: { darkness: true, hitTP: 0 },
  retryAid: { after: 2, hint: '@angler.aid', minimumTP: 32, heal: true },
  enemies: [
    {
      id: 'angler',
      name: '@angler.name',
      hp: 292,
      defense: 5,
      tiredAt: 0.24,
      gates: [
        { hp: 206, mercy: 42 },
        { hp: 102, mercy: 78 },
      ],
      react: ({ element, power }) =>
        element === 'ice' ? { power: Math.ceil(power * 0.5), message: '@angler.ice' } : undefined,
      acts: [
        {
          name: '@angler.look',
          mercy: 6,
          hint: '@angler.lookHint',
          perform: (_, enemy) => ({
            message: ['@angler.read', '@angler.turn', '@angler.read2'][enemy.stage],
          }),
        },
        { name: '@angler.knock', mercy: 13, hint: '@angler.knockHint' },
        {
          name: '@angler.lure',
          mercy: 28,
          cost: 10,
          by: 'loy',
          helpers: ['fei'],
          hint: '@angler.lureHint',
        },
        {
          name: '@angler.chant',
          mercy: 46,
          cost: 16,
          helpers: 'all',
          hint: '@angler.chantHint',
          perform: () => ({ healParty: 10, message: '@angler.hum' }),
        },
      ],
    },
  ],
  waves: [bloom, coils, haul],
  waveNames: ['@angler.bloom', '@angler.coils', '@angler.haul'],
  strategy: ({ enemy, previous }) => {
    const wave = enemy.stage
    const text =
      enemy.stageTurns > 0
        ? '@angler.again'
        : wave === 0
          ? '@angler.first'
          : wave === 1
            ? '@angler.second'
            : previous?.counts.perfect
              ? '@angler.perfect'
              : '@angler.third'
    return {
      wave,
      lines: [{ text, voice: speakerVoice.angler, speed: 19 }],
      target: wave === 2 ? 'all' : 'rotate',
      respond: (_, n) => ({
        mercy: Math.min(20, n.pickup * 2 + n.perfect * 2 + n.guard),
        fatigue: n.perfect * 3 + n.purify,
      }),
    }
  },
}

/** @brief 在旧脚本末尾附加分支，保留之前的对话游标。 */
export const invitation: Line = {
  text: '@vault.listen',
  requires: 'rest',
  choices: [
    { text: '@angler.leave' },
    {
      text: '@angler.bait',
      unless: 'fished',
      lines: [
        { text: '@angler.bubble', speaker: '@hero.fei', portrait: '1', voice: 1 },
        {
          text: '@angler.call',
          speaker: '@angler.name',
          portrait: 'angler',
          voice: speakerVoice.angler,
          scene: 'undertow',
          encounter: 'angler',
          set: 'fished',
          onSpare: 'lantern',
          onDefeat: 'fishbone',
          onFreeze: 'icedLamp',
          reward: { gold: 45, gear: 4 },
        },
        {
          text: '@angler.spare',
          requires: 'lantern',
          portrait: 'angler',
          speaker: '@angler.name',
          voice: speakerVoice.angler,
        },
        { text: '@angler.break', requires: 'fishbone', unless: 'icedLamp' },
        { text: '@angler.cold', requires: 'icedLamp' },
        { text: '@angler.prize' },
      ],
    },
    {
      text: '@angler.peek',
      requires: 'fished',
      lines: [
        { text: '@angler.lit', requires: 'lantern' },
        { text: '@angler.lost', requires: 'fishbone' },
      ],
    },
  ],
}
