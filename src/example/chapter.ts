import { importTiled, type EncounterSpec, type Line } from '../engine/index.ts'
import { invitation } from './angler/encounter.ts'
import data from './vault.json' with { type: 'json' }
import { chimes, pendulum, hurdles, fan } from './waves.ts'

/** @brief 通过节奏与勇气解开的时钟。对话直接由 Tiled 物件的脚本名寻址。 */
const lines: Record<string, Line[]> = {
  echo: [
    { text: '@vault.echo', speaker: '@hero.miru', voice: 2, portrait: '2' },
    {
      text: '@vault.steps',
      speaker: '@hero.loy',
      portrait: '0',
      set: 'heard',
    },
  ],
  bell: [
    {
      text: '@vault.drip',
      unless: 'rest',
      choices: [
        {
          text: '@vault.catch',
          set: 'rest',
          reward: { heal: true },
          lines: [{ text: '@vault.heal' }],
        },
        { text: '@vault.stay' },
      ],
    },
    invitation,
  ],
  guardian: [
    {
      scene: 'strike',
      text: '@vault.stop',
      portrait: 'warden',
      voice: 3,
      speed: 19,
    },
    { text: '@vault.return', speaker: '@hero.fei', voice: 1, portrait: '1' },
    {
      text: '@vault.turn',
      choices: [
        {
          text: '@vault.fight',
          encounter: 'warden',
          set: 'finale',
          onSpare: 'sunrise',
          onDefeat: 'midnight',
          reward: { gold: 100 },
          add: { bells: 1 },
        },
        { text: '@vault.back' },
      ],
    },
    {
      requires: 'sunrise',
      speaker: '@warden.name',
      portrait: 'warden',
      voice: 3,
      text: '@vault.lock',
    },
    {
      requires: 'sunrise',
      speaker: '@hero.miru',
      portrait: '2',
      voice: 2,
      text: '@vault.dawn',
    },
    {
      requires: 'midnight',
      speaker: '@hero.fei',
      portrait: '1',
      voice: 1,
      text: '@vault.dark',
    },
    {
      requires: 'finale',
      speaker: '@vault.epilogue',
      text: '@vault.reward',
    },
  ],
  end: [
    {
      requires: 'sunrise',
      scene: 'sunrise',
      speaker: '@end.morning',
      text: '@end.sun',
      set: 'credits',
    },
    {
      requires: 'midnight',
      scene: 'midnight',
      speaker: '@end.evening',
      text: '@end.dark',
      set: 'credits',
    },
  ],
}

/** @brief 可直接用 Tiled 编辑的第三张地图。 */
export const vault = importTiled(data, { id: 'vault', script: (key) => lines[key] ?? [] })

const volley = { commands: Array.from({ length: 3 }, () => ({ kind: 'attack' as const, target: 0 })) }

/** @brief 示例首领，先倾听再回应可更快结束战斗。 */
export const warden: EncounterSpec = {
  boss: true,
  art: 'warden',
  flavor: '@warden.flavor',
  tp: 16,
  defeatLines: ['@warden.loss1', '@warden.loss2'],
  retryAid: { after: 2, hint: '@warden.aid', minimumTP: 45, heal: true },
  enemies: [
    {
      name: '@warden.name',
      hp: 286,
      tiredAt: false,
      acts: [
        { name: '@warden.listen', mercy: 20, hint: '@warden.listenHint' },
        {
          name: '@warden.reply',
          mercy: 5,
          hint: '@warden.replyHint',
          perform: (_, e) => (e.mercy >= 20 ? { mercy: 35 } : { message: '@warden.soft' }),
        },
        {
          name: '@warden.study',
          mercy: 0,
          hint: '@warden.state',
          perform: (_, e) => ({ message: { key: 'warden.hp', values: { hp: e.hp } } }),
        },
      ],
    },
  ],
  waves: [pendulum, chimes, hurdles, fan],
  waveNames: ['@wave.pendulum', '@wave.chimes', '@wave.hurdles', '@wave.fan'],
  scenarios: [
    {
      name: '@scenario.urgent',
      // 前两轮三人合攻，防御两轮后第五轮再次使出钟摆，此时已低于半血。
      turns: [volley, volley, {}, {}, {}],
    },
  ],
}
