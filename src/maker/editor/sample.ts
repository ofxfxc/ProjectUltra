/** @file 在独立试战里按当前编辑内容取景。使用真实选单、结算、轨道、气泡分页和画笔。 */
import { Game, I18n, type Encounter } from '../../engine/index.ts'
import {
  drawBattle,
  layers,
  styles,
  enemySlots,
  enemyPlacement,
  playerMessages,
  prepareSpeech,
  type LookPart,
  type Skin,
} from '../../player/index.ts'
import { translator } from './labels.ts'
import { castSample, type ActFocus } from './act-sample.ts'
import { phaseLimits, stageEffects } from './phase-sample.ts'
import { ListSample } from './list-sample.ts'
import { GaugeSample } from './gauge-sample.ts'
import { motion } from '../../player/effects/motion.ts'
import { firstBattle, hasLineup, onstage } from '../project/lineups.ts'
import { firstId, phraseKey } from '../project/members.ts'
import { showNotices } from '../project/notices.ts'
import { moveKey } from '../project/reactions.ts'
import { makeGame } from '../project/game.ts'
import type { Draft } from '../project/draft.ts'

const none = new Set<string>()
const ok = new Set(['ok'])

/** @brief 只有取景状态随面板保留。示例中的 TP、伤害、饶恕进度和对白页不会进入剧本。 */
export class LookSample {
  who = firstId
  battle = firstBattle
  part: LookPart = 'gauge'
  plain = false
  speakerRule = 0
  lookRule = 0
  remaining?: number
  phase = 0
  /** @brief 效果说明审阅页，从 1 开始，仅供静帧预览。 */
  captionPage = 1
  /** @brief 面板试镜使用的队员下标，只影响这次模拟。 */
  cardIndex = 0
  cardWard = 26
  /** @brief 战斗页的临时取景，与外观页的数值和试战开局彼此隔离。 */
  transition?: { phase: number; hp: number; mercy: number; after: boolean }
  tired = false
  sealed = false
  action?: ActFocus
  readonly gauge = new GaugeSample()
  readonly list = new ListSample()
  alone = false
  showAnchors = false
  /** @brief 仅在站位面板预演指定弹幕开框后的画面，-1 为常规菜单。 */
  blockingWave = -1
  readonly anchors: { id: string; x: number; y: number; scale: number }[] = []

  /** @brief 目标预览的生命与饶恕互不推算。低于 1 HP 会使目标退场，故保留最后一点。 */
  health(maximum: number) {
    return Math.max(1, Math.min(maximum, this.remaining ?? maximum))
  }
  at: Record<LookPart, number> = {
    gauge: 62,
    card: 24,
    target: 42,
    aim: 0,
    list: 24,
    strike: 70,
    bubble: 1,
  }

  /** @brief 向前预演到指定动作，使用完立即回收临时游戏。 */
  inspect<T>(draft: Draft, render: (battle: Encounter) => T): T {
    // 示例中的队员动作只用于取景，避免触发作者编写的应对策略。
    const wave = this.showAnchors ? Math.min(this.blockingWave, draft.waves.length - 1) : -1
    const id = hasLineup(draft, this.battle) ? this.battle : firstBattle
    draft = castSample(draft, id, this.who)
    const cast = onstage(draft, id)
    const index = Math.max(
      0,
      cast.findIndex((a) => a.key === this.who),
    )
    const { key, role } = cast[index]
    const rule = role.tactics?.rules.find((r) => r.id === (this.lookRule || this.speakerRule))
    const line = phraseKey(key, rule ? moveKey(rule.id) : 'taunt')
    const project = makeGame(
      this.plain
        ? {
            ...draft,
            look: undefined,
            localLook: undefined,
            foes: draft.foes?.map((foe) => ({ ...foe, localLook: undefined })),
          }
        : draft,
      this.lookRule && !this.plain ? { lookPreview: { actor: key, rule: this.lookRule } } : undefined,
    )
    if (wave < 0 && this.part === 'card') {
      const index = Math.min(this.cardIndex, project.heroes.length - 1)
      const lead = project.heroes[index],
        maxHp = lead.maxHp ?? lead.hp
      const hp = Math.max(project.heroes.length === 1 ? 1 : 0, Math.round((maxHp * this.at.card) / 100))
      project.heroes[index] = { ...lead, maxHp, hp }
    }
    const scene = project.encounters[id]
    scene.tp = this.part === 'list' ? this.at.list : this.at.gauge
    // 防御只用于推进预演，不应把预览的 TP 人为增加 32。
    if (
      wave >= 0 ||
      this.part === 'target' ||
      this.part === 'aim' ||
      this.part === 'bubble' ||
      this.part === 'list'
    )
      scene.rules = { ...scene.rules, defendTP: 0 }
    scene.enemies = scene.enemies.map((e, i) => ({
      ...e,
      moves: undefined,
      reserve: this.alone && i !== index,
    }))
    scene.coordinate = undefined
    if (wave < 0 && (this.part === 'target' || this.part === 'aim')) {
      const { stage, floor, cap } = phaseLimits(role, this.phase)
      const e = scene.enemies[index]
      e.opening = {
        stage,
        hp: Math.max(floor, this.health(e.hp)),
        mercy: Math.min(cap, this.at.target),
        fatigue: this.tired ? (e.fatigueLimit ?? 100) : 0,
      }
      e.openingStatuses = stageEffects(e, stage)
    }
    if (wave < 0 && this.part === 'gauge') this.gauge.setup(scene, index)
    scene.strategy = (ctx) =>
      ctx.index === index
        ? {
            wave: Math.max(0, wave),
            lines:
              wave >= 0
                ? undefined
                : [{ text: '@' + line, voice: role.enemyVoice, speed: draft.rate, hold: 0.78 }],
          }
        : undefined
    const tr = new I18n(project.locale, playerMessages, project.locales)
    const game = new Game(project, undefined, tr, { role: 'trial' })
    try {
      const battle = game.encounter(id)
      if (wave < 0 && this.part === 'card') {
        const name = translator(draft.locale)('actBook.shield')
        const size = battle.combat.party.length
        const partner = (Math.min(this.cardIndex, size - 1) + 1) % size
        if (this.cardWard)
          battle.combat.affect('party', partner, {
            id: 'preview_ward',
            name,
            turns: 3,
            shield: this.cardWard,
          })
      }
      if (this.part === 'target' && rule?.notice)
        showNotices(battle.scope, draft, { actor: key, rule: rule.id })
      if (wave >= 0) openBox(battle)
      else if (this.part === 'list') this.list.open(battle, draft, key, index)
      else this.arrange(battle, index)
      return render(battle)
    } finally {
      game.dispose()
    }
  }

  private arrange(b: Encounter, index: number) {
    switch (this.part) {
      case 'gauge':
        this.gauge.open(b, index)
        break
      case 'aim':
      case 'target': {
        const c = b.combat
        if (this.sealed)
          c.affect('enemy', index, { id: 'preview_seal', name: '@ui.tether', turns: 1, seal: 'spare' })
        b.choose(b.options.findIndex((o) => o.id === 0))
        b.focus(b.options.findIndex((o) => o.id === index && o.side === 'enemy'))
        break
      }
      case 'strike':
        planTeam(b, 'attack', index)
        if (b.timing) b.step((b.timing.lead * this.at.strike) / 100, none, none)
        break
      case 'bubble':
        planTeam(b, 'defend')
        b.step(1 / 60, none, ok)
        break
    }
  }

  /** @brief 画到逻辑分辨率，在气泡变宽或缩短后将预览页收回至最后一页。 */
  draw(canvas: HTMLCanvasElement, theme: Skin, draft: Draft) {
    return this.inspect(draft, (b) => {
      const c = canvas.getContext('2d')!
      let pages = 1
      const posing = this.showAnchors && this.blockingWave >= 0
      if (!posing && this.part === 'bubble' && !b.speech) this.at.bubble = 1
      if (!posing && this.part === 'bubble' && b.speech) {
        prepareSpeech(c, b, theme.bubbles)
        pages = b.speech.pages
        this.at.bubble = Math.min(pages, this.at.bubble)
        for (let i = 1; i < this.at.bubble; i++) {
          b.step(0, none, ok)
          b.step(0, none, ok)
        }
        b.step(0, none, ok)
      }
      if (!posing && this.part === 'target') {
        styles.target.patch(b.scope, (s) => ({ ...s, captionPage: Math.max(0, this.captionPage - 1) }))
        layers.targetCaption.wrap(b.scope, (v, next) => {
          pages = Math.max(1, v.pages?.length ?? 0)
          next()
        })
      }
      motion(b, 0)
      const time = this.part === 'aim' ? (2 * Math.PI * (1 + this.at.aim / 100)) / 7 : 1.2
      drawBattle(c, b, time, theme)
      if (!posing && this.part === 'target') this.captionPage = Math.min(pages, this.captionPage)
      this.anchors.length = 0
      if (this.showAnchors) {
        c.save()
        for (const i of enemySlots(b)) {
          const { x, y, scale } = enemyPlacement(b, i, b.waveFrame?.open ?? 0)
          const id = b.combat.agents[i].id
          this.anchors.push({ id, x, y, scale })
          if (id !== this.who) continue
          const w = Math.round(90 * scale),
            h = Math.round(84 * scale)
          c.fillStyle = '#7fffe1'
          for (const sx of [-1, 1])
            for (const sy of [-1, 1]) {
              c.fillRect(x + w * sx, y + h * sy, -sx * 10, -sy * 2)
              c.fillRect(x + w * sx, y + h * sy, -sx * 2, -sy * 10)
            }
        }
        c.restore()
      }
      return pages
    })
  }
}

/** @brief 只走到真实的开框末帧。每次预览使用独立遭遇，拖动时不会改写地图、录像或战斗进度。 */
function openBox(b: Encounter) {
  planTeam(b, 'defend')
  for (let i = 0; i < 100 && b.stage !== 'command' && !b.finished; i++) {
    if (b.waveFrame?.phase === 'active') return
    b.step(1 / 60, none, b.stage === 'wave' ? none : ok)
  }
}
/** @internal 使用真实选令填满当前仍需行动的队员。后备、倒下和已经参与合击的成员自动跳过。 */
function planTeam(b: Encounter, kind: 'attack' | 'defend', target = 0) {
  for (let i = 0; i < b.combat.party.length && b.stage === 'command'; i++)
    if (!b.submit({ kind, target })) break
}
