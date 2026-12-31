/** @file 分镜右栏。只在通过工程格式校验后更新本地版本，空白终点跟随起点。 */
import type { ArtSource } from '../../../author/index.ts'
import { reelRange, reelLimits, alignments, easings, type Strip } from '../../project/reel.ts'
import { motionSounds } from '../../project/motion-events.ts'
import type { Locale } from '../../project/schema.ts'
import type { Session } from '../state.ts'
import { el, input, select, options, setText, button } from '../dom.ts'
import type { Desk } from './desk.ts'

const numbers = Object.keys(reelRange) as (keyof typeof reelRange)[]
const field = (k: string) => input('reel-' + k)
const list = (k: string) => select('reel-' + k)
const defaults = {
  x: 384,
  y: 216,
  zoom: 100,
  angle: 0,
  bendX: 0,
  bendY: 0,
  alpha: 100,
  fadeIn: 0,
  fadeOut: 0,
  w: 768,
  h: 432,
  size: 26,
  width: 664,
}
const follow = { toX: 'x', toY: 'y', endZoom: 'zoom', endAngle: 'angle' } as const
const data = (s: Strip, k: keyof typeof reelRange) =>
  Object.hasOwn(s, k) ? (Reflect.get(s, k) as number) : undefined
const visible = (k: string, on: boolean) => {
  el('reel-' + k).hidden = !on
}

function clipFields(t: Extract<Strip, { kind: 'sprite' }>, sources: readonly ArtSource[]) {
  const src = sources.find((row) => row.id === t.source)
  const node = list('source')
  node.replaceChildren(...sources.map((row) => new Option(row.name, row.id)))
  if (!src) node.add(new Option('! ' + t.source, t.source))
  node.value = t.source
  const names = src ? Object.keys(src.asset.clips) : []
  const ok = names.includes(t.clip)
  const clips = list('clip')
  options(clips, names, (id) => id)
  if (!ok) clips.add(new Option('! ' + t.clip, t.clip))
  clips.value = t.clip
  visible('broken', !ok)
  field('flip').checked = !!t.flip
}

export function fields(d: Desk, s: Session, locale: () => Locale, refresh: (quick?: boolean) => void) {
  const tr = s.tr
  const sources = s.draft.art?.sources ?? []
  const text = el<HTMLTextAreaElement>('reel-text')
  text.maxLength = reelLimits.caption
  field('cue').maxLength = reelLimits.cue
  const warn = el('reel-error')
  const reset = (node: HTMLElement) => {
    node.removeAttribute('aria-invalid')
    warn.hidden = true
    button('reel-apply').disabled = false
  }
  function bind(name: string, node: HTMLInputElement | HTMLTextAreaElement, change: (t: Strip) => void) {
    node.oninput = () => {
      try {
        const touched = d.update(change, name)
        reset(node)
        if (touched) refresh(true)
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        node.setAttribute('aria-invalid', 'true')
        warn.hidden = false
        button('reel-apply').disabled = true
      }
    }
    node.onblur = () => {
      d.split()
      reset(node)
      show()
    }
  }
  for (const key of numbers) {
    const n = field(key)
    const [min, max] = reelRange[key]
    n.min = String(min)
    n.max = String(max)
    n.step = '1'
    bind(key, n, (track) => {
      if (n.validity.badInput) throw new RangeError(key)
      if (n.value === '' && key !== 'at' && key !== 'duration') Reflect.deleteProperty(track, key)
      else Reflect.set(track, key, n.valueAsNumber)
    })
  }
  bind('text', text, (t) => {
    if (t.kind === 'caption') t.text[locale()] = text.value
  })
  bind('cue', field('cue'), (t) => {
    const value = field('cue').value.trim()
    if (value) t.cue = value
    else delete t.cue
  })
  bind('color', field('color'), (t) => {
    if (t.kind === 'plate' || t.kind === 'caption') t.color = field('color').value
  })
  field('tangent').onchange = () => {
    if (
      d.update((t) => {
        if (field('tangent').checked) t.tangent = true
        else delete t.tangent
      })
    )
      refresh()
  }
  field('flip').onchange = () => {
    if (
      d.update((t) => {
        if (t.kind === 'sprite') t.flip = field('flip').checked
      })
    )
      refresh()
  }
  options(list('ease'), easings, (_, i) => tr(`reel.${easings[i]}`))
  options(list('align'), alignments, (_, i) => tr(`reel.${alignments[i]}`))
  options(list('sound'), ['', ...motionSounds], (_, i) =>
    i ? tr(`sound.${motionSounds[i - 1]}`) : tr('reel.silent'),
  )
  for (const k of ['ease', 'align', 'sound', 'source', 'clip'] as const) {
    const n = list(k)
    n.onchange = () => {
      if (
        d.update((t) => {
          if (k === 'source' && t.kind === 'sprite') {
            const source = sources.find((row) => row.id === n.value)
            if (!source) return
            t.source = source.id
            if (!Object.hasOwn(source.asset.clips, t.clip)) t.clip = Object.keys(source.asset.clips)[0]
          } else if (!n.value) Reflect.deleteProperty(t, k)
          else Reflect.set(t, k, n.value)
        })
      )
        refresh()
    }
  }
  function show() {
    const t = d.selected
    visible('form', !!t)
    visible('idle', !t)
    if (!t) return
    setText(el('reel-kind'), String(d.index + 1).padStart(2, '0') + '  ' + tr(`reel.${t.kind}`))
    for (const k of ['caption', 'sprite', 'plate']) visible(k, t.kind === k)
    visible('visual', t.kind !== 'cue')
    visible('font', t.kind === 'caption')
    visible('paint', t.kind === 'caption' || t.kind === 'plate')
    if (t.kind === 'sprite') clipFields(t, sources)
    if (t.kind === 'caption') {
      if (text.value !== t.text[locale()]) text.value = t.text[locale()]
      list('align').value = t.align ?? 'center'
    }
    if (t.kind === 'caption' || t.kind === 'plate')
      field('color').value = t.color ?? (t.kind === 'caption' ? '#fff9e8' : '#000000')
    field('tangent').checked = !!t.tangent
    list('ease').value = t.ease ?? 'linear'
    list('sound').value = t.sound ?? ''
    field('cue').value = t.cue ?? ''
    for (const key of numbers) {
      const n = field(key)
      n.value = String(data(t, key) ?? Reflect.get(defaults, key) ?? '')
      if (key in follow) {
        const start = follow[key as keyof typeof follow]
        n.placeholder = String(t[start] ?? defaults[start])
      }
    }
  }
  return () => {
    const invalid = el('reel-form').querySelector<HTMLElement>('[aria-invalid]')
    if (invalid) reset(invalid)
    show()
  }
}
