/** @file 在独立试战里准备四个取景点。使用真实选单、结算、轨道、气泡分页和画笔。 */
import { Game, I18n, type Encounter } from '../../engine/index.ts'
import {
  drawBattle,
  playerMessages,
  prepareSpeech,
  type LookPart,
  type Skin,
} from '../../player/index.ts'
import { motion } from '../../player/effects/motion.ts'
import { remarks, moveKey } from '../project/reactions.ts'
import { makeGame } from '../project/game.ts'
import type { Draft } from '../project/draft.ts'

const none = new Set<string>()
const ok = new Set(['ok'])

/** @brief 只有取景状态随面板保留。示例中的 TP、伤害、饶恕进度和对白页不会进入剧本。 */
export class LookSample {
  part: LookPart = 'gauge'
  plain = false
  speakerRule = 0
  remaining?: number
  tired = false

  /** @brief 目标预览的生命与饶恕互不推算。低于 1 HP 会使目标退场，故保留最后一点。 */
  health(maximum: number) {
    return Math.max(1, Math.min(maximum, this.remaining ?? maximum))
  }
  at: Record<LookPart, number> = { gauge: 62, target: 42, strike: 70, bubble: 1 }

  /** @brief 向前预演到指定动作，使用完立即回收临时游戏。 */
  inspect<T>(draft: Draft, render: (battle: Encounter) => T): T {
    // 示例中的队员动作只用于取景，避免触发作者编写的应对策略。
    const tag = draft.locale
    const text =
      this.part === 'bubble' && this.speakerRule
        ? remarks(draft, tag)[moveKey(this.speakerRule)]
        : undefined
    const lines =
      text === undefined
        ? draft.lines
        : {
            ...draft.lines,
            [tag]: { ...draft.lines[tag], taunt: text },
          }
    const project = makeGame({
      ...draft,
      lines,
      tactics: undefined,
      look: this.plain ? undefined : draft.look,
    })
    project.encounters.dusk.tp = this.at.gauge
    const tr = new I18n(project.locale, playerMessages, project.locales)
    const game = new Game(project, undefined, tr, { role: 'trial' })
    try {
      const battle = game.encounter('dusk')
      this.arrange(battle)
      return render(battle)
    } finally {
      game.dispose()
    }
  }

  private arrange(b: Encounter) {
    const def = { kind: 'defend', target: 0 } as const
    switch (this.part) {
      case 'gauge':
        // 用第二个行动展示开销，包含余额不足时的反馈。
        b.choose(1)
        b.choose(0)
        b.focus(1)
        break
      case 'target': {
        const c = b.combat
        c.plan(def)
        c.plan(def)
        c.resolve()
        const mercy = this.at.target
        const hp = c.enemies[0].hp
        c.respond(0, { damage: hp - this.health(hp), mercy, fatigue: this.tired ? 100 : 0 })
        c.endWave()
        b.choose(0)
        break
      }
      case 'strike':
        b.submit({ kind: 'attack', target: 0 })
        b.submit({ kind: 'attack', target: 0 })
        if (b.timing) b.step((b.timing.lead * this.at.strike) / 100, none, none)
        break
      case 'bubble':
        b.submit(def)
        b.submit(def)
        b.step(1 / 60, none, ok)
        break
    }
  }

  /** @brief 画到逻辑分辨率，在气泡变宽或缩短后将预览页收回至最后一页。 */
  draw(canvas: HTMLCanvasElement, theme: Skin, draft: Draft) {
    return this.inspect(draft, (b) => {
      const c = canvas.getContext('2d')!
      let pages = 1
      if (this.part === 'bubble' && !b.speech) this.at.bubble = 1
      if (this.part === 'bubble' && b.speech) {
        prepareSpeech(c, b, theme.bubbles)
        pages = b.speech.pages
        this.at.bubble = Math.min(pages, this.at.bubble)
        for (let i = 1; i < this.at.bubble; i++) {
          b.step(0, none, ok)
          b.step(0, none, ok)
        }
        b.step(0, none, ok)
      }
      motion(b, 0)
      drawBattle(c, b, 1.2, theme)
      return pages
    })
  }
}
