/** @file 战中不计时的双表盘互动。取消和提交只操作临时活动，演出结束后才把校准数量交还战斗。 */
import type { Encounter, Act, Command } from '../../engine/index.ts'
import { present } from '../../player/activity.ts'
import { sfx } from '../../player/audio.ts'
import { frame, text, type Ink } from '../../player/paint.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import { coal, gold, ink, sky, mint, pink, steel, navy, white, orange, plum, paper } from './figures.ts'

export const align: Act = {
  name: '@tide.wind',
  mercy: 20,
  hint: '@tide.windHint',
  perform: (_, __, { data }) => {
    const score = data === 2 ? 2 : data === 1 ? 1 : 0
    return {
      mercy: [20, 48, 100][score],
      fatigue: score * 15,
      healParty: score * 4,
      message: ['@tide.miss', '@tide.half', '@tide.perfect'][score],
    }
  },
}

const tick = (n: number, r: number) => ({
  x: Math.round(Math.sin((n * Math.PI) / 6) * r),
  y: -Math.round(Math.cos((n * Math.PI) / 6) * r),
})
function dial(c: Ink, target: number, hand: number, active: boolean, time: number) {
  const p = new Pixel(c)
  const lit = target === hand,
    color = lit ? mint : active ? gold : steel
  p.oval(0, 0, 40, 40, ink)
  p.oval(0, 0, 38, 38, color)
  p.oval(0, 1, 36, 36, lit ? steel : plum)
  p.oval(0, 0, 34, 34, navy)
  p.oval(0, 0, 31, 31, ink)
  for (let i = 0; i < 60; i++) {
    const pos = tick(i / 5, 29)
    if (i % 5) p.rect(pos.x, pos.y, 1, 1, steel)
    else {
      const inner = tick(i / 5, 25)
      p.line(pos.x, pos.y, inner.x, inner.y, i % 15 === 0 ? paper : sky)
    }
  }
  for (let i = 0; i < 4; i++) {
    const at = tick(i * 3 + 1.5, 36)
    p.rect(at.x - 1, at.y - 1, 2, 2, white)
  }
  const mark = tick(target, 28)
  p.oval(mark.x, mark.y, 6, 6, ink)
  p.star(mark.x, mark.y, 5 + Math.round(Math.cos(time * 6)), lit ? mint : gold)
  p.star(mark.x, mark.y, 2, white)
  const point = tick(hand, 24),
    tail = tick(hand, -7)
  for (let j = -1; j <= 1; j++) {
    p.line(tail.x + j, tail.y, point.x + j, point.y, lit ? mint : pink)
    p.line(tail.x, tail.y + j, point.x, point.y + j, lit ? mint : pink)
  }
  p.line(0, 0, point.x, point.y, white)
  p.oval(0, 0, 4, 4, ink)
  p.oval(0, 0, 3, 3, orange)
  p.oval(0, -1, 2, 2, gold)
}

function adjust(b: Encounter, command: Command) {
  const key = (b.round * 3 + b.combat.actor + command.target) % 12
  const targets = [(key + 10) % 12, (key + 3) % 12],
    hands = [(key + 1) % 12, key]
  let focus = 0
  const tr = (key: string) => b.i18n.t('tide.' + key)
  const centers = [252, 516]
  present(b.scope, {
    id: 'tidefold/watch',
    step({ activity, pressed, pointer }) {
      if (pressed.has('back') || (pointer && pointer.y >= 328 && pointer.x < 350))
        return activity.cancel()
      const done = (pressed.has('ok') && !pointer) || (pointer && pointer.y >= 328 && pointer.x > 410)
      if (done) {
        const count = hands.filter((n, i) => n === targets[i]).length
        sfx(count === 2 ? 'bellHigh' : 'ok')
        return activity.finish(count)
      }
      if (pointer) {
        const i = pointer.x < 384 ? 0 : 1
        const dx = pointer.x - centers[i],
          dy = pointer.y - 204
        const dist = Math.hypot(dx, dy)
        if (dist > 100) return
        focus = i
        if (dist > 12) hands[i] = (Math.round((Math.atan2(dx, -dy) * 6) / Math.PI) + 12) % 12
      } else if (pressed.has('up') || pressed.has('down')) focus = 1 - focus
      else if (pressed.has('left') || pressed.has('right'))
        hands[focus] = (hands[focus] + (pressed.has('left') ? 11 : 1)) % 12
      else return
      sfx(hands[focus] === targets[focus] ? 'pulse' : 'move')
    },
    end({ reason, value }) {
      if (reason === 'done' && typeof value === 'number') b.submit({ ...command, data: value })
    },
    draw(c, a) {
      c.fillStyle = '#050417cc'
      c.fillRect(0, 0, 768, 432)
      frame(c, 85, 38, 598, 356, coal, ink, 5)
      frame(c, 90, 43, 588, 346, gold, '#100f25', 3)
      frame(c, 98, 51, 572, 330, plum, '#100f25', 2)
      text(c, tr('clock'), 384, 79, 24, paper, 'center', 526)
      text(c, tr('clockHint'), 384, 106, 16, sky, 'center', 514)
      for (const [i, x] of centers.entries()) {
        c.save()
        c.translate(x, 204)
        c.scale(2, 2)
        dial(c, targets[i], hands[i], focus === i, a.elapsed)
        c.restore()
        const mark = targets[i] === hands[i]
        text(
          c,
          tr(i ? 'tomorrow' : 'today'),
          x,
          307,
          19,
          mark ? mint : focus === i ? gold : white,
          'center',
          142,
        )
        if (focus === i)
          for (const side of [-1, 1]) {
            const dx = x + side * (92 + Math.round(3 * Math.sin(a.elapsed * 6)))
            c.fillStyle = gold
            for (let h = -4; h <= 4; h++) c.fillRect(dx - side * Math.abs(h) * 2, 203 + h * 2, 4, 2)
          }
      }
      c.fillStyle = plum
      c.fillRect(118, 328, 532, 2)
      text(c, tr('reset'), 252, 355, 18, paper, 'center', 226)
      text(
        c,
        tr('stampIt'),
        516,
        355,
        19,
        hands.every((n, i) => targets[i] === n) ? mint : gold,
        'center',
        220,
      )
    },
  })
}

/** @brief 引用同一行动模板的敌人可以共用互动，选单里的顺序不影响命中。 */
export function installClocks(b: Encounter) {
  b.scope.on('plan:before', (e) => {
    const { battle, command } = e.data
    if (battle !== b || command.kind !== 'act' || command.data !== undefined) return
    if (b.combat.enemies[command.target]?.acts[command.index]?.perform !== align.perform) return
    e.cancel()
    adjust(b, command)
  })
}
