/** @file 发行窗口里的标题画面。表单状态不进入剧情存档，编辑值走普通的草稿历史。 */
import { titleSides } from '../../player/index.ts'
import { languages, type Locale } from '../project/draft.ts'
import {
  defaultOpening,
  coverSizes,
  readOpening,
  openingLimits,
  type Opening,
} from '../project/opening.ts'
import { previewOpening } from './opening-preview.ts'
import { el, input, select, options } from './dom.ts'
import type { Session } from './state.ts'

/** @brief 保留禁用时的编辑配置。切换预览语言不会切换整个作品的发行语言。 */
export function openingForm(s: Session, dialog: HTMLDialogElement, changed: () => void) {
  const panel = el<HTMLDetailsElement>('opening-panel')
  const enabled = input('opening-enable'),
    still = input('opening-still'),
    caption = input('opening-subtitle')
  const slots = select('opening-slots'),
    locale = select('opening-locale'),
    side = select('opening-side')
  const source = select('opening-source'),
    clip = select('opening-clip'),
    fit = select('opening-fit')
  const accent = input('opening-accent'),
    preview = el<HTMLCanvasElement>('opening-preview')
  const alert = el('opening-alert')
  caption.maxLength = openingLimits.caption
  let stop = () => {}
  const language = () => locale.value as Locale
  function render() {
    stop()
    stop = () => {}
    if (panel.open && dialog.open && enabled.checked) stop = previewOpening(preview, s.draft, language())
  }
  function update(change: (v: Opening) => void, group?: string, reload = false) {
    s.edit((d) => {
      const value = d.opening ?? defaultOpening()
      change(value)
      d.opening = value
    }, group)
    if (reload) load()
    else render()
    changed()
  }
  function showCaption() {
    caption.value = s.draft.opening?.subtitle?.[language()] ?? ''
    caption.setAttribute('aria-invalid', 'false')
    alert.hidden = true
  }
  function picks() {
    const a = s.draft.opening?.art
    const sources = s.draft.art?.sources ?? []
    options(source, ['', ...sources.map((row) => row.id)], (id, i) =>
      id ? sources[i - 1].name : s.tr('opening.default'),
    )
    source.value = a?.source ?? ''
    const asset = sources.find((row) => row.id === a?.source)?.asset
    el('opening-art').hidden = !asset
    options(clip, Object.keys(asset?.clips ?? {}), (key) => key)
    clip.value = a?.clip ?? ''
    fit.value = a?.fit ?? 'cover'
  }
  function load() {
    const v = s.draft.opening
    const o = v ?? defaultOpening()
    enabled.checked = !!v && !v.paused
    el('opening-body').hidden = !enabled.checked
    slots.value = String(o.slots)
    side.value = o.side
    accent.value = o.accent
    still.checked = !!o.still
    showCaption()
    picks()
    render()
  }
  panel.ontoggle = render
  dialog.addEventListener('close', () => {
    if (!dialog.open) stop()
  })
  enabled.onchange = () => {
    update(
      (v) => {
        if (enabled.checked) delete v.paused
        else v.paused = true
      },
      undefined,
      true,
    )
  }
  locale.onchange = () => {
    showCaption()
    render()
    changed()
  }
  still.onchange = () =>
    update((v) => {
      if (still.checked) v.still = true
      else delete v.still
    })
  side.onchange = () =>
    update((v) => {
      v.side = titleSides[side.selectedIndex]
    })
  slots.onchange = () =>
    update((v) => {
      v.slots = Number(slots.value)
    })
  accent.oninput = () =>
    update((v) => {
      v.accent = accent.value
    }, 'opening.accent')
  caption.oninput = () => {
    const tag = language()
    const subtitle = {
      ...{ 'zh-CN': '', en: '', ja: '' },
      ...s.draft.opening?.subtitle,
      [tag]: caption.value,
    }
    try {
      readOpening({ ...defaultOpening(), subtitle })
      caption.setAttribute('aria-invalid', 'false')
      alert.hidden = true
    } catch {
      caption.setAttribute('aria-invalid', 'true')
      alert.hidden = false
      changed()
      return
    }
    update((v) => {
      if (Object.values(subtitle).some(Boolean)) v.subtitle = subtitle
      else delete v.subtitle
    }, 'opening.subtitle.' + tag)
  }
  source.onchange = () => {
    const row = s.draft.art?.sources.find((r) => r.id === source.value)
    update((v) => {
      if (!row) delete v.art
      else v.art = { source: row.id, clip: Object.keys(row.asset.clips)[0], fit: v.art?.fit ?? 'cover' }
    })
    picks()
  }
  clip.onchange = () =>
    update((v) => {
      if (v.art) v.art.clip = clip.value
    })
  fit.onchange = () =>
    update((v) => {
      if (v.art) v.art.fit = coverSizes[fit.selectedIndex]
    })
  return {
    render,
    open() {
      options(
        slots,
        Array.from({ length: openingLimits.slots[1] }, (_, i) => String(i + 1)),
        (v) => v,
      )
      options(locale, languages, (_, i) => ['简体中文', 'English', '日本語'][i])
      locale.value = s.draft.locale
      options(side, titleSides, (_, i) => s.tr(`opening.${titleSides[i]}`))
      options(fit, coverSizes, (_, i) => s.tr(`opening.${coverSizes[i]}`))
      load()
    },
    valid: () => !enabled.checked || alert.hidden,
  }
}
