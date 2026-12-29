/** @file 发布前检查示例工程。独立单测和只使用部分遭遇的宿主无需调用本工具。 */
import { Game, Arena } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const game = new Game(project)
const problems = []
let waveCount = 0

/** @brief 在保留分支位置的同时递归检查每个可能触发的遭遇。 */
function checkEvent(event, path) {
  if (event.encounter && !Object.hasOwn(project.encounters, event.encounter))
    problems.push(path + ' 找不到遭遇 ' + event.encounter)
  for (const key of ['lines', 'choices'])
    event[key]?.forEach((child, i) => checkEvent(child, path + '.' + key + '[' + i + ']'))
}
for (const room of project.rooms)
  for (const npc of room.npcs ?? []) checkEvent(npc, room.id + '.' + npc.id)
const ids = Object.keys(project.encounters)
if (!ids.length) problems.push('示例播放器需要至少一个遭遇')
for (const id of ids) {
  try {
    const battle = game.encounter(id)
    for (const [i, wave] of battle.spec.waves.entries()) {
      try {
        new Arena(wave(i, battle.combat))
        waveCount++
      } catch (e) {
        problems.push(id + '.waves[' + i + '] ' + e.message)
      }
    }
  } catch (e) {
    problems.push(id + ' ' + e.message)
  }
}
if (problems.length) throw new Error(problems.join('\n'))
console.log(
  '项目校验通过，共 ' +
    project.rooms.length +
    ' 个房间、' +
    ids.length +
    ' 个遭遇、' +
    waveCount +
    ' 个波次配置。',
)
