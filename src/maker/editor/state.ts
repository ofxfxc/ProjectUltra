/** @file 编辑选区、历史与保存。不会把输入框、播放器等 DOM 对象序列化。 */
import { isChannel, channelTitle } from '../project/channel-names.ts'
import type { BattleLook, LookPart } from '../../player/index.ts'
import type { Example } from '../examples/shelf.ts'
import { district, type District } from '../project/atlas.ts'
import { homeId } from '../project/route.ts'
import { fresh } from '../defaults.ts'
import { importFile } from '../files.ts'
import { firstBattle, hasLineup } from '../project/lineups.ts'
import { firstId, findRole } from '../project/members.ts'
import type { Draft } from '../project/draft.ts'
import type { Target } from '../project/placement.ts'
import type { Pane, Line } from './stage.ts'
import { LookSample } from './sample.ts'
import { Board } from './board.ts'
import { History } from './history.ts'
import { translator } from './labels.ts'

const store = 'ultra:maker:pier:1'
function initial() {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(store)
  } catch {
    return fresh()
  }
  if (raw)
    try {
      return importFile(raw)
    } catch {
      return fresh()
    }
  return fresh()
}

/** @brief 编辑状态与当前显示的取景点。选中哪个格子不计作剧本修改。 */
export class Session {
  /** @brief 选项的值保持字母，只改可见标题。可直接用作 options 的回调。 */
  channel = (key: string) => (isChannel(key) ? channelTitle(this.draft, key) : key)
  readonly board = new Board()
  readonly sample = new LookSample()
  private readonly primary = new History(initial())
  readonly copies = new Map<Example, History>()
  private selected?: Example
  get example() {
    return this.selected
  }
  get temporary() {
    return !!this.selected
  }
  get history() {
    return this.selected ? this.copies.get(this.selected)! : this.primary
  }
  pane: Pane = 'story'
  target: Target = 'spawn'
  line: Line = 'hello'
  index = 0
  column = 2
  saved = false
  refresh: (full: boolean) => void = () => {}
  get draft() {
    return this.history.draft
  }
  /** @brief 当前地图的读取入口。草稿始终指向整部作品。 */
  get page(): District {
    return district(this.draft, this.board.room) ?? this.draft
  }

  /** @brief 在历史副本上只修改选中地图，可同时重接指向此处的引用。 */
  editPage(change: (page: District, draft: Draft) => void, group?: string) {
    const room = this.board.room
    this.edit((d) => {
      const page = district(d, room)
      if (page) change(page, d)
    }, group)
  }

  /** @brief 切图是浏览操作。结束旧笔画和选择，保留编辑页签。 */
  focusRoom(id: string, selected?: string) {
    if (!district(this.draft, id)) return false
    this.history.split()
    const { floor, editing } = this.board
    this.board.reset(id)
    this.board.floor.editing = floor.editing
    if (selected !== undefined) {
      this.board.id = selected
      this.board.floor.editing = false
    } else if (editing) this.board.id = this.page.pieces?.[0]?.id ?? ''
    this.target = 'spawn'
    this.refresh(true)
    return true
  }

  /** @brief 只保留选中的编号，撤销、重做或换位后重新取得对应的角色实例。 */
  get battle() {
    return this.sample.battle
  }
  set battle(id: string) {
    this.sample.battle = id
  }
  foe = firstId
  personal = false
  /** @brief 以稳定编号指向本人的招式。调整列表次序或复制时不会跟错对象。 */
  moveLook(draft = this.draft) {
    return this.role(draft).tactics?.rules.find((r) => r.id === this.sample.lookRule)
  }
  /** @brief 选敌、行动列表与气泡绑定本人。招式也能影响 TP 和判定。 */
  individual(part: LookPart = this.sample.part) {
    return (
      (this.personal || !!this.moveLook()) && (part === 'target' || part === 'bubble' || part === 'list')
    )
  }
  look(draft = this.draft, part: LookPart = this.sample.part): BattleLook | undefined {
    const move = this.moveLook(draft)
    if (move) return move.look
    return this.individual(part) ? this.role(draft).localLook : draft.look
  }
  setLook(draft: Draft, value: BattleLook) {
    const move = this.moveLook(draft)
    if (move) move.look = value
    else if (this.individual()) this.role(draft).localLook = value
    else draft.look = value
  }
  role(draft = this.draft) {
    return findRole(draft, this.foe) ?? draft
  }
  focusFoe(id: string) {
    this.history.split()
    this.foe = id
    this.sample.who = id
    this.sample.remaining = undefined
    this.sample.phase = 0
    this.sample.tired = false
    this.sample.sealed = false
    this.sample.speakerRule = 0
    this.sample.lookRule = 0
    this.sample.at.bubble = 1
    this.sample.list.reset()
    this.sample.captionPage = 1
  }
  get score() {
    return this.draft.waves[this.index]
  }
  get tr() {
    return translator(this.draft.locale)
  }

  persist() {
    if (this.temporary) {
      this.saved = false
      return
    }
    try {
      localStorage.setItem(store, JSON.stringify(this.draft))
      this.saved = true
    } catch {
      this.saved = false
    }
  }
  private change(full: boolean) {
    if (!district(this.draft, this.board.room)) {
      this.board.reset(homeId)
      this.target = 'spawn'
    }
    if (!hasLineup(this.draft, this.battle)) this.battle = firstBattle
    if (!findRole(this.draft, this.foe)) this.focusFoe(firstId)
    if (this.sample.lookRule && !this.moveLook()) this.sample.lookRule = 0
    this.sample.plain = false
    this.index = Math.min(this.index, this.draft.waves.length - 1)
    this.persist()
    this.refresh(full)
  }
  replace(draft: Draft) {
    this.history.replace(draft)
    this.selectStory()
    this.change(true)
  }

  /** @brief 范例和原稿各有一套撤销记录和试玩档。只在首次进入时生成范例，临时副本不进浏览器缓存。 */
  swap(item?: Example) {
    this.history.split()
    if (item && !this.copies.has(item))
      this.copies.set(item, new History(item.create(this.draft.locale)))
    this.selected = item
    this.selectStory()
    if (item && this.draft.art) this.pane = 'story'
    else if (item && this.draft.map.ground) {
      this.pane = 'map'
      this.board.floor.editing = true
    } else if (item && this.draft.pieces?.length) {
      this.pane = 'map'
      this.board.id = this.draft.pieces[0].id
    }
    this.change(true)
  }

  private selectStory() {
    this.personal = false
    this.battle = firstBattle
    this.sample.alone = false
    this.board.reset()
    this.focusFoe(firstId)
    this.index = 0
    this.column = 2
    this.line = 'hello'
    this.pane = 'story'
    this.target = 'spawn'
  }
  edit(update: (d: Draft) => void, group?: string) {
    if (this.history.edit(update, group)) this.change(!group)
  }
  undo(redo = false) {
    if (this.history.move(redo)) this.change(true)
  }
}
