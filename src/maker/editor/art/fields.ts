/** @file 维护面板选项与切片输入。选项只由已校验的工作副本生成。 */
import { backdropRefs } from '../../project/backdrop.ts'
import { projectiles } from '../../../chart/image.ts'
import { artBytes, artLimits, reviseSprite, type ArtBinding } from '../../../author/index.ts'
import { inspectGrid, sequence, type Slice } from '../../art/grid.ts'
import { input, select, options, setText, button, el } from '../dom.ts'
import { translator, type Label } from '../labels.ts'
import { roles, motionTitle } from './motion.ts'
import { connections } from './connections.ts'
import { keyEditor } from './keys.ts'
import type { Monitor } from './monitor.ts'
import type { Workspace } from './workspace.ts'
import type { Subject } from './catalog.ts'

export type Change = (
  edit: (w: Workspace) => void,
  message?: Label,
  keep?: boolean,
  slice?: boolean,
) => void
const target = () => select('art-role'),
  source = () => select('art-source'),
  action = () => select('art-action'),
  clip = () => select('art-clip')
const text = () => el<HTMLTextAreaElement>('art-credit')
const cut = () => el<HTMLDetailsElement>('art-cut')
const numeric = ['dx', 'dy', 'rate', 'walkCycle', 'runCycle'] as const
const defaults = { dx: 0, dy: 0, rate: 100, walkCycle: 0, runCycle: 0 }

function records(w: Workspace, tr: ReturnType<typeof translator>) {
  const groups = new Map<Subject['group'], HTMLOptGroupElement>()
  for (const role of w.options) {
    const group = role.group
    let section = groups.get(group)
    if (!section) {
      section = document.createElement('optgroup')
      section.label = tr(`art.${group}`)
      groups.set(group, section)
    }
    const key = role.keys[0]
    section.append(new Option((w.book?.bindings[key] ? '◆ ' : '') + role.name, key))
  }
  target().replaceChildren(...groups.values())
  target().value = w.key
  target().title = w.target.name + ' · ' + w.key
  const names = w.book?.sources ?? []
  const fallback = w.target.keys
    .slice(1)
    .map((key) => w.book?.bindings[key])
    .find(Boolean)
  const inherit = names.find((row) => row.id === fallback?.source)
  source().replaceChildren(
    new Option(inherit ? tr('art.parent') + ' · ' + inherit.name : tr('art.default'), ''),
    ...names.map((row, i) => new Option(i + 1 + ' · ' + row.name, row.id)),
  )
  const match = w.current
  source().value = match && !match.inherited ? match.row.id : ''
  source().title = source().selectedOptions[0]?.label ?? ''
  el('art-inherit').hidden = !match?.inherited
  const list = roles[w.target.part]
  options(action(), list, (k) => motionTitle(k, w.original.locale))
  action().value = w.action
  action().title = w.action
  clip().replaceChildren(
    new Option(tr(w.input ? 'art.off' : 'art.auto'), ''),
    ...Object.keys(match?.row.asset.clips ?? {})
      .filter((name) => w.input || name !== w.action)
      .map((name) => new Option(name, name)),
  )
  clip().value = (w.input ? w.route?.clip : match?.binding.aliases?.[w.action]) ?? ''
  clip().disabled = !match || match.inherited
  if (!clip().value) clip().value = ''
}

function grid(): Slice {
  return {
    columns: input('art-cols').valueAsNumber,
    rows: input('art-rows').valueAsNumber,
    order: input('art-order').value,
    fps: input('art-fps').valueAsNumber,
    loop: input('art-loop').checked,
    ping: input('art-ping').checked,
  }
}

function slices(w: Workspace) {
  const match = w.current
  if (!match) return
  const { binding, row } = match
  const { asset } = row
  const name = w.input ? (w.route?.clip ?? '') : (binding.aliases?.[w.action] ?? w.action)
  const info = inspectGrid(asset, name)
  const fallback = info ?? inspectGrid(asset, 'idle')
  input('art-cols').value = String(fallback?.columns ?? 1)
  input('art-rows').value = String(fallback?.rows ?? 1)
  input('art-tag').value = name
  input('art-order').value = info?.order ?? '1'
  input('art-fps').value = String(info?.fps ?? 8)
  input('art-loop').checked = info?.loop ?? true
  input('art-ping').checked = info?.ping ?? false
  button('art-remove-clip').disabled =
    Object.keys(asset.clips).length < 2 || !Object.hasOwn(asset.clips, name)
}

function bindingForm(binding: ArtBinding) {
  select('art-scale').value = String(binding.scale ?? 0)
  for (const key of numeric) input('art-' + key).value = String(binding[key] ?? defaults[key])
  input('art-flip').checked = !!binding.flip
}

/** @brief 按对象拆分布局变更。片段写入由按钮触发，不因浏览到其他动作而改写标签。 */
export function fields(monitor: Monitor, change: Change) {
  const keys = keyEditor(monitor, change)
  const connect = connections(change)
  let start = ''
  let irregular = new Set<string>()
  const signature = () => JSON.stringify([input('art-tag').value, grid()])
  function pending(flag: boolean) {
    cut().toggleAttribute('data-pending', flag)
    button('art-discard').hidden = !flag
    button('art-remove-clip').hidden = flag
    el('art-special').hidden = !irregular.has(input('art-tag').value.trim())
  }
  cut().oninput = () => pending(signature() !== start)
  button('art-discard').onclick = () => change(() => {}, 'art.lineup', false, true)
  const order = input('art-order')
  const replace = (v: string) => {
    if (v.length > order.maxLength) {
      order.focus()
      return
    }
    order.value = v
    order.scrollLeft = order.scrollWidth
    order.dispatchEvent(new Event('input', { bubbles: true }))
  }
  monitor.onPick = (n) => {
    const old = order.value.trimEnd()
    replace(old + (!old || /[,，、]$/.test(old) ? '' : ',') + n)
  }
  button('art-clear-cells').onclick = () => replace('')
  button('art-back-cell').onclick = () => {
    const g = grid()
    try {
      replace(
        sequence(order.value, g.columns * g.rows)
          .slice(0, -1)
          .map((n) => n + 1)
          .join(','),
      )
    } catch {
      replace(order.value.replace(/(?:^|[,，、])[^,，、]*$/, ''))
    }
  }
  const previewGrid = () =>
    monitor.cells(cut().open && !cut().hidden && !el('art-fields').hidden ? grid() : undefined)
  cut().ontoggle = previewGrid
  for (const name of ['art-cols', 'art-rows'])
    input(name).oninput = () => {
      previewGrid()
      monitor.viewSheet(true)
    }
  target().onchange = () => change((w) => w.select(target().value))
  action().onchange = () =>
    change((w) => {
      if (w.input) w.input = action().value
      else w.action = action().value
      w.history.split()
    })
  source().onchange = () => change((w) => w.bind(source().value))
  clip().onchange = () => change((w) => w.link(clip().value))
  select('art-scale').onchange = () =>
    change(
      (w) =>
        w.change((b) => {
          b.scale = Number(select('art-scale').value)
        }),
      undefined,
      true,
    )
  for (const key of numeric) {
    const node = input('art-' + key)
    const [min, max] = artLimits[key]
    node.min = String(min)
    node.max = String(max)
    node.onchange = () =>
      change(
        (w) => {
          const n = node.valueAsNumber
          if (!Number.isNaN(n))
            w.change((b) => {
              b[key] = Math.max(min, Math.min(max, Math.round(n)))
            })
        },
        undefined,
        true,
      )
  }
  input('art-flip').onchange = () =>
    change(
      (w) =>
        w.change((b) => {
          b.flip = input('art-flip').checked
        }),
      undefined,
      true,
    )
  button('art-fit').onclick = () =>
    change(
      (w) =>
        w.change((b) => {
          delete b.dx
          delete b.dy
          delete b.scale
          delete b.flip
          delete b.rate
          delete b.walkCycle
          delete b.runCycle
        }),
      undefined,
      true,
    )

  const tag = input('art-tag')
  button('art-write').onclick = () =>
    change((w) => w.write(tag.value.trim(), grid()), 'art.saved', false, true)
  button('art-remove-clip').onclick = () => change((w) => w.removeTag(tag.value.trim()), 'art.cleared')
  input('art-name').onchange = () =>
    change(
      (w) =>
        w.change((_, r) => {
          r.name = input('art-name').value.trim() || r.name
        }),
      undefined,
      true,
    )
  text().onchange = () =>
    change(
      (w) =>
        w.change((_, r) => {
          r.asset = reviseSprite(r.asset, { credit: text().value || undefined })
        }),
      undefined,
      true,
    )
  button('art-remove').onclick = () => change((w) => w.remove(), 'art.cleared')

  return (w: Workspace, keep = false) => {
    const tr = translator(w.original.locale),
      book = w.book
    const match = w.current
    records(w, tr)
    el('art-gait').hidden = w.target.part !== 'walker' && w.target.part !== 'hunter'
    connect(w, tr, match?.binding)
    el('art-fields').hidden = !match || match.inherited
    button('art-save').disabled = !book?.sources.length
    button('art-undo').disabled = !w.history.canUndo
    button('art-redo').disabled = !w.history.canRedo
    const usage = book ? Math.ceil(artBytes(book) / 1024) : 0
    const pixels = book?.sources.reduce((n, { asset }) => n + asset.width * asset.height, 0) ?? 0
    const counts = [
      tr('art.sheetCount') + ' ' + (book?.sources.length ?? 0) + '/' + artLimits.sources,
      tr('art.slotCount') + ' ' + Object.keys(book?.bindings ?? {}).length + '/' + artLimits.bindings,
      Math.ceil(pixels / 1024) + '/' + artLimits.pixels / 1024 + ' KiPx',
      usage + '/' + artLimits.bytes / 1024 + ' KiB',
    ]
    setText(el('art-bytes'), counts.join(' · '))
    if (match && !match.inherited) {
      const { row, binding } = match
      bindingForm(binding)
      input('art-name').value = row.name
      text().value = row.asset.credit ?? ''
      const count =
        Object.values(book!.bindings).filter((b) => b.source === row.id).length +
        Array.from(projectiles(w.history.draft.waves)).filter((c) => c.source === row.id).length +
        Array.from(backdropRefs(w.history.draft)).filter((c) => c.source === row.id).length
      setText(el('art-allocation'), tr('art.used') + ' × ' + count + '   ·   ' + row.id)
      if (!keep) {
        slices(w)
        irregular = new Set(Object.keys(row.asset.clips).filter((k) => !inspectGrid(row.asset, k)))
      }
    }
    if (!keep) {
      start = signature()
      pending(false)
    }
    options(
      select('art-scale'),
      Array.from({ length: artLimits.scale[1] + 1 }, (_, i) => String(i)),
      (n, i) => (i ? '× ' + n : tr('art.auto')),
    )
    select('art-scale').value = String(match?.binding.scale ?? 0)
    monitor.show(w.model, tr)
    keys(w)
    previewGrid()
  }
}
