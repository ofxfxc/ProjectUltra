/** @file 图集弹窗的独立工作副本。一次应用成为剧本历史中的一步，取消不修改原稿。 */
import {
  reviseSprite,
  routeLimits,
  type ArtRoute,
  type ArtBinding,
  type ArtSource,
} from '../../../author/index.ts'
import type { Draft } from '../../project/draft.ts'
import { scenery } from '../../project/atlas.ts'
import { projectiles } from '../../../chart/image.ts'
import { backdropRefs } from '../../project/backdrop.ts'
import { reelSprites } from '../../project/reel.ts'
import { assign, alias, register, resolveSource, removeSource } from '../../art/library.ts'
import type { Imported } from '../../art/files.ts'
import { cut, type Slice } from '../../art/grid.ts'
import { History } from '../history.ts'
import { subjects, type Subject } from './catalog.ts'
import { roles } from './motion.ts'
import type { Model } from './paper.ts'

/** @brief 可单独测试的美术操作，不读文件和 DOM。 */
export class Workspace {
  readonly original: Draft
  readonly history: History
  target: Subject
  action = 'idle'
  input = ''
  options: Subject[]
  constructor(original: Draft, requested: string) {
    this.original = original
    this.history = new History(original)
    this.options = subjects(original)
    this.target = this.options[0]
    this.select(requested)
  }
  get key() {
    return this.target.keys[0]
  }
  get book() {
    return this.history.draft.art
  }
  get current() {
    return resolveSource(this.book, this.target.keys)
  }
  get route() {
    return this.current?.binding.routes?.find((r) => r.input === this.input)
  }
  get model(): Model {
    const match = this.current
    const action = this.input ? 'event/' + this.input : this.action
    const tag = this.route?.clip
    const binding =
      match && this.input
        ? { ...match.binding, aliases: tag ? { [action]: tag } : undefined }
        : match?.binding
    return {
      target: this.target,
      action,
      source: match && binding && { binding, asset: match.row.asset },
    }
  }
  select(key: string) {
    if (key !== this.key) this.input = ''
    const before = this.target.part
    this.target = this.options.find((row) => row.keys[0] === key) ?? this.options[0]
    const actions = roles[this.target.part]
    if (this.target.part !== before || !actions.includes(this.action)) this.action = actions[0]
    this.history.split()
  }
  private rebuild() {
    this.options = subjects(this.history.draft)
    this.select(this.key)
    if (!this.current || this.current.inherited) this.input = ''
  }
  undo(redo = false) {
    this.history.move(redo)
    this.rebuild()
  }
  load(file: Imported) {
    if ('book' in file) {
      this.history.edit((d) => {
        d.art = file.book
      })
      this.rebuild()
      const first = this.options.find((item) => file.book.bindings[item.keys[0]])
      if (first && !this.current) this.select(first.keys[0])
    } else
      this.history.edit((d) => {
        assign(d, this.key, register(d, file.name, file.asset))
      })
  }
  bind(source: string) {
    this.history.edit((d) => assign(d, this.key, source))
    if (!source) this.rebuild()
  }
  change(fn: (binding: ArtBinding, row: ArtSource, d: Draft) => void, group?: string) {
    this.history.edit((d) => {
      const match = resolveSource(d.art, [this.key])
      if (match) fn(match.binding, match.row, d)
    }, group)
  }
  private setLink(binding: ArtBinding, tag: string) {
    const input = this.input
    if (!input) return alias(binding, this.action, tag)
    const records = binding.routes ?? []
    const previous = records.find((r) => r.input === input)
    if (previous && tag) previous.clip = tag
    else if (tag) {
      if (records.length >= routeLimits.routes) throw Error('art.routeLimit')
      binding.routes = [...records, { input, clip: tag }]
    } else {
      const remaining = records.filter((r) => r.input !== input)
      if (remaining.length) binding.routes = remaining
      else delete binding.routes
    }
  }
  editRoute(fn: (route: ArtRoute) => void) {
    this.change((b) => {
      const route = b.routes?.find((r) => r.input === this.input)
      if (route) fn(route)
    })
  }
  link(tag: string) {
    this.change((binding) => this.setLink(binding, tag))
  }
  write(name: string, edit: Slice) {
    if (!name) throw Error('art.tag')
    this.change((binding, row) => {
      row.asset = cut(row.asset, name, edit)
      this.setLink(binding, name)
    })
  }
  removeTag(name: string) {
    this.change((_, row, d) => {
      const clips = { ...row.asset.clips }
      if (!Object.hasOwn(clips, name) || Object.keys(clips).length < 2) throw Error('art.tag')
      for (const ref of projectiles(d.waves))
        if (ref.source === row.id && ref.clip === name) throw Error('art.shot')
      for (const ref of reelSprites(scenery(d)))
        if (ref.source === row.id && ref.clip === name) throw Error('art.reel')
      for (const ref of backdropRefs(d))
        if (ref.source === row.id && ref.clip === name) throw Error('art.backdrop')
      delete clips[name]
      if (Object.values(clips).some((clip) => clip.next === name)) throw Error('art.clip')
      row.asset = reviseSprite(row.asset, { clips })
      for (const binding of Object.values(d.art!.bindings)) {
        if (binding.source !== row.id) continue
        if (binding.routes?.some((r) => r.clip === name || r.stance === name)) throw Error('art.clip')
        for (const [key, value] of Object.entries(binding.aliases ?? {}))
          if (value === name) alias(binding, key, '')
      }
    })
  }
  remove() {
    const id = this.current?.row.id
    if (!id) return
    this.history.edit((d) => {
      for (const ref of reelSprites(scenery(d))) if (ref.source === id) throw Error('art.reel')
      for (const ref of backdropRefs(d)) if (ref.source === id) throw Error('art.backdrop')
      for (const ref of projectiles(d.waves)) if (ref.source === id) throw Error('art.shot')
      removeSource(d, id)
    })
    this.rebuild()
  }
}
