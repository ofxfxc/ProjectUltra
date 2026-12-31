/** @file 施法试镜。通过真实选单进入，配置值、时间和施法结果只属于临时游戏。 */
import { Game, I18n, type Encounter } from '../../../engine/index.ts'
import { playerMessages } from '../../../player/index.ts'
import { makeGame } from '../../project/game.ts'
import { hasLineup, firstBattle } from '../../project/lineups.ts'
import { makeStatus } from '../../project/acts.ts'
import type { Draft, Locale } from '../../project/draft.ts'
import type { CrewBook } from './book.ts'

export interface Rehearsal {
  locale: Locale
  battle: string
  tp?: number
  hp: number
  target: number
  tired: boolean
  aim: boolean
  enemy: boolean
}
const empty = new Set<string>()

/** @brief 预演使用当前选中的角色。临时试用未学技能只改变生成的角色，旧菜单排列保持不变。 */
export class CrewTrial {
  readonly game: Game
  readonly battle: Encounter
  readonly borrowed: boolean
  readonly seat: number
  readonly index: number
  readonly targets: string[]
  readonly target: number
  readonly available: number
  readonly cost: number
  private rolling = false
  constructor(d: Draft, b: CrewBook, r: Rehearsal) {
    const selected = b.tab === 'spell' ? b.spell : undefined
    const draft = b.preview(d, r.locale)
    this.seat = b.seat
    this.borrowed = !!selected && !b.member.spells.includes(selected.id)
    if (selected && this.borrowed) {
      const members = b.crew.members.slice()
      members[b.seat] = { ...b.member, spells: [...b.member.spells, selected.id] }
      draft.crew = { ...b.crew, members }
    }
    const project = makeGame(draft)
    const id = hasLineup(draft, r.battle) ? r.battle : firstBattle
    const spec = project.encounters[id]
    if (r.tp !== undefined) spec.tp = r.tp
    const tr = new I18n(project.locale, playerMessages, project.locales)
    const game = (this.game = new Game(project, undefined, tr, { role: 'trial' }))
    try {
      for (const h of game.party) h.hp = Math.max(1, Math.ceil((h.hp * r.hp) / 100))
      const battle = (this.battle = game.encounter(id))
      const c = battle.combat
      const party = selected?.side === 'party' || (b.tab === 'status' && !r.enemy)
      this.targets = (party ? c.party : c.enemies).map((h) => tr.resolve(h.name))
      this.target = Math.max(0, Math.min(this.targets.length - 1, r.target))
      if (b.tab === 'status' && b.status)
        c.affect(party ? 'party' : 'enemy', this.target, makeStatus('crew', b.status))
      if (selected && r.tired && !party)
        c.affect('enemy', this.target, {
          id: 'trial_tired',
          name: '@hint.tired',
          turns: 1,
          awareness: 'tired',
        })
      for (let i = 0; i < this.seat; i++) if (!battle.submit({ kind: 'defend', target: 0 })) break
      const h = c.party[this.seat]
      const spells = draft.crew!.members[this.seat].spells
      this.index = selected ? h.skills.length - spells.length + spells.indexOf(selected.id) : -1
      this.available = c.availableTP
      this.cost = h.skills[this.index]?.cost ?? 0
      if (selected && c.actor === this.seat) {
        battle.choose(battle.options.findIndex((o) => o.id === 2))
        const option = battle.options.findIndex((o) => o.id === this.index)
        battle.focus(option)
        if (r.aim && this.available >= this.cost) {
          battle.choose(option)
          if (battle.stage === 'target')
            battle.focus(battle.options.findIndex((o) => o.id === this.target))
        }
      }
    } catch (e) {
      game.dispose()
      throw e
    }
  }
  get command() {
    return { kind: 'magic' as const, index: this.index, target: this.target }
  }
  /** @brief 只含排在施法者前面的防御与本次魔法，尚未选择的队员不计入这次试算。 */
  forecast() {
    if (this.index < 0 || this.battle.combat.actor !== this.seat) return
    return this.battle.combat.previewTurn(this.command)
  }
  /** @brief 其余成员通过正常选令补齐防御。不运行下一轮的弹幕与剧情。 */
  play() {
    const b = this.battle
    if (this.rolling || !this.forecast() || !b.submit(this.command)) return false
    for (let i = this.seat + 1; i < b.combat.party.length && b.stage === 'command'; i++)
      if (!b.submit({ kind: 'defend', target: 0 })) break
    return (this.rolling = b.stage === 'log')
  }
  step() {
    if (!this.rolling) return false
    this.battle.step(1 / 60, empty, empty)
    return (this.rolling = this.battle.stage === 'log')
  }
  dispose() {
    this.game.dispose()
  }
}
