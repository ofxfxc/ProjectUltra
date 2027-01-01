import { visualEffects } from '../visuals.ts'
import type { Arena, Contact } from '../../engine/index.ts'
import { glint, text, type Ink } from '../paint.ts'

/** @brief 在战斗框坐标中绘制一次接触，progress 从 0 到 1，返回 true 表示完全替换。 */
export type ContactPainter = (c: Ink, event: Readonly<Contact>, progress: number, a: Arena) => boolean

const palette: Readonly<Record<Contact['kind'], string>> = {
  graze: '#ffdd83',
  hit: '#ff3b6b',
  break: '#41dbff',
  purify: '#bd71ff',
  guard: '#5cffa2',
  perfect: '#fff446',
  parry: '#ff72bc',
  bounce: '#65eaff',
  pickup: '#ffdd28',
  heal: '#57ff7b',
}

/** @brief 只读取模拟事件。靠近弹幕时火花朝着经过的一侧飞出，落点不会跟随下一帧的灵魂漂移。 */
export function sparks(c: Ink, a: Arena, paint?: ContactPainter) {
  const { reduceMotion: still, reduceFlashes: steady } = visualEffects(a.events, 'arena')
  let grazes = 0
  let captions = 0
  c.save()
  for (let i = a.recent.length - 1; i >= 0; i--) {
    const e = a.recent[i]
    const t = (a.time - e.time) / 0.34
    if (t > 1) break
    if (paint) {
      c.save()
      try {
        c.globalAlpha = 1
        if (paint(c, e, t, a)) continue
      } finally {
        c.restore()
      }
    }
    const near = e.kind === 'graze'
    if (near && grazes++ >= 2) continue
    const angle = Math.atan2(e.y - e.soulY, e.x - e.soulX)
    const remote = e.kind === 'break' || e.kind === 'purify'
    const x = remote ? e.x : e.soulX,
      y = remote ? e.y : e.soulY
    const tint = palette[e.kind]
    const points = near ? 2 : still ? 4 : 8
    c.globalAlpha = Math.min(steady ? 0.66 : 1, (1 - t) * 1.8)
    for (let j = 0; j < points; j++) {
      const dir = near ? angle + (j - 1) * 0.58 : e.id * 0.67 + (j * Math.PI) / 4
      const d = still
        ? near
          ? 18
          : 13
        : near
          ? 18 + (j === 1 ? 13 : 10) * t
          : 6 + Math.sqrt(t) * (j % 2 ? 18 : 26)
      const px = Math.round(x + Math.cos(dir) * d),
        py = Math.round(y + Math.sin(dir) * d)
      if (j === 1 && near) glint(c, px, py, 2 + (1 - t) * 1.5, tint)
      else if (!near && j % 4 === 0) glint(c, px, py, 3 + (1 - t) * 3, tint)
      else {
        c.fillStyle = tint
        c.fillRect(px - 1, py - 1, j % 2 ? 3 : 2, j % 2 ? 2 : 3)
      }
    }
    if (
      (e.kind === 'bounce' || e.kind === 'pickup' || e.kind === 'perfect' || e.kind === 'parry') &&
      captions++ === 0
    ) {
      text(c, '+' + e.amount + ' TP', x, y - 19 - (still ? 0 : 24 * t), 14, tint)
    }
  }
  c.restore()
}
