/** @file 索影只在打开上级菜单的瞬间动手。禁令挂在它的实例上，目标由稳定键定位。 */
import type { EnemyLife, GameScope } from '../../engine/index.ts'
import { present } from '../../player/activity.ts'
import { foeAnchor } from '../../player/bubbles.ts'
import { frame, glint, text, type Ink } from '../../player/paint.ts'
import { clickReceiver } from './receiver.ts'

const clamp = (n: number) => Math.min(1, Math.max(0, n))

function cord(c: Ink, x0: number, y0: number, x1: number, y1: number, t: number) {
  for (let layer = 0; layer < 2; layer++) {
    const size = layer ? 4 : 8
    c.fillStyle = layer ? '#91f8ef' : '#114257'
    for (let i = 0; i <= 80; i++) {
      const p = i / 80,
        bow = Math.sin(p * Math.PI)
      const x = Math.round(x0 + (x1 - x0) * p + bow * (26 + 14 * Math.cos(t * 13 + p * 4)))
      const y = Math.round(y0 + (y1 - y0) * p + bow * 43)
      c.fillRect(x - size / 2, y - size / 2, size, size)
    }
  }
  frame(c, x1 - 8, y1 - 17, 16, 15, '#e8fffa', '#67b8ba', 3)
  frame(c, x1 - 4, y1 - 2, 8, 12, '#ffd57b', '#643a23')
}

function pull({ agent, battle: b }: EnemyLife, lock: GameScope, origin: { x: number; y: number }) {
  const start = foeAnchor(b.combat.agents.length, agent.index)
  present(lock, {
    id: 'nightline/unplug',
    duration: 1.84,
    start(a) {
      a.after(0.33, () => clickReceiver(true))
      a.after(0.88, () => clickReceiver())
    },
    step({ activity, pressed }) {
      if (activity.elapsed > 0.5 && pressed.has('ok')) activity.finish()
    },
    draw(c, a) {
      const t = a.elapsed,
        incoming = clamp(t / 0.34),
        pull = clamp((t - 0.42) / 0.54) ** 2
      const stretch = incoming * (1 - pull),
        fade = clamp((1.84 - t) * 6)
      const x = Math.round(start.x + (origin.x - start.x) * stretch),
        y = Math.round(start.y + (origin.y - start.y) * stretch)
      if (t < 1) {
        const scale = 1 - pull * 0.85
        c.save()
        c.translate(t < 0.34 ? origin.x : x, t < 0.34 ? origin.y : y)
        c.rotate(-pull * 0.55)
        c.scale(scale, scale)
        frame(c, -82, -14, 164, 29, '#ffe291', '#151321')
        text(c, b.i18n.t('relay.flee'), 0, 1, 18, '#fff', 'center', 154)
        c.restore()
        cord(c, start.x - 18, start.y, x + Math.round(58 * stretch), y - 16, t)
      }
      if (t >= 0.34 && t < 0.87) {
        for (let i = 0; i < 12; i++) {
          const theta = (i * Math.PI) / 6,
            v = (t - 0.34) * 136
          glint(c, origin.x + Math.cos(theta) * v, origin.y + Math.sin(theta) * v, 4, '#ffe682')
        }
      }
      if (t > 0.58) {
        c.globalAlpha = fade * clamp((t - 0.58) * 8)
        frame(c, 25, 373, 435, 38, '#ffcb6a', '#040718', 2)
        text(c, b.i18n.t('relay.pulled'), 243, 392, 18, '#fff1c3', 'center', 410)
      }
    },
  })
}

/** @brief 解除时整个临时 UI、演出和监听一次性撤销。先接通回线也能完全避开这次拦截。 */
export function keepLine(life: EnemyLife) {
  const { battle: b, scope, agent } = life
  const lock = scope.fork()
  const release = () => {
    if (agent.memory.get('caught')) agent.memory.set('freed', true)
    lock.dispose()
  }
  lock.on('action:result', ({ data }) => {
    if (data.battle !== b) return
    const cmd = data.result.plan.command
    if (cmd.kind === 'act' && cmd.index === 1 && typeof cmd.data === 'number' && cmd.data >= 2) release()
  })
  lock.on('enemy:leave', ({ data }) => {
    if (data.battle === b) release()
  })
  lock.on(
    'menu:open',
    () => {
      // 页面创建好以后才知道按钮在当前皮肤中的实际位置。
      lock.on(
        'menu:after',
        () => {
          const slot = b.buttons.find((s) => s.opt.key === 'flee')
          if (!slot) return
          agent.memory.set('caught', true)
          b.commands.patch(
            (entries, ctx) =>
              ctx.path.includes('mercy')
                ? entries
                    .filter((n) => n.key !== 'flee')
                    .map((n) => (n.key === 'spare' ? { ...n, hint: '@relay.unplug' } : n))
                : entries,
            lock,
          )
          b.menuEffects.patch(
            (menu, ctx) => (ctx.stage === 'command' ? { ...menu, hint: '@relay.unplug' } : menu),
            lock,
          )
          pull(life, lock, { x: slot.x + Math.min(116, slot.w / 2), y: slot.y + slot.h / 2 })
        },
        { target: 'mercy', when: (e) => e.data.battle === b, once: true },
      )
    },
    { target: 'mercy', when: (e) => e.data.battle === b, once: true },
  )
}
