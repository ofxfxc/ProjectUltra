/** @file 队伍编辑事务。技能引用按编号保存，各人的施法顺序和休息席独立。 */
import { Journal } from '../journal.ts'
import { languages, type Draft, type Locale } from '../../project/draft.ts'
import type { Translation } from '../../project/schema.ts'
import { maxStatuses, type StatusSpec } from '../../project/act-set.ts'
import {
  seats,
  newCrew,
  newMember,
  maxSpells,
  type Crew,
  type Spell,
  type CrewMember,
} from '../../project/crew/model.ts'
import { readCrew, spellIssue } from '../../project/crew/read.ts'

export const tabs = ['member', 'spell', 'status'] as const
export type Tab = (typeof tabs)[number]
interface Frame {
  crew: Crew
  names: Record<'hero' | 'friend', Translation>
  seat: number
  spell: number
  status: number
  tab: Tab
}
const text = (zh = '', en = '', ja = ''): Translation => ({ 'zh-CN': zh, en, ja })
function firstFree(list: readonly { id: number }[]) {
  let id = 1
  while (list.some((a) => a.id === id)) id++
  return id
}
function label(f: Frame, i: number) {
  return i === 0 ? f.names.hero : i === 1 ? f.names.friend : f.crew.members[i].name!
}
function school(s: Spell, side: Spell['side']) {
  if (s.side === side) return
  s.side = side
  delete s.damage
  delete s.fatigue
  delete s.mercy
  delete s.freeze
  delete s.heal
  delete s.cleanse
  if (side === 'pacify') {
    delete s.apply
    delete s.dispel
  } else if (!s.apply && !s.dispel) {
    if (side === 'party') s.heal = 30
    else s.damage = 24
  }
}
function memberOf(f: Frame) {
  return f.crew.members[f.seat]
}
function rowOf(f: Frame) {
  return f.crew.spells.find((a) => a.id === f.spell)
}
function effectOf(f: Frame) {
  return f.crew.statuses.find((a) => a.id === f.status)
}
function next<T extends { id: number }>(list: T[], at: number) {
  return list[Math.min(list.length - 1, Math.max(0, at))]?.id ?? 0
}

/** @brief 一次应用只提交一笔全局历史。变更人数不改写已保存的休息席。 */
export class CrewBook extends Journal<Frame> {
  constructor(d: Draft) {
    const crew = structuredClone(d.crew ?? newCrew())
    const name = (k: 'hero' | 'friend') => text(d.lines['zh-CN'][k], d.lines.en[k], d.lines.ja[k])
    super({
      crew,
      names: { hero: name('hero'), friend: name('friend') },
      seat: 0,
      spell: next(crew.spells, 0),
      status: next(crew.statuses, 0),
      tab: 'member',
    })
  }
  get crew() {
    return this.state.crew
  }
  get seat() {
    return this.state.seat
  }
  get member() {
    return memberOf(this.state)
  }
  get spell() {
    return rowOf(this.state)
  }
  get status() {
    return effectOf(this.state)
  }
  get tab() {
    return this.state.tab
  }
  name(i: number, tag: Locale) {
    return label(this.state, i)[tag]
  }
  /** @brief 仅更改光标。回到此快照时，仍能找到正在编写的那一项。 */
  focus(seat: number) {
    if (!Number.isInteger(seat) || seat < 0 || seat >= this.crew.count) return false
    this.split()
    this.state.seat = seat
    if (this.tab === 'member') this.state.spell = this.member.spells[0] ?? this.state.spell
    return true
  }
  pick(tab: Tab, id?: number) {
    this.split()
    const f = this.state
    if (tab === 'member' && id !== undefined && f.seat !== id) {
      if (!Number.isInteger(id) || id < 0 || id >= this.crew.count) return false
      f.seat = id
      f.spell = this.member.spells[0] ?? f.spell
    }
    if (tab === 'spell' && id !== undefined) {
      if (!this.crew.spells.some((s) => s.id === id)) return false
      f.spell = id
    }
    if (tab === 'status' && id !== undefined) {
      if (!this.crew.statuses.some((s) => s.id === id)) return false
      f.status = id
    }
    f.tab = tab
    return true
  }
  private write(run: (f: Frame) => void, group?: string) {
    const copy = structuredClone(this.state)
    run(copy)
    return this.commit(copy, group)
  }
  resize(count: number) {
    if (count === this.crew.count || !Number.isInteger(count) || count < 1 || count > seats.length)
      return false
    return this.write((f) => {
      f.crew.count = count
      const list = f.crew.members
      while (list.length < count) list.push(newMember(list.length))
      f.seat = Math.min(count - 1, f.seat)
    })
  }
  rename(tag: Locale, v: string) {
    return this.write((f) => (label(f, f.seat)[tag] = v), 'name-' + tag)
  }
  change(edit: (m: CrewMember) => void, group?: string) {
    return this.write((f) => edit(memberOf(f)), group)
  }
  editSpell(edit: (s: Spell) => void, group?: string) {
    if (!this.spell) return false
    return this.write((f) => edit(rowOf(f)!), group)
  }
  editStatus(edit: (s: StatusSpec) => void, group?: string) {
    if (!this.status) return false
    return this.write((f) => edit(effectOf(f)!), group)
  }
  side(value: Spell['side']) {
    return this.editSpell((s) => school(s, value))
  }
  /** @brief 新技能立即放在当前队员指令末尾。复制时沿用共享状态，绝不复制旧编号。 */
  addSpell(copy = false) {
    if (this.crew.spells.length >= maxSpells || (copy && !this.spell)) return false
    return this.write((f) => {
      const id = firstFree(f.crew.spells)
      const s: Spell = copy
        ? { ...structuredClone(rowOf(f)!), id }
        : { id, name: text('折光', 'Refraction', '屈折'), cost: 16, side: 'enemy', damage: 24 }
      f.crew.spells.push(s)
      memberOf(f).spells.push(id)
      f.spell = id
      f.tab = 'spell'
    })
  }
  dropSpell() {
    const i = this.crew.spells.findIndex((s) => s.id === this.state.spell)
    if (i < 0) return false
    return this.write((f) => {
      for (const m of f.crew.members) m.spells = m.spells.filter((v) => v !== f.spell)
      f.crew.spells.splice(i, 1)
      f.spell = next(f.crew.spells, i)
    })
  }
  learn(seat: number, id: number, known: boolean) {
    if (
      !Number.isInteger(seat) ||
      seat < 0 ||
      seat >= this.crew.count ||
      !this.crew.spells.some((s) => s.id === id)
    )
      return false
    if (this.crew.members[seat].spells.includes(id) === known) return false
    return this.write((f) => {
      const member = f.crew.members[seat]
      if (known) member.spells.push(id)
      else member.spells = member.spells.filter((v) => v !== id)
    })
  }
  move(id: number, direction: -1 | 1) {
    const i = this.member.spells.indexOf(id),
      j = i + direction
    if (i < 0 || j < 0 || j >= this.member.spells.length) return false
    return this.write((f) => {
      const list = memberOf(f).spells
      list.splice(i, 1)
      list.splice(j, 0, id)
      f.spell = id
    })
  }
  addStatus(copy = false) {
    if (this.crew.statuses.length >= maxStatuses || (copy && !this.status)) return false
    return this.write((f) => {
      const id = firstFree(f.crew.statuses)
      const s: StatusSpec = copy
        ? { ...structuredClone(effectOf(f)!), id }
        : { id, name: text('纸甲', 'Paper armor', '紙の鎧'), turns: 2, shield: 16 }
      f.crew.statuses.push(s)
      f.status = id
      f.tab = 'status'
    })
  }
  get references() {
    const id = this.state.status
    return this.crew.spells.filter((s) => s.apply === id || s.dispel === id)
  }
  dropStatus() {
    const i = this.crew.statuses.findIndex((s) => s.id === this.state.status)
    if (i < 0 || this.references.length) return false
    return this.write((f) => {
      f.crew.statuses.splice(i, 1)
      f.status = next(f.crew.statuses, i)
    })
  }
  get issue() {
    for (const s of this.crew.spells) {
      const reason = spellIssue(s)
      if (reason) return { id: s.id, reason } as const
    }
  }
  /** @brief 临时版本只替换队伍和姓名，复用其他只读资源。 */
  preview(d: Draft, locale: Locale = d.locale): Draft {
    const lines = { ...d.lines }
    for (const tag of languages)
      lines[tag] = { ...lines[tag], hero: this.name(0, tag), friend: this.name(1, tag) }
    return { ...d, crew: this.crew, lines, locale }
  }
  /** @brief 校验整个快照后提交，无修改的旧稿不附加默认队伍。 */
  save(d: Draft) {
    const crew = readCrew(this.crew)
    if (d.crew || JSON.stringify(crew) !== JSON.stringify(readCrew(newCrew()))) d.crew = crew
    const preview = this.preview(d)
    d.lines = preview.lines
  }
}
