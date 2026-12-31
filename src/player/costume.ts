/** @file 把世界与战斗中的角色姿势转成有序的请求。这里不持有位图，也不驱动逻辑时钟。 */
import type { Actor, EnemyPose, Point } from '../engine/index.ts'
import type { SpriteRequest } from './sprite-art.ts'
import type { SpriteView } from './layers.ts'

/** @brief 交给贴图前仍可修改的单次绘制请求。slots 和 poses 均按从前到后的顺序选取。 */
export interface Costume extends Point {
  slots: string[]
  poses: SpriteRequest[]
  anchor: Point
  fit: { w: number; h: number }
  time: number
}

const feet = () => ({ x: 0.5, y: 1 }),
  center = () => ({ x: 0.5, y: 0.5 })

/** @brief 自动缩放时锚点与可用区域。编辑器、预览和正式游戏取相同参数。 */
export function costumeFrame(place: SpriteView['place'] | 'npc' | 'walker') {
  switch (place) {
    case 'portrait':
      return { anchor: center(), fit: { w: 88, h: 88 } }
    case 'enemy':
      return { anchor: center(), fit: { w: 232, h: 190 } }
    case 'card':
      return { anchor: center(), fit: { w: 47, h: 42 } }
    case 'bag':
      return { anchor: feet(), fit: { w: 74, h: 64 } }
    case 'party':
    case 'trail':
      return { anchor: feet(), fit: { w: 86, h: 70 } }
    default:
      return { anchor: feet(), fit: { w: 48, h: 52 } }
  }
}

/** @brief 带朝向的动作优先。缺少横向单侧动作时尝试镜像另一侧。每个跟随者都用自己的步行时钟。 */
export function walkingPoses(actor: Readonly<Actor>, speaking = false): SpriteRequest[] {
  const poses: SpriteRequest[] = []
  const dir = actor.dir
  const other = dir === 'left' ? 'right' : dir === 'right' ? 'left' : undefined
  function add(action: string, seconds?: number) {
    const clock =
      seconds !== undefined && actor.walkPixels !== undefined && actor.runPixels !== undefined
        ? { seconds, walkPixels: actor.walkPixels, runPixels: actor.runPixels }
        : { seconds }
    poses.push({ name: action + '.' + dir, ...clock })
    if (other) poses.push({ name: action + '.' + other, ...clock, mirror: true })
    poses.push({ name: action, ...clock })
  }
  if (speaking) add('speak')
  else if (actor.walk >= 0) {
    if (actor.running) add('run', actor.walk)
    add('walk', actor.walk * (actor.running ? 1.55 : 1))
  }
  add('idle')
  return poses
}

/** @brief 每个敌人按自身反应、口型、最近一次发射阶段选动作。状态标签都可独立省略。 */
export function enemyPoses(pose: Readonly<EnemyPose>): SpriteRequest[] {
  const poses: SpriteRequest[] = []
  const { cast, state, expression, talking } = pose
  if (expression) poses.push({ name: 'face.' + expression })
  if (talking) poses.push({ name: 'talk' })
  if (state === 'cast' && cast) poses.push({ name: 'cast.' + cast.phase, progress: cast.progress })
  if (state !== 'idle') {
    const local =
      state !== 'speak' && state !== 'tired' && state !== 'ready' && (state !== 'cast' || !!cast)
    const age = cast && state === 'cast' ? Math.max(0, cast.age) : pose.age
    poses.push({ name: state, seconds: local ? (Number.isFinite(age) ? age : 3600) : undefined })
  }
  if (pose.tired && state !== 'tired') poses.push({ name: 'tired' })
  if (pose.mercy >= 100 && !pose.spareSealed && state !== 'ready') poses.push({ name: 'ready' })
  poses.push({ name: 'idle' })
  return poses
}

/** @brief 独立卡面优先于战斗造型，队员与敌人按稳定身份匹配。每次调用返回新的布局和姿势列表。 */
export function spriteCostume(view: SpriteView): Costume {
  const { x, y, time } = view
  if (view.place === 'portrait') {
    const poses: SpriteRequest[] = []
    if (view.expression) {
      if (view.speaking) poses.push({ name: 'face.' + view.expression + '.talk' })
      poses.push({ name: 'face.' + view.expression })
    }
    if (view.speaking) poses.push({ name: 'talk' })
    poses.push({ name: 'idle' })
    return {
      x,
      y,
      time,
      slots: ['portrait/' + view.key],
      poses,
      ...costumeFrame(view.place),
    }
  }
  if (view.place === 'enemy') {
    const id = view.battle.combat.agents[view.index].id
    return {
      x,
      y,
      time,
      slots: ['enemy/' + id],
      poses: enemyPoses(view.pose),
      ...costumeFrame(view.place),
    }
  }
  const slot = view.place
  const members = view.place === 'bag' ? view.game.party : view.battle.combat.party
  const id = members[view.index].id ?? String(view.index)
  const action = view.place === 'bag' ? undefined : view.action
  const poses: SpriteRequest[] = []
  if (action) {
    const phase = action.progress < 1 ? 'prepare' : 'recover'
    poses.push({
      name: view.pose + '.' + phase,
      progress: action.progress < 1 ? action.progress : action.progress - 1,
    })
  }
  poses.push({ name: view.pose, progress: action ? action.progress / 2 : undefined })
  if (view.pose !== 'idle') poses.push({ name: 'idle' })
  const main = 'party/' + id
  if (slot === 'card')
    return {
      x,
      y: y - 43,
      time,
      slots: ['card/' + id, main],
      poses,
      ...costumeFrame(view.place),
    }
  if (slot === 'bag')
    return { x, y, time, slots: ['bag/' + id, main], poses, ...costumeFrame(view.place) }
  return {
    x,
    y,
    time,
    slots: slot === 'trail' ? ['trail/' + id, main] : [main],
    poses,
    ...costumeFrame(view.place),
  }
}
