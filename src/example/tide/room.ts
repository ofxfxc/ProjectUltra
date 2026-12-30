/** @file 折潮岬。开场控制交给玩家，信件从灯塔投下，来路和归路都不强制战斗。 */
import type { NPC, Prefabs, Room } from '../../engine/index.ts'
import { foot, seal, stepPlate, steps } from './layout.ts'

export const address = { x: steps[2].x + 18, y: steps[2].y - 3 }

/** @brief 只有侧视时能从折起的纸页上取信。隐藏只是暂时离开可交互集合。 */
export const tideObjects: Prefabs = {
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
  x: 91,
  y: 281,
  passable: true,
  interaction: { enabled: true, reach: 53 },
  lines: [],
}
const slip: NPC = {
  id: 'boat',
  name: '@tide.boat',
  x: 53,
  y: 345,
  passable: true,
  interaction: { reach: 39 },
  lines: [
    {
      text: '@tide.leave',
      choices: [{ text: '@tide.ride', set: 'tide.leave' }, { text: '@tide.wait' }],
    },
  ],
}
const messenger = { speaker: '@tide.gull', portrait: 'paper', voice: 6 }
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

const usher = { speaker: '@tide.keeper', voice: 3, portrait: 'tock' }
const keeper: NPC = {
  id: 'keeper',
  name: '@tide.keeper',
  x: 651,
  y: 298,
  passable: true,
  interaction: { reach: 76 },
  requires: 'tide.mail',
  lines: [
    { ...usher, text: '@tide.address', unless: 'tide.done' },
    { ...usher, text: '@tide.note', unless: 'tide.done' },
    { ...messenger, text: '@tide.birdQuestion', unless: 'tide.done' },
    {
      text: '@tide.ask',
      unless: 'tide.done',
      choices: [
        { text: '@tide.deliver', set: 'tide.done', lines: [{ ...usher, text: '@tide.received' }] },
        { text: '@tide.wait' },
      ],
    },
    { ...usher, text: '@tide.after', requires: 'tide.done' },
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
