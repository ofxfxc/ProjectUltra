import { type VisualEffects } from '../visuals.ts'
import { curve, type EnemyPose, type I18n } from '../../engine/index.ts'
import { glint, outlined, text, type Ink } from '../paint.ts'

const push = curve([0, 0, 'out'], [0.048, 13, 'in'], [0.09, 5], [0.14, 9], [0.24, 0])
const dodge = curve([0, 0, 'out'], [0.09, 48, 'hold'], [0.19, 48, 'smooth'], [0.35, 0])

/** @brief 只改变摆放，不拉伸精灵。角色内部的部位动作由画风组件绘制。 */
export function reaction(pose: EnemyPose, effects?: VisualEffects) {
  const { state, age } = pose
  if (!Number.isFinite(age)) return { x: 0, y: 0, opacity: 0 }
  const hurt = state === 'hurt' || state === 'defeated' || state === 'frozen'
  const blink = !effects?.reduceFlashes && hurt && age < 0.18 && Math.floor(age * 30) % 2 === 0
  const leave = state === 'spared' || state === 'pacified' || state === 'defeated' || state === 'frozen'
  const out = leave ? Math.max(0, Math.min(1, (age - (state === 'frozen' ? 0.55 : 0.2)) / 0.42)) : 0
  const cast = pose.cast
  const windup = cast?.phase === 'prepare' ? cast.progress ** 2 : 0
  const thrust = cast?.phase === 'release' ? Math.sin(Math.PI * (0.15 + 0.85 * cast.progress)) : 0
  const recover = cast?.phase === 'recover' ? Math.sin(Math.PI * cast.progress) : 0
  const x =
    windup * 5 -
    thrust * 10 +
    recover * 3 +
    (hurt ? push(age) : state === 'dodge' ? dodge(age) : 0) +
    (state === 'defeated' ? out * out * 155 : 0)
  const y =
    state === 'pacified'
      ? out * 29
      : state === 'spared'
        ? -out * 50
        : state === 'dodge'
          ? -dodge(age) / 3
          : 0
  return {
    x: Math.round(effects?.reduceMotion ? x * 0.2 : x),
    y: Math.round((y + windup * 3 - thrust * 4) * (effects?.reduceMotion ? 0.2 : 1)),
    opacity: (1 - out) * (blink ? 0.55 : 1),
  }
}

function frost(c: Ink, t: number) {
  const h = Math.min(1, t * 8)
  for (let i = -3; i <= 3; i++) {
    const x = i * 21
    const length = Math.floor((6 - Math.abs(i)) * 24 * h)
    for (let j = 0; j < length; j += 3) {
      const half = Math.min(11, Math.ceil((length - j) * 0.29))
      c.fillStyle = i % 2 ? '#67c8ff99' : '#54aefcb3'
      c.fillRect(x - half, 66 - j, half * 2, 3)
      c.fillStyle = '#c2ffff'
      c.fillRect(x - half, 66 - j, 3, 3)
    }
    if (h === 1 && i % 2 === 0) glint(c, x, 66 - length, 7, 'white')
  }
}

/** @brief 根据真实结果显示格挡、冻结、安眠、闪避或和平退场。 */
export function overprint(c: Ink, pose: EnemyPose, tr: I18n, time: number) {
  const { state, age } = pose
  const cast = pose.cast
  if (cast?.phase === 'prepare' || cast?.phase === 'release') {
    const p = cast.progress
    const release = cast.phase === 'release'
    const r = release ? 13 + 24 * p : 40 - 26 * p
    c.save()
    c.globalAlpha *= release ? 1 - p * 0.75 : p
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + (release ? p * 0.22 : p - 0.99)
      glint(
        c,
        -65 + Math.cos(a) * r,
        -3 + Math.sin(a) * r,
        release ? 5 : 3,
        release ? '#fffdea' : '#ffcf67',
      )
    }
    if (release) glint(c, -65, -3, Math.round(17 * (1 - p)), '#fffbea')
    c.restore()
  }
  if (state === 'frozen') frost(c, age)
  if (state === 'dodge' || state === 'block')
    outlined(c, tr.t(state === 'block' ? 'ui.block' : 'ui.evade'), -35, -48 - age * 40, 23, '#fff3ad')
  if (state === 'tired' || state === 'pacified') {
    for (let j = 0; j < 3; j++) {
      const t = (time * 0.65 + j / 3) % 1
      text(c, 'Z', 52 + t * 21, -42 - 23 * t, 13 + Math.floor(t * 10), '#9adfff')
    }
  }
  if (state === 'spared' || state === 'pacified') {
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + age * 1.7
      const r = 24 + 100 * Math.min(1, age * 2.5)
      glint(c, Math.cos(a) * r, Math.sin(a) * r * 0.7, 4 + (j % 5), j % 2 ? '#fff384' : '#fffde7')
    }
  }
  if (state === 'hurt' || state === 'defeated') {
    const radius = 10 + Math.min(1, age * 5) * 64
    c.fillStyle = '#fff'
    for (let i = 0; i < 8; i++) {
      const a = i * 2.399
      c.fillRect(
        Math.round(Math.cos(a) * radius),
        Math.round(Math.sin(a) * radius),
        Math.max(0, 9 - age * 30),
        3,
      )
    }
  }
}
