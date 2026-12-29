import { importTiled, type EncounterSpec, type Line } from '../engine/index.ts'
import data from './vault.json' with { type: 'json' }
import { chimes, pendulum, hurdles, fan } from './waves.ts'

/** @brief 通过节奏与勇气解开的时钟。对话直接由 Tiled 物件的脚本名寻址。 */
const lines: Record<string, Line[]> = {
  echo: [
    { text: '脚步声停了。{wait:0.36}可是，前面还有人在走。', speaker: '米露', voice: 2, portrait: '2' },
    {
      text: '这座塔把我们明天的脚步，{wait:0.2}借到了今天。',
      speaker: '洛伊',
      portrait: '0',
      set: 'heard',
    },
  ],
  bell: [
    {
      text: '残存的时间像雨水，从表盘上滴下来。',
      unless: 'rest',
      choices: [
        {
          text: '接住一滴',
          set: 'rest',
          reward: { heal: true },
          lines: [{ text: '全员恢复了 HP。钟声响了一次。' }],
        },
        { text: '留在这里' },
      ],
    },
    { text: '刻字写着：「先听见，才能回答。」', requires: 'rest' },
  ],
  guardian: [
    {
      scene: 'strike',
      text: '别再往前了。{wait:0.4}你们的明天，已经走完了。',
      portrait: 'warden',
      voice: 3,
      speed: 19,
    },
    { text: '那就把借来的时间还给大家。', speaker: '绯', voice: 1, portrait: '1' },
    {
      text: '分针反转。{color:#ffbd50}最后一刻{reset}悬在头顶。',
      choices: [
        {
          text: '迎战',
          encounter: 'warden',
          set: 'finale',
          onSpare: 'sunrise',
          onDefeat: 'midnight',
          reward: { gold: 100 },
          add: { bells: 1 },
        },
        { text: '先回去准备' },
      ],
    },
    {
      requires: 'sunrise',
      speaker: '守夜人',
      portrait: 'warden',
      voice: 3,
      text: '我以为只有把时间锁起来，才能留住这个夜晚。',
    },
    {
      requires: 'sunrise',
      speaker: '米露',
      portrait: '2',
      voice: 2,
      text: '可你听，{wait:0.35}每盏灯都在等天亮。',
    },
    {
      requires: 'midnight',
      speaker: '绯',
      portrait: '1',
      voice: 1,
      text: '钟碎了。可为什么，{wait:0.35}所有的灯都熄了？',
    },
    {
      requires: 'finale',
      speaker: '尾声',
      text: '你得到了 100 G。{wait:0.3}走近塔尽头的星光，看看最后一刻。',
    },
  ],
  end: [
    {
      requires: 'sunrise',
      scene: 'sunrise',
      speaker: '结局 · 晨潮',
      text: '清晨六点，第一班渡轮在码头靠岸。\n守夜人买了三张去远方的票。',
      set: 'credits',
    },
    {
      requires: 'midnight',
      scene: 'midnight',
      speaker: '结局 · 长夜',
      text: '没有了钟声，海风终于自由。\n从此，码头再没有人记得日期。',
      set: 'credits',
    },
  ],
}

/** @brief 可直接用 Tiled 编辑的第三张地图。 */
export const vault = importTiled(data, { id: 'vault', script: (key) => lines[key] ?? [] })

/** @brief 示例首领，先倾听再回应可更快结束战斗。 */
export const warden: EncounterSpec = {
  boss: true,
  art: 'warden',
  flavor: '守夜人把最后一刻藏进了钟摆里。',
  tp: 16,
  enemies: [
    {
      name: '守夜人',
      hp: 286,
      acts: [
        { name: '倾听', mercy: 20, hint: '听清钟声，饶恕 +20%' },
        {
          name: '回应',
          mercy: 5,
          hint: '听清钟声后回应，饶恕 +35%',
          perform: (_, e) =>
            e.mercy >= 20 ? { mercy: 35 } : { message: '声音太小了。先倾听它的节奏。' },
        },
        {
          name: '检查',
          mercy: 0,
          hint: '观察守夜人的状态',
          perform: (_, e) => ({ message: '钟芯剩余 ' + e.hp + ' HP。防御能积攒施法所需的 TP。' }),
        },
      ],
    },
  ],
  waves: [pendulum, chimes, hurdles, fan],
}
