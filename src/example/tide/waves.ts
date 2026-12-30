/** @file 灯塔邮局的四组波次。预警和弹体共用位置与角度，叠加的退件戳只干预自己的弹层。 */
import {
  regularOutline,
  sequence,
  type Arena,
  type ArenaOptions,
  type WaveFactory,
  type Outline,
  type Combat,
} from '../../engine/index.ts'

export const paperEdge: Outline = [
  { x: 0, y: 0.29 },
  { x: 0.5, y: 0 },
  { x: 1, y: 0.29 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
]
const dial = regularOutline(36)
const origin = { x: 384, y: 129 }
const stage = (): ArenaOptions => ({
  duration: 6.2,
  box: { left: 275, top: 40, right: 493, bottom: 218 },
  outline: paperEdge,
  grazeRadius: 12,
  invincibility: 0.82,
})
const pair = (b: Combat) => b.agents.filter((e) => e.active).length > 1

/** @brief 横向信件只有一行缺口。封口的纸角随运动方向翻转，金色信件给 TP。 */
function flight(a: Arena, index: number, opening: number, speed: number) {
  const sign = index % 2 === 0 ? 1 : -1
  for (let i = 0; i < 5; i++) {
    if (i === opening && index % 2 === 0) continue
    const bonus = i === opening
    const y = origin.y + (i - 2) * 28
    const kind = bonus ? 'return-post' : 'mail'
    a.emit({
      kind,
      x: origin.x - 102 * sign,
      y,
      dx: 0,
      dy: 0,
      angle: sign === 1 ? 0 : Math.PI,
      shape: { type: 'rect', width: 16, height: 10 },
      radius: 4,
      reward: 4,
      damage: 8,
      rule: bonus ? 'tp' : 'always',
      warning: 0.46,
      lifetime: 3.2,
      tick(b) {
        if (!b.dx && b.age >= b.warning) b.dx = speed * sign
      },
    })
  }
}

export const crossPost: WaveFactory = (round, b) => {
  const duet = pair(b)
  const gaps = [2, 3, 2, 1, 2]
  return {
    ...stage(),
    pattern: sequence(
      {
        at: 0.12,
        repeat: duet ? 3 : 4,
        interval: duet ? 2 : 1.4,
        fire: (a, i) => flight(a, i + round, gaps[(i + round) % gaps.length], duet ? 110 : 129),
      },
      { at: 1.9, fire: (a) => a.morph(dial, 0.78) },
      { at: 3.81, fire: (a) => a.morph(paperEdge, 0.78) },
    ),
  }
}

function hand(a: Arena, start: number, omega: number, small: boolean) {
  const length = small ? 32 : 54
  const reach = (small ? 26 : 18) + length / 2
  const at = (angle: number) => ({
    x: origin.x + Math.cos(angle) * reach,
    y: origin.y + Math.sin(angle) * reach,
  })
  a.emit({
    ...at(start),
    kind: 'keeper-hand',
    dx: 0,
    dy: 0,
    angle: start,
    radius: 3,
    damage: 10,
    shape: { type: 'capsule', length },
    persistent: true,
    warning: 0.88,
    lifetime: 4.2,
    graze: 2,
    tick(b) {
      b.angle = start + omega * Math.max(0, b.age - b.warning)
      b.x = origin.x + Math.cos(b.angle) * reach
      b.y = origin.y + Math.sin(b.angle) * reach
    },
  })
}

/** @brief 不同转速的两根胶囊形指针。轴心始终安全，另一位对手会盖住玩家停驻的位置。 */
export const watch: WaveFactory = (round, b) => {
  const duet = pair(b)
  return {
    ...stage(),
    pattern: sequence(
      {
        at: 0,
        fire(a) {
          a.morph(dial, 0.58)
          a.reshape({ left: 295, right: 473 }, 0.58)
        },
      },
      {
        at: 0.68,
        fire(a) {
          hand(a, -Math.PI / 2, 1.9, false)
          if (!duet) hand(a, Math.PI / 4, -1.26, true)
        },
      },
      {
        at: 1.25,
        repeat: 2,
        interval: 2.24,
        fire(a, i) {
          const sign = (round + i) % 2 ? 1 : -1
          a.emit({
            kind: 'return-post',
            x: 384 + 44 * sign,
            y: 56,
            dx: 0,
            dy: 64,
            radius: 7,
            angle: Math.PI / 2,
            reward: 5,
            rule: 'tp',
          })
        },
      },
      {
        at: 4.9,
        fire(a) {
          a.morph(paperEdge, 0.72)
          a.reshape({ left: 275, right: 493 }, 0.72)
        },
      },
    ),
  }
}

/** @brief 一次定位，预警期间不跟人走。单人时印章碎成飞散的小纸屑。 */
export const postmark: WaveFactory = (round, b) => {
  const duet = pair(b)
  return {
    ...stage(),
    duration: duet ? 5.71 : 6.2,
    pattern: sequence({
      at: 0.28,
      repeat: duet ? 4 : 5,
      interval: duet ? 1.34 : 1.15,
      fire(a, i) {
        a.emit({
          kind: 'postmark',
          x: a.x,
          y: a.y,
          dx: 0,
          dy: 0,
          angle: (i + round) * 0.6,
          radius: duet ? 15 : 19,
          damage: 9,
          warning: duet ? 0.9 : 0.76,
          lifetime: 1.04,
          persistent: true,
        })
        if (duet || i === 4) return
        for (let n = 0; n < 4; n++) {
          const angle = Math.PI * 0.5 * n + i * 0.61
          a.emit({
            kind: 'paper-fleck',
            x: a.x,
            y: a.y,
            dx: 0,
            dy: 0,
            radius: 4,
            damage: 6,
            spin: 3.3,
            angle,
            warning: 1,
            lifetime: 3,
            graze: 1,
            tick(b) {
              if (b.age >= 1) {
                b.dx = 74 * Math.cos(angle)
                b.dy = 74 * Math.sin(angle)
              }
            },
          })
        }
      },
    }),
  }
}

/** @brief 一人留下时的攻击。信封折成菱形，斜边直接支撑重力跳。 */
export const crease: WaveFactory = (round, b) => {
  if (pair(b)) return crossPost(round, b)
  return {
    ...stage(),
    mode: 'gravity',
    jumpWindow: 0.09,
    shortHop: true,
    gravity: 580,
    jumpSpeed: 286,
    pattern: sequence(
      { at: 0.24, fire: (a) => a.morph(regularOutline(4), 0.68) },
      {
        at: 1.05,
        repeat: 4,
        interval: 1.14,
        fire(a, i) {
          const sign = (i + round) % 2 ? 1 : -1
          a.emit({
            kind: 'fold',
            x: 384 - 28 * sign,
            y: 202,
            dx: 0,
            dy: 0,
            angle: sign > 0 ? 0 : Math.PI,
            shape: { type: 'rect', width: 65, height: 18 },
            damage: 8,
            persistent: true,
            warning: 0.56,
            lifetime: 1.17,
            tick(b) {
              if (b.age >= b.warning) b.dx = 120 * sign
            },
          })
          a.emit({
            kind: 'return-post',
            x: 384 + sign * 15,
            y: 149,
            dx: 0,
            dy: -24,
            warning: 0.27,
            lifetime: 1.09,
            radius: 6,
            rule: 'tp',
            reward: 2,
            angle: -Math.PI / 2,
          })
        },
      },
      { at: 5.57, fire: (a) => a.morph(paperEdge, 0.52) },
    ),
  }
}
