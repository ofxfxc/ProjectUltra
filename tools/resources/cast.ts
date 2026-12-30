/** @file 采样《借来的明天》已有的绘图钩子。图集不含战场伤害数字、菜单或场景背景。 */
import { gestures } from '../../src/example/gestures.ts'
import { shortField } from './short.ts'
import { Game, sampleCast, type Actor, type Direction, type EnemyPose } from '../../src/engine/index.ts'
import { drawWalker } from '../../src/kit/walkers.ts'
import { keeper } from '../../src/kit/sprites.ts'
import type { PartyPose } from '../../src/player/index.ts'
import { portrait } from '../../src/example/map.ts'
import { theme } from '../../src/example/theme.ts'
import { project } from '../../src/example/project.ts'
import { fixtureIcons } from '../../src/kit/fixtures.ts'
import { fixtureAtlas } from './fixtures.ts'
import { Atlas } from './atlas.ts'

const heroes = ['loy', 'fei', 'miru']
const directions: Direction[] = ['down', 'left', 'right', 'up']
const actions: PartyPose[] = [
  'idle',
  'walk',
  'attack',
  'guard',
  'hit',
  'act',
  'item',
  'cast',
  'victory',
  'ko',
]
const expressions = ['normal', 'smile', 'angry', 'sad', 'shock']

function field(key: string, index: number) {
  const a = new Atlas(key, 88, 96, 84)
  a.columns = 9 // 每个方向一行，依次是静止、四帧行走、四帧跑步。
  for (const dir of directions) {
    const actor: Actor = { dir, x: 0, y: 0, walk: -1 }
    a.clip('idle-' + dir, 1, 500, (c) => drawWalker(c, index, actor, 1))
    for (const running of [false, true]) {
      const moving = { ...actor, running }
      a.clip((running ? 'run-' : 'walk-') + dir, 4, running ? 82 : 130, (c, t) => {
        moving.walk = t
        drawWalker(c, index, moving, 1)
      })
    }
  }
  return a
}
function party(key: string, index: number) {
  const a = new Atlas(key, 136, 116, 90)
  for (const pose of actions) {
    const once = ['attack', 'hit', 'item', 'act'].includes(pose)
    a.clip(pose, once ? 4 : 16, 100, (c, t) => theme.drawParty(c, index, 0, 0, t, pose), !once)
  }
  return a
}
function face(key: string, id: string) {
  const a = new Atlas(key, 96, 96)
  const moods = Number.isInteger(Number(id)) ? expressions : ['normal']
  for (const mood of moods) {
    for (const talking of [false, true]) {
      a.clip(mood + (talking ? '-talk' : ''), 12, 91, (c, t) => portrait(c, id, t + 0.17, talking, mood))
    }
  }
  return a
}

function enemy(key: string, id: string, index: number, role?: keyof typeof gestures) {
  const game = new Game(project)
  const b = game.encounter(id)
  const timing = role ? gestures[role] : undefined
  const foe = b.combat.enemies[index]
  const a = new Atlas(key, 304, 280)
  const states: EnemyPose['state'][] = ['idle', 'hurt', 'ready']
  if (id !== 'warden') states.push('tired')
  if (role || ['maestro', 'shift', 'angler'].includes(id)) states.push('speak')
  if (role || id === 'angler') states.push('cast')
  for (const state of states) {
    const mercy = state === 'ready' ? 100 : 0
    const cast = state === 'cast' && timing
    const lead = cast ? Math.round((cast.prepare * 1000) / 20) : 0
    a.clip(
      state,
      cast
        ? lead + Math.ceil((1000 * (cast.release + cast.recover)) / 20) + 1
        : state === 'hurt'
          ? 5
          : 24,
      cast ? 20 : 84,
      (c, t, frame) => {
        const pose: EnemyPose = {
          state,
          age: t,
          cast: cast ? sampleCast((frame - lead) * 0.02, cast) : undefined,
          amount: 0,
          hp: foe.hp,
          mercy,
          tired: state === 'tired',
          talking: state === 'speak' && frame % 3 !== 2,
        }
        theme.drawEnemy(c, index, 0, 0, t, mercy, b, pose)
      },
      state !== 'hurt' && !cast,
    )
  }
  game.dispose()
  return a
}

const roster = new Map<string, (key: string) => Atlas>()
heroes.forEach((name, i) => {
  roster.set('field-' + name, (key) => field(key, i))
  roster.set('battle-' + name, (key) => party(key, i))
  roster.set('face-' + name, (key) => face(key, String(i)))
})
for (const name of ['guide', 'vendor', 'sniplet', 'warden', 'maestro', 'angler'])
  roster.set('face-' + name, (key) => face(key, name))
roster.set('field-guide', (key) => {
  const a = new Atlas(key, 88, 96, 80)
  a.clip('idle', 45, 100, (c, t) => keeper(c, 0, 0, t))
  return a
})
for (const name of ['moth', 'warden', 'maestro', 'angler'])
  roster.set('enemy-' + name, (key) => enemy(key, name, 0))
for (const [index, name] of ['a', 'b'].entries())
  roster.set('enemy-sniplet-' + name, (key) => enemy(key, 'shift', index))

for (const [role, draw] of Object.entries(shortField)) roster.set('field-' + role, draw)
for (const name of ['courier', 'cloche', 'reel', 'record', 'tock', 'paper'])
  roster.set('face-' + name, (key) => face(key, name))
for (const [id, a, b] of [
  ['post', 'tock', 'stamp'],
  ['relay', 'cloche', 'reel'],
] as const)
  [a, b].forEach((role, i) => roster.set('enemy-' + role, (key) => enemy(key, id, i, role)))

for (const icon of fixtureIcons) roster.set('field-prop-' + icon, (key) => fixtureAtlas(key, icon))

/** @brief 每次只组装一个角色的图集，交付 PNG 后即可回收该次采样。 */
export const cast = {
  names: [...roster.keys()],
  render(name: string) {
    const create = roster.get(name)
    if (!create) throw RangeError('未登记的图集 ' + name)
    return create(name).finish()
  },
}
