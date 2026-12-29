/** @file 信号对准互动是临时活动。按键和触摸共用同一判定窗口。 */
import type { Encounter, GameScope, Command } from '../../engine/index.ts'
import { present } from '../../player/activity.ts'
import { frame, glint, glow, text } from '../../player/paint.ts'
import { sfx } from '../../player/audio.ts'
import { clickReceiver, ringPhone } from './receiver.ts'

const interval = 0.7
const marks = [1, 1 + interval, 1 + 2 * interval]
const windowSize = 0.155
const speed = 222

function connect(owner: GameScope, b: Encounter, command: Command) {
  const tr = (id: string) => b.i18n.t('relay.' + id)
  const caught = new Set<number>()
  let pressedAt = -1,
    match = false
  present(owner, {
    id: 'nightline/sync',
    duration: 3.08,
    start(a) {
      clickReceiver()
      a.rhythm({ after: marks[0], bpm: 60 / interval, count: marks.length }, () => ringPhone(1))
    },
    step({ activity, pressed }) {
      if (pressed.has('back')) {
        activity.cancel()
        return
      }
      const now = activity.elapsed
      if (!pressed.has('ok') || now - pressedAt < 0.22 || now > 2.6) return
      const i = marks.findIndex((t, i) => !caught.has(i) && Math.abs(t - now) <= windowSize)
      match = i !== -1
      pressedAt = now
      if (match) {
        caught.add(i)
        sfx('pulse')
      } else clickReceiver()
    },
    end({ reason }) {
      if (reason === 'done') b.submit({ ...command, data: caught.size })
    },
    draw(c, a) {
      const now = a.elapsed
      c.fillStyle = '#000a'
      c.fillRect(0, 0, 768, 432)
      frame(c, 72, 112, 624, 206, '#9bb3cc', '#050b17', 3)
      frame(c, 78, 118, 612, 194, '#283c59', '#050b17')
      text(c, tr('syncTitle'), 105, 145, 23, '#ffda74', 'left', 428)
      for (let i = 0; i < 3; i++) {
        const on = caught.has(i),
          x = 566 + i * 36
        if (on) glow(c, x, 145, 24, '#37fad4')
        frame(
          c,
          x - 9,
          136,
          18,
          18,
          on ? '#eaffec' : now > marks[i] + windowSize ? '#ee747d' : '#41567b',
          on ? '#44f1c0' : '#101423',
          3,
        )
      }
      c.save()
      c.beginPath()
      c.rect(97, 168, 574, 86)
      c.clip()
      const cx = 199,
        y = 210,
        width = Math.round(speed * windowSize)
      const flash = now - pressedAt < 0.17
      frame(
        c,
        cx - width,
        y - 36,
        2 * width,
        72,
        flash ? (match ? '#a3ffea' : '#ff758b') : '#8efbe4',
        flash ? (match ? '#23886f' : '#712637') : '#0d3439',
      )
      c.fillStyle = '#548393'
      for (let x = 98; x < 670; x += 6) c.fillRect(x, y, 4, 2)
      for (let i = 0; i < marks.length; i++) {
        const dx = marks[i] - now,
          x = cx + Math.round(dx * speed)
        if (caught.has(i)) {
          if (dx > -0.37)
            for (let j = 0; j < 8; j++) {
              const angle = (Math.PI / 4) * j
              const dist = Math.max(0, 10 - 130 * dx)
              glint(c, cx + dist * Math.cos(angle), y + dist * Math.sin(angle), 4, '#fff4b2')
            }
          continue
        }
        const color = dx < -windowSize ? '#9f4657' : Math.abs(dx) <= windowSize ? '#ffffff' : '#ffc667'
        for (let n = -4; n <= 4; n++) {
          const h = [29, 12, 20, 9, 4][Math.abs(n)]
          c.fillStyle = color
          c.fillRect(x + n * 5 - 1, y - h, 3, h * 2)
        }
      }
      c.restore()
      text(c, now > 2.6 ? tr('sync' + caught.size) : tr('syncHint'), 384, 280, 18, '#fff', 'center', 562)
    },
  })
}

/** @brief 拦截尚未带参数的行动。完成时把成绩附在指令上，撤回或被拒绝时不修改敌人。 */
export function listenForSignal(b: Encounter) {
  const owner = b.scope.fork()
  owner.on('plan:before', (e) => {
    const { battle, command } = e.data
    if (battle !== b || command.kind !== 'act' || command.index !== 1 || command.data !== undefined)
      return
    e.cancel()
    connect(owner, b, command)
  })
  return () => owner.dispose()
}
