/** @file 夜钓灯的分层像素动画。钓竿、胸鳍、鳃和下颌的动作分别采样。 */
import type { Bullet, EnemyPose } from '../../engine/index.ts'
import type { Ink } from '../../player/paint.ts'
import { SpriteCache } from '../../player/cache.ts'
import { Pixel } from '../../kit/art/pixel.ts'

const ink = '#080519',
  sea = '#141135',
  deep = '#2b2064',
  purple = '#6b45c1',
  lilac = '#a483fc',
  pale = '#ccdfff',
  bone = '#fff7db',
  gold = '#ffb23f',
  orange = '#ca4741',
  red = '#ff3760',
  aqua = '#51f9fb'
const fish = new SpriteCache(276, 216, 18)

function fan(p: Pixel, x: number, y: number, reach: number, splay: number, sway: number, mirror = 1) {
  for (let i = 0; i <= reach; i++) {
    const f = i / reach
    const bend = Math.round(f * f * sway)
    const r = 2 + Math.round(f * f * splay + f * Math.sin(f * 6) * 2)
    p.rect(x + mirror * i, y + bend - r, 1, 2 * r + 1, ink)
    if (i === reach) continue
    for (let j = -r + 1; j < r; j++) {
      const rib = Math.abs(j) % Math.max(2, Math.floor(r * 0.53)) === 0
      p.rect(
        x + mirror * i,
        y + bend + j,
        1,
        1,
        Math.abs(j) === r - 1 ? lilac : rib ? purple : j > 0 ? deep : sea,
      )
    }
  }
}

function lantern(p: Pixel, t: number, x: number, y: number, bright: boolean, hurt: boolean) {
  const edge = hurt ? red : bright ? gold : aqua
  let lastX = -4,
    lastY = -5
  for (let i = 1; i <= 26; i++) {
    const u = i / 26,
      nx = Math.round(-4 + (x + 4) * u * u),
      ny = Math.round(-5 + (y + 4) * u - 14 * Math.sin(Math.PI * u))
    for (const n of [2, 1, 0])
      p.line(lastX, lastY + n, nx, ny + n, n === 0 ? pale : n === 2 ? ink : purple)
    lastX = nx
    lastY = ny
  }
  p.glow(x, y + 4, 14, edge, 0.36)
  p.oval(x, y + 5, 7, 8, ink)
  p.oval(x, y + 5, 6, 7, bright ? orange : deep)
  p.oval(x, y + 5, 5, 6, edge)
  p.oval(x, y + 5, 4, 5, bone)
  p.rect(x - 4, y - 3, 9, 3, ink)
  p.rect(x - 3, y - 3, 7, 1, gold)
  p.rect(x - 5, y - 1, 11, 1, orange)
  p.rect(x - 2, y + 11, 5, 2, gold)
  p.rect(x - 3, y + 6, 7, 4, bright ? gold : aqua)
  p.rect(x - 2, y + 8, 5, 1, bone)
  const a = Math.round(2 * Math.sin(t * 4))
  p.star(x + 4, y + 2, 3 + a, bone)
  p.star(x - 6, y + 9, 2, edge)
}

function jaw(p: Pixel, t: number, mouth: number, friendly: boolean) {
  // 上唇与尖牙保持稳定，笑起来时下颌收拢。
  for (let i = 0; i <= 34; i++) {
    const x = -23 + i,
      d = Math.round(5 * Math.sin(i * 0.11))
    const h = Math.round((5 + mouth) * Math.sin(i * 0.094))
    const y = 6 + d
    p.rect(x, y, 1, h + 4, ink)
    p.rect(x, y, 1, 1, friendly ? gold : purple)
    if (h < 2) continue
    if (!friendly) {
      const upper = [1, 3, 4, 2, 0][i % 5]
      const lower = [0, 0, 1, 3, 1][i % 5]
      if (upper) p.rect(x, y + 1, 1, Math.min(upper, h), bone)
      if (lower) p.rect(x, y + h + 1 - lower, 1, lower, pale)
    } else if (h > 3) p.rect(x, y + h, 1, 1, orange)
    p.rect(x, y + h + 2, 1, 2, i < 23 ? lilac : purple)
    p.rect(x, y + h + 3, 1, 1, i < 20 ? pale : lilac)
  }
  const bubble = Math.floor(t * 6) % 13
  p.oval(-27 - (bubble >> 2), 8 - bubble, 1, 1, pale)
}

function drawFish(c: Ink, i: number, pose: Partial<EnemyPose>, stage: number) {
  c.translate(135, 108)
  c.scale(3, 3)
  const t = i / 12,
    p = new Pixel(c)
  const hurt = pose.state === 'hurt' || pose.state === 'defeated' || pose.state === 'frozen'
  const smile = pose.state === 'ready' || pose.state === 'spared'
  const casting = pose.state === 'cast'
  const blink = pose.tired || i === 4 || i === 5
  const w = Math.sin(t * Math.PI * 2)
  const sway = Math.round(3 * w)
  const beat = Math.round(4 * Math.cos(t * 3.142))
  const open = hurt ? 5 : smile ? 0 : pose.talking ? 2 + (i % 3) * 2 : casting ? 4 : 1
  c.translate(0, Math.round(1.6 * Math.cos(t * 3.142)))
  fan(p, 16, 6, 19, 10, sway - 1)
  fan(p, 18, 12, 15, 6, sway + 5)
  for (let k = 0; k < 6; k++) {
    const x = -10 + 5 * k
    for (let j = 0; j < 10; j++) {
      const dx = Math.floor(j * 0.54)
      p.rect(x + dx, -6 - j, 8 - dx, 1, j === 9 ? ink : deep)
      p.rect(x + dx, -6 - j, 1, 1, k % 2 ? purple : lilac)
    }
  }
  p.oval(0, 6, 25, 17, ink)
  p.oval(0, 6, 24, 16, pale)
  p.oval(0, 7, 24, 16, purple)
  p.oval(0, 7, 23, 15, deep)
  p.oval(-2, 6, 21, 14, sea)
  p.oval(-3, 6, 19, 13, ink)
  for (let k = 0; k < 4; k++) {
    const x = 7 + 4 * k,
      y = -4 + Math.floor(k * k * 0.5)
    p.rect(x, y, 2, 2, stage > k ? gold : purple)
    p.rect(x + 2, y + 3, 1, 1, aqua)
  }
  for (let k = 0; k < 3; k++) {
    p.line(11 + 3 * k, 3, 9 + k * 3, 9, purple)
    p.line(9 + k * 3, 9, 12 + k * 3, 13, lilac)
  }
  jaw(p, t, open, smile)
  fan(p, 10, 11, 12, 4, 6 + beat)
  p.rect(14, 11, 3, 1, aqua)
  // 瞳孔朝队伍，受击闭眼。发光阶段眼底变金。
  const x = -7,
    y = 0
  p.oval(x, y, 10, 10, ink)
  p.oval(x, y, 9, 9, deep)
  p.oval(x, y, 8, 8, ink)
  if (hurt || blink || smile) {
    const curve = smile ? -3 : hurt ? 4 : 1
    p.line(x - 5, y, x, y + curve, bone)
    p.line(x, y + curve, x + 5, y, bone)
    if (hurt) p.line(x - 5, y + 4, x + 5, y - 2, red)
  } else {
    p.oval(x, y, 7, 7, casting ? red : bone)
    p.oval(x - 1, y, 5, 6, stage ? gold : aqua)
    p.oval(x - 3, y, 3, 5, ink)
    p.rect(x - 4, y - 4, 3, 3, '#fff')
    p.rect(x, y + 3, 2, 2, '#fff')
  }
  p.rect(-21, 5, 2, 1, lilac)
  p.rect(-18, 5, 1, 1, lilac)
  lantern(p, t, -27 + sway, -18 + Math.round(2 * w), !!stage || smile, hurt)
}

/** @brief 战斗、过场和对话肖像共用的鱼身。origin 为鱼身中心。 */
export function drawAngler(
  c: Ink,
  x: number,
  y: number,
  t: number,
  pose: Partial<EnemyPose>,
  stage = 0,
) {
  const i = Math.floor(t * 12) % 48
  const key = [i, pose.state, pose.talking, pose.tired, stage].join('|')
  fish.draw(c, key, Math.round(x) - 135, Math.round(y) - 108, (ctx) => drawFish(ctx, i, pose, stage))
}

/** @brief 灯籽、星屑、鱼骨和单双钩。素材与伤害规则彼此独立。 */
export const anglerKinds = ['wick', 'spark', 'hook', 'doubleHook', 'fishbone']
export function anglerBullet(c: Ink, b: Bullet) {
  if (!anglerKinds.includes(b.kind)) return false
  c.save()
  c.translate(Math.round(b.x), Math.round(b.y))
  const p = new Pixel(c)
  if (b.kind === 'wick') {
    const w = Math.round(2 * Math.sin(b.age * 10))
    p.oval(0, 0, 8, 8, lilac)
    p.oval(0, 1, 7, 6, deep)
    p.oval(0, 1, 5, 5, ink)
    p.star(0, 1, 3 + w, b.lit ? aqua : bone)
    p.line(0, -8, w, -13, lilac)
  } else if (b.kind === 'spark') {
    p.glow(0, 0, 13, gold, 0.55)
    p.star(0, 0, 6 + Math.round(1.5 * Math.sin(15 * b.age)), gold)
    p.star(0, 0, 4, bone)
  } else {
    c.rotate(b.angle)
    const color = b.kind === 'doubleHook' && b.blocks !== 1 ? gold : bone
    if (b.kind === 'fishbone') {
      p.rect(-9, -1, 13, 3, color)
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) p.line(-5 + 3 * j, 0, -8 + 3 * j, 4 * s, color)
      p.oval(4, 0, 4, 4, color)
      p.rect(4, -2, 2, 2, ink)
    } else {
      p.oval(1, 0, 7, 7, color)
      p.oval(1, 0, 4, 4, ink)
      p.rect(-7, -3, 7, 3, ink)
      p.rect(-12, -6, 14, 3, color)
      p.line(-12, -4, -15, 0, color)
      p.rect(-6, 1, 4, 4, color)
      if (b.kind === 'doubleHook' && b.blocks !== 1) p.star(1, 0, 3, gold)
    }
  }
  c.restore()
  return true
}
