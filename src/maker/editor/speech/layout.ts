/** @file 每行单独覆盖主题排版。读数为空即继承，允许逐项清除或一次复原。 */
import type { Book } from './book.ts'
import type { Session } from '../state.ts'
import { button, el, hint, options } from '../dom.ts'
import {
  dialogueSizes,
  dialogueColors,
  docks,
  portraitSides,
  fontKeys,
  type SpeechStyle,
} from '../../project/speech-style.ts'

const defaults = {
  width: 688,
  height: 178,
  size: 24,
  nameSize: 20,
  choiceSize: 22,
  portraitSize: 88,
  choicesPerRow: 3,
}
const palette = {
  background: '#040308',
  border: '#ffffff',
  speakerColor: '#ffd76e',
  selectedColor: '#ffea51',
}
export function layoutControls(s: Session, b: Book, sync: () => void) {
  const t = s.tr
  const group = el('talk-panel-fields')
  const watch: (() => void)[] = []
  group.replaceChildren()
  function add(k: keyof SpeechStyle, input: HTMLInputElement | HTMLSelectElement) {
    const label = document.createElement('label')
    const span = document.createElement('span')
    input.id = 'talk-panel-' + k
    span.textContent = t(`talk.panel.${k}`)
    label.append(span, input)
    group.append(label)
    return label
  }
  function change<K extends keyof SpeechStyle>(key: K, value?: SpeechStyle[K]) {
    b.update((row) => {
      const edit: SpeechStyle = { ...row.panel }
      if (value === undefined) delete edit[key]
      else edit[key] = value
      if (Object.keys(edit).length) row.panel = edit
      else delete row.panel
    })
    sync()
  }
  for (const key of ['dock', 'portraitSide'] as const) {
    const node = document.createElement('select')
    const list = key === 'dock' ? docks : portraitSides
    options(node, ['', ...list], (_, j) => (j ? t(`talk.dock.${list[j - 1]}`) : t('talk.default')))
    node.onchange = () => change(key, (node.value as SpeechStyle[typeof key]) || undefined)
    add(key, node)
    watch.push(() => {
      node.value = b.row.panel?.[key] ?? ''
    })
  }
  for (const key of fontKeys) {
    const node = document.createElement('input')
    const [min, max] = dialogueSizes[key]
    node.type = 'number'
    node.min = String(min)
    node.max = String(max)
    node.placeholder = String(defaults[key])
    node.onchange = () => {
      const n = node.valueAsNumber
      if (!Number.isFinite(n)) change(key)
      else change(key, Math.min(max, Math.max(key === 'nameSize' && n > 0 ? 10 : min, Math.round(n))))
    }
    add(key, node)
    watch.push(() => {
      node.value = String(b.row.panel?.[key] ?? '')
    })
  }
  for (const key of dialogueColors) {
    const node = document.createElement('input')
    node.type = 'color'
    node.onchange = () => change(key, node.value)
    const label = add(key, node)
    const row = document.createElement('div')
    const reset = document.createElement('button')
    reset.textContent = '↺'
    reset.type = 'button'
    hint(reset, t('talk.default') + ' · ' + t(`talk.panel.${key}`))
    reset.onclick = () => change(key)
    row.append(node, reset)
    label.after(row)
    row.prepend(label)
    watch.push(() => {
      const value = b.row.panel?.[key]
      node.value = value ?? palette[key]
      reset.disabled = value === undefined
    })
  }
  const reset = button('talk-panel-reset')
  reset.onclick = () => {
    b.update((row) => {
      delete row.panel
    })
    sync()
  }
  return () => {
    for (const update of watch) update()
    reset.disabled = !b.row.panel
    const mark = el('talk-panel-count')
    mark.textContent = b.row.panel ? String(Object.keys(b.row.panel).length) : ''
  }
}
