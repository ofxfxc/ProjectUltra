/** @file 第二章。所有事件由 Tiled 物件 ID 引用，玩家选项和台词均可在语言包里独立翻译。 */
import { importTiled, type Line, type Condition } from '../../engine/index.ts'
import platform from './station.json' with { type: 'json' }
import carriage from './coach.json' with { type: 'json' }

const loy = { speaker: '@hero.loy', voice: 0, portrait: '0' }
const fei = { speaker: '@hero.fei', voice: 1, portrait: '1' }
const miru = { speaker: '@hero.miru', voice: 2, portrait: '2' }
const master = { speaker: '@maestro.name', voice: 7, portrait: 'maestro', speed: 21 }
const frozen: Condition = { any: [{ flag: 'westIce' }, { flag: 'eastIce' }] }
const chorus: Condition = { all: [{ flag: 'joined.sniplet' }, { flag: 'joined.prismite' }] }

function patrol(side: 'east' | 'west'): Line[] {
  const west = side === 'west'
  return [
    {
      auto: true,
      text: '',
      encounter: west ? 'snip' : 'shift',
      set: side + 'Won',
      onFreeze: side + 'Ice',
      onPacify: side + 'Sleep',
      reward: { gold: west ? 18 : 33 },
    },
    { text: '@station.frozen', requires: side + 'Ice', ...miru },
    { text: '@station.nap', requires: side + 'Sleep', ...loy },
    {
      text: '@station.snips',
      requires: 'joined.sniplet',
      unless: 'snipInvite',
      set: 'snipInvite',
      portrait: 'sniplet',
      voice: 5,
    },
  ]
}

const events: Record<string, Line[]> = {
  arrival: [
    { text: '@station.train', scene: 'arrive', voice: 6, reward: { heal: true } },
    { text: '@station.sun', requires: 'sunrise', ...loy },
    { text: '@station.dark', requires: 'midnight', ...loy },
    { text: '@station.wings', requires: 'joined.prismite', ...miru },
    { text: '@station.tip', ...fei, set: 'arrived' },
  ],
  west: patrol('west'),
  east: patrol('east'),
  signalA: [
    { text: '@station.green', requires: 'boarding' },
    { text: '@station.toneA', requires: 'low', unless: 'boarding' },
    {
      text: '@station.a',
      unless: 'low',
      when: { not: { flag: 'boarding' } },
      choices: [
        { text: '@station.low', set: 'low', lines: [{ text: '@station.aOk', scene: 'low' }] },
        { text: '@station.high', add: { missed: 1 }, lines: [{ text: '@station.wrong' }] },
        { text: '@station.leave' },
      ],
    },
  ],
  signalB: [
    { text: '@station.green', requires: 'boarding' },
    {
      text: '@station.b',
      unless: 'boarding',
      choices: [
        {
          text: '@station.high',
          requires: 'low',
          set: 'boarding',
          lines: [{ text: '@station.bOk', scene: 'high' }],
        },
        {
          text: '@station.low',
          requires: 'low',
          clear: 'low',
          add: { missed: 1 },
          lines: [{ text: '@station.repeat' }],
        },
        { text: '@station.test', unless: 'low', lines: [{ text: '@station.first' }] },
        {
          text: '@station.ice',
          when: frozen,
          set: 'frost',
          lines: [{ text: '@station.snap', scene: 'crack', set: 'boarding', ...fei }],
        },
        { text: '@station.leave' },
      ],
    },
  ],
  gate: [
    { text: '@station.lock' },
    { text: '@station.clue', when: { variable: 'missed', min: 1 }, ...miru },
  ],
  rest: [
    {
      text: '@station.water',
      unless: 'drank',
      choices: [
        {
          text: '@station.drink',
          set: 'drank',
          reward: { heal: true },
          lines: [{ text: '@station.full' }],
        },
        { text: '@station.leave' },
      ],
    },
    { text: '@station.empty', requires: 'drank' },
  ],
  snipfriend: [
    {
      text: '@coach.staff',
      portrait: 'sniplet',
      voice: 5,
      unless: 'stamped',
      set: 'stamped',
      reward: { item: 0 },
    },
    { text: '@coach.staff2', portrait: 'sniplet', voice: 5, requires: 'stamped' },
  ],
  prismfriend: [{ text: '@coach.wings', portrait: 'guide', voice: 4 }],
  seat: [
    { text: '@coach.seatIce', requires: 'frost', ...loy },
    { text: '@coach.note', unless: 'frost' },
    {
      text: '@coach.encore',
      when: chorus,
      unless: 'encore',
      choices: [
        {
          text: '@coach.join',
          set: 'encore',
          reward: { heal: true },
          lines: [{ text: '@coach.chorus', scene: 'choir' }],
        },
        { text: '@station.leave' },
      ],
    },
  ],
  conductor: [
    { text: '@coach.open', scene: 'baton', ...master },
    { text: '@coach.offbeat', requires: 'frost', ...master },
    { text: '@coach.choir', requires: 'encore', ...master },
    { text: '@coach.lastCar', unless: 'frost', ...miru },
    {
      text: '@coach.baton',
      choices: [
        {
          text: '@coach.begin',
          encounter: 'maestro',
          set: 'overture',
          onDefeat: 'broken',
          onSpare: 'duet',
          onFreeze: 'lastIce',
          reward: { gold: 120 },
        },
        { text: '@coach.back' },
      ],
    },
    { text: '@coach.kind', requires: 'duet', ...master },
    { text: '@coach.shard', requires: 'broken', unless: 'lastIce', ...fei },
    { text: '@coach.cold', requires: 'lastIce', ...loy },
  ],
  last: [
    {
      text: '@coach.endIce',
      when: { all: [{ flag: 'frost' }, { flag: 'lastIce' }] },
      scene: 'snow',
      set: 'silentEnd',
    },
    {
      text: '@coach.endChoir',
      when: { all: [{ flag: 'encore' }, { flag: 'duet' }] },
      scene: 'choir',
      set: 'choirEnd',
    },
    { text: '@coach.endSoft', requires: 'duet', unless: 'choirEnd', scene: 'dawn' },
    { text: '@coach.endHard', requires: 'broken', unless: 'silentEnd', scene: 'railDark' },
    { text: '@coach.exit', set: 'depart' },
  ],
  curtain: [{ text: '@coach.return' }],
}

/** @brief 两张独立的 Tiled 地图。更换贴图或角色画笔不影响事件和碰撞。 */
export const station = importTiled(platform, { id: 'station', script: (id) => events[id] ?? [] })
export const coach = importTiled(carriage, { id: 'coach', script: (id) => events[id] ?? [] })
