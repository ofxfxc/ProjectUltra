/** @file 折潮岬。开场控制交给玩家，信件从灯塔投下，来路和归路都不强制战斗。 */
import { speakerVoice } from '../voices.ts'
import type { NPC, Prefabs, Room } from '../../engine/index.ts'
import { foot, landings, seal, stepPlate, steps } from './layout.ts'

export const address = { x: steps[2].x + 18, y: steps[2].y - 3 }

/** @brief 只有侧视时能从折起的纸页上取信。隐藏只是暂时离开可交互集合。 */
export const tideObjects: Prefabs = {
  postmark: {
    name: '@tide.remnant',
    tags: ['postal', 'found'],
    passable: true,
    interaction: { reach: 49 },
    lines: [
      { speaker: '', text: '@tide.coldStamp', requires: 'tide.return.frozen' },
      { speaker: '', text: '@tide.crackedStamp', requires: 'tide.return.defeated' },
      { speaker: '', text: '@tide.napping', requires: 'tide.return.pacified' },
      { speaker: '', text: '@tide.cleanStamp', requires: 'tide.return.spared' },
    ],
  },
  stamped: {
    name: '@tide.letter',
    tags: ['post', 'sealed'],
    requires: 'tide.side',
    passable: true,
    interaction: { enabled: true, priority: 4, reach: 40 },
    touch: 36,
    lines: [],
  },
}

/** @brief 码头侧的接驳点。把往返航线写进对话，在选择结束后才卸载当前场景。 */
export const sailboard: NPC = {
  id: 'sailboard',
  name: '@tide.sign',
  x: 644,
  y: 351,
  passable: true,
  interaction: { reach: 51, promptY: -86 },
  lines: [
    {
      speaker: '',
      text: '@tide.crossing',
      choices: [{ text: '@tide.ride', set: 'tide.sail' }, { text: '@tide.wait' }],
    },
  ],
}

const bell: NPC = {
  id: 'bell',
  name: '@tide.bell',
  ...stepPlate,
  passable: true,
  interaction: { enabled: true, reach: 44 },
  lines: [],
}
const save: NPC = {
  id: 'tide-star',
  name: '@tide.star',
  x: landings.star.x,
  y: landings.star.y - 3,
  passable: true,
  interaction: { enabled: true, reach: 53 },
  lines: [],
}
const slip: NPC = {
  id: 'boat',
  name: '@tide.boat',
  x: 53,
  y: foot,
  passable: true,
  interaction: { reach: 39 },
  lines: [
    {
      speaker: '',
      text: '@tide.leave',
      choices: [{ text: '@tide.ride', set: 'tide.leave' }, { text: '@tide.wait' }],
    },
  ],
}
const messenger = { speaker: '@tide.gull', portrait: 'paper', voice: speakerVoice.paper }
const gull: NPC = {
  id: 'gull',
  name: '@tide.gull',
  x: 354,
  y: 253,
  passable: true,
  patrol: { facing: 'left' },
  interaction: { reach: 67, priority: -1 },
  lines: [
    { ...messenger, text: '@tide.hintBell', unless: 'tide.rung' },
    { ...messenger, text: '@tide.hintJump', requires: 'tide.rung', unless: 'tide.mail' },
    { ...messenger, text: '@tide.hintGate', requires: 'tide.mail', unless: 'tide.done' },
    { ...messenger, text: '@tide.hintEnd', requires: 'tide.done' },
  ],
}

const usher = { speaker: '@tide.keeper', voice: speakerVoice.tock, portrait: 'tock' }
const keeper: NPC = {
  id: 'keeper',
  name: '@tide.keeper',
  x: 669,
  y: landings.keeper.y - 3,
  body: { x: -43, y: -29, w: 77, h: 47 },
  interaction: { reach: 83 },
  requires: 'tide.mail',
  lines: [
    { ...usher, text: '@tide.address', unless: 'tide.done' },
    { ...usher, text: '@tide.note', unless: 'tide.done' },
    { ...messenger, text: '@tide.birdQuestion', unless: 'tide.done' },
    {
      speaker: '',
      text: '@tide.ask',
      unless: 'tide.done',
      choices: [
        {
          text: '@tide.send',
          encounter: 'post',
          set: 'tide.done',
          onSpare: 'tide.sent',
          onDefeat: 'tide.missed',
          lines: [
            { ...messenger, text: '@tide.clearSky', scene: 'postflight', requires: 'tide.sent' },
            { ...messenger, text: '@tide.wetPaper', scene: 'postflight', requires: 'tide.missed' },
          ],
        },
        {
          text: '@tide.deliver',
          set: 'tide.done',
          lines: [{ ...usher, text: '@tide.received', scene: 'postflight' }],
        },
        { text: '@tide.wait' },
      ],
    },
    { ...usher, text: '@tide.after', requires: 'tide.done', unless: 'tide.quiet' },
    { speaker: '', text: '@tide.frost', requires: 'tide.tock.frozen' },
    { speaker: '', text: '@tide.hat', requires: 'tide.tock.defeated' },
    { speaker: '', text: '@tide.dream', requires: 'tide.tock.pacified' },
  ],
}

export const headland: Room = {
  id: 'tidefold',
  spawn: { x: 205, y: 319 },
  facing: 'right',
  follow: { formation: 'line', delay: 0.31 },
  bounds: { x: 50, y: 55, w: 668, h: foot - 55 },
  tiles: [
    {
      id: 'plate',
      x: stepPlate.x - 31,
      y: stepPlate.y - 53,
      cols: 1,
      rows: 1,
      tileWidth: 62,
      tileHeight: 107,
      data: [1],
    },
    {
      id: 'locks',
      x: seal.x,
      y: 48,
      cols: 1,
      rows: 4,
      tileWidth: seal.width,
      tileHeight: 80,
      solid: [9],
      data: [9, 9, 9, 9],
    },
  ],
  npcs: [bell, save, slip, gull, keeper],
}
