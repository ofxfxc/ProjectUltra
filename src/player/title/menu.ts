/** @file 开场和返回游戏时的页面内容。所有入口最终都由普通的 PanelStack 采样与确认。 */
import {
  PanelStack,
  type Game,
  type GameScope,
  type CustomPage,
  type CheckpointInfo,
  type Text,
  type Panel,
  type PanelEntry,
} from '../../engine/index.ts'
import { ControlPages } from '../controls/panels.ts'
import { visualModes } from '../visuals.ts'
import { fileRows, titlePages, type TitleActions } from './pages.ts'
import type { StoryProfile, SoundLevels } from './profile.ts'

const channels = ['music', 'effects', 'voice'] as const
const back: PanelEntry = { key: 'back', label: '@title.back', accept: (n) => n.back() }

function location(g: Game, id: string) {
  const key = 'map.' + id
  const name = g.i18n.t(key)
  return name === key ? id : name
}
export function fileName(g: Game, f: CheckpointInfo) {
  return f.state === 'ready' ? location(g, f.room) : g.i18n.t('point.' + f.state)
}

/** @brief 档位按当前页读取，静态帧不访问磁盘。跨页、重新打开或宿主主动通知时刷新。 */
export class TitleMenu {
  readonly stack: PanelStack
  readonly game: Game
  readonly host: TitleActions
  private readonly bindings?: ControlPages
  private slot = 0
  private cache = new Map<number, CheckpointInfo>()
  private target?: number
  constructor(g: Game, host: TitleActions, owner: GameScope) {
    this.game = g
    this.host = host
    this.stack = new PanelStack(g, (page) => this.content(page), owner)
    if (host.profile && host.controls)
      this.bindings = new ControlPages(this.stack, owner, host.profile, host.controls)
    this.refresh()
    owner.on('checkpoint:result', () => this.refresh())
    const key =
      host.mode === 'start' && this.file(this.slot).state === 'ready'
        ? 'continue'
        : host.mode === 'load'
          ? 'file/' + this.slot
          : undefined
    this.stack.open(titlePages[host.mode], key)
  }
  get offset() {
    return Math.floor(this.slot / fileRows) * fileRows
  }
  get count() {
    return this.game.checkpoints.count
  }
  get pages() {
    return Math.max(1, Math.ceil(this.count / fileRows))
  }
  refresh(follow = true) {
    this.cache.clear()
    if (follow || this.slot >= this.count) this.slot = Math.max(0, this.game.checkpoints.selected)
  }
  private file(index: number) {
    let info = this.cache.get(index)
    if (!info) {
      info = this.count ? this.game.checkpoints.inspect(index) : { state: 'unavailable', slot: index }
      this.cache.set(index, info)
    }
    return info
  }
  private part() {
    const n = Math.min(fileRows, Math.max(0, this.count - this.offset))
    return Array.from({ length: n }, (_, i) => this.file(this.offset + i))
  }
  preview(key?: string) {
    if (key === 'continue') return this.file(this.slot)
    if (this.stack.page === titlePages.confirm && this.target !== undefined)
      return this.file(this.target)
    if (this.stack.page === titlePages.load && key?.startsWith('file/'))
      return this.part().find((f) => key === 'file/' + f.slot)
  }
  private home(start: boolean): Panel {
    const { host } = this
    const items: PanelEntry[] = []
    if (!start) items.push({ key: 'resume', label: '@title.resume', accept: (n) => n.close() })
    const fresh: PanelEntry = {
      key: 'new',
      label: '@title.new',
      accept: (n) => {
        if (start) n.close()
        else {
          this.target = undefined
          n.open(titlePages.confirm)
        }
      },
    }
    if (start) items.push(fresh)
    if (this.count || host.transfer)
      items.push({
        key: 'continue',
        label: start ? '@title.continue' : '@title.load',
        accept: (n) => {
          this.refresh()
          n.open(titlePages.load, 'file/' + this.slot)
        },
      })
    if (host.profile || this.canSwitch)
      items.push({ key: 'options', label: '@title.options', accept: (n) => n.open(titlePages.options) })
    if (start && host.credits)
      items.push({ key: 'credits', label: '@title.credits', accept: () => host.credits!() })
    if (!start) items.push(fresh)
    return { title: '@title', items }
  }
  private get canSwitch() {
    return !!this.host.language && (this.host.languages?.length ?? 0) > 1
  }
  private options(): Panel {
    const { profile, languages, language } = this.host
    const items: PanelEntry[] = []
    if (this.canSwitch && languages && language) {
      const at = Math.max(
        0,
        languages.findIndex((l) => l.id === this.game.i18n.locale),
      )
      items.push({
        key: 'language',
        label: '@title.language',
        meta: literal(languages[at].label),
        adjustable: true,
        accept: ({ step = 1 }) =>
          language(languages[(at + step + languages.length) % languages.length].id),
      })
    }
    if (profile) {
      for (const b of channels) items.push(this.bus(profile, b))
      if (this.bindings) items.push(this.bindings.touch())
      for (const key of ['motion', 'flashes'] as const) {
        const next = profile.visuals[key]
        items.push({
          key,
          label: '@title.' + key,
          meta: '@title.visual.' + next,
          hint: '@title.adjust.' + key,
          adjustable: true,
          accept: ({ step = 1 }) =>
            profile.visual(
              key,
              visualModes[(visualModes.indexOf(next) + step + visualModes.length) % visualModes.length],
            ),
        })
      }
    }
    if (this.bindings)
      items.push({
        key: 'controls',
        label: '@controls.name',
        hint: '@controls.hint',
        accept: (n) => n.open(titlePages.controls),
      })
    return { title: '@title.options', items }
  }
  private bus(profile: StoryProfile, b: keyof SoundLevels): PanelEntry {
    const level = Math.round(profile.levels[b] * 100)
    return {
      key: b,
      label: '@title.' + b,
      meta: level + '%',
      adjustable: true,
      accept: ({ step }) => {
        const next = level === 100 && !step ? 0 : level + 10 * (step ?? 1)
        profile.volume(b, next / 100)
      },
    }
  }
  private files(): Panel {
    const items: PanelEntry[] = this.part().map((f) => ({
      key: 'file/' + f.slot,
      label: { key: 'title.file', values: { slot: String(f.slot + 1).padStart(2, '0') } },
      meta: literal(fileName(this.game, f)),
      disabled: f.state !== 'ready',
      accept: (n) => {
        if (this.host.mode === 'start') this.host.load(f.slot)
        else {
          this.target = f.slot
          n.open(titlePages.confirm)
        }
      },
    }))
    const transfer = this.host.transfer
    if (transfer)
      items.push({ key: 'transfer', label: '@files.name', hint: '@files.hint', accept: transfer })
    return { title: '@title.load', items }
  }
  private ask(): Panel {
    const index = this.target
    const restart = index === undefined
    return {
      title: restart ? '@title.restart' : '@title.replace',
      items: [
        { ...back, key: 'keep', label: '@title.keep', hint: '@title.unsaved' },
        {
          key: 'discard',
          label: restart ? '@title.new' : '@title.load',
          hint: '@title.unsaved',
          accept: () => {
            if (restart) this.host.restart()
            else this.host.load(index)
          },
        },
      ],
    }
  }
  private content(page: CustomPage): Panel {
    switch (page) {
      case titlePages.start:
        return this.home(true)
      case titlePages.menu:
        return this.home(false)
      case titlePages.options:
        return this.options()
      case titlePages.load:
        return this.files()
      case titlePages.confirm:
        return this.ask()
      default:
        return this.bindings?.page(page) ?? { title: '', items: [] }
    }
  }
  /** @brief 左右键和触摸按钮也通过 panel:before，不直接绕过插件修改音量或选择语言。 */
  choose(key?: string, direction = 0) {
    return this.stack.choose(key, direction ? (direction < 0 ? -1 : 1) : undefined)
  }
  turn(step: number, landing: number | { lastPage: number } = 0) {
    if (this.pages <= 1) return
    const page = (Math.floor(this.slot / fileRows) + step + this.pages) % this.pages
    this.cache.clear()
    this.slot = page * fileRows
    // 首次聚焦就落在真正可见的目标上，避免跨组时路过的命令也触发事件。
    if (typeof landing === 'number') this.stack.seek(landing)
    else {
      const last = Math.max(0, (this.stack.view()?.items.length ?? 0) - 1)
      this.stack.seek(last - (last % landing.lastPage))
    }
  }
  get listening() {
    return this.bindings?.listening ?? false
  }
  back() {
    if (this.bindings?.cancel()) return
    if (this.stack.depth === 1 && this.host.mode === 'start') return
    this.stack.back()
  }
}
function literal(value: string): Text {
  return value.startsWith('@') ? '@' + value : value
}
