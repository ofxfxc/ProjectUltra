/** @file 纸雨燕。一次绘制十组动作，图集同时用于地图、头像和敌方。 */
import { sheet, at, ring, foam, mist, gold, rose, type Pixel } from './paint.ts'
import { flight, poses, type Posture } from './flight.ts'
import { chest, face } from './face.ts'
import { tail, wing, farWing } from './feathers.ts'

/** @brief 动作中的蓄力、指向、触碰、收招可以独立截取。 */
function sequence(pose: Posture, frames = ring) {
  return frames.map((i) => poses.indexOf(pose) * 8 + i)
}
function paint(p: Pixel, index: number) {
  const n = index % 8,
    act = poses[Math.floor(index / 8)]
  const s = flight(act, n)
  at(p, 55 + s.dx, 58 + s.dy, false, () => {
    farWing(p, s)
    tail(p, s)
    chest(p, s)
    face(p, s)
    wing(p, s)
    if (act === 'cast' && n < 5) {
      for (let k = 0; k < 3; k++) {
        p.star(-37 + 12 * k, -14 - k * 6 - n, 2 + (n % 2), mist)
      }
    }
    if (act === 'hurt' && n <= 3) {
      p.star(-33, -31 - n, 2 + (n % 2), rose)
      p.star(-10, -35 - n, 2, foam)
    }
    if (act === 'ready' || act === 'flee') {
      p.star(-37, 10 - 2 * n, 1 + (n % 3), gold)
      p.star(30, 31 - n, 1 + ((n + 1) % 3), mist)
    }
    if (act === 'ice') {
      p.star(-20, -20, 4, mist)
      p.star(25, 4, 3, foam)
      p.star(8, 28, 2, foam)
    }
  })
}
export function swift() {
  return sheet(
    { w: 112, h: 112, columns: 8, count: 8 * poses.length, paint, rim: true },
    {
      idle: [sequence('idle'), 8],
      talk: [sequence('talk'), 11],
      speak: [sequence('talk'), 6],
      cast: [sequence('cast'), 13, false],
      'cast.prepare': [sequence('cast', [0, 1, 2, 3]), 13, false],
      'cast.hold': [sequence('cast', [3]), 9, false],
      'cast.release': [sequence('cast', [4, 5]), 17, false],
      'cast.recover': [sequence('cast', [6, 7]), 11, false],
      volley: [sequence('cast', [2, 3, 4, 5, 6, 7]), 16, false],
      hurt: [sequence('hurt'), 17, false],
      defeated: [sequence('hurt', [0, 1, 2, 3, 4]), 8, false],
      ready: [sequence('ready'), 8],
      on: [sequence('ready'), 6],
      tired: [sequence('droop'), 5],
      pacified: [sequence('droop'), 6, false],
      frozen: [sequence('ice'), 5],
      spared: [sequence('flee'), 10, false],
      tilt: [sequence('tilt'), 9],
      bow: [sequence('bow'), 10, false, { 3: 'chime' }],
    },
  )
}
