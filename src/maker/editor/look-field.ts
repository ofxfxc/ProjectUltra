/** @file 根据画笔声明生成控件。滑动、键入或打开取色器均合并为一个撤销点。 */
import { isPersonalLook } from '../project/members.ts'
import type { LookPart, lookFields } from '../../player/index.ts'
import type { Session } from './state.ts'
import { hint, options, setText } from './dom.ts'
import type { Label } from './labels.ts'

type ValueOf<T> = T extends unknown ? T[keyof T] : never
type Field = ValueOf<(typeof lookFields)[LookPart]>

function resetIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const icon = document.createElementNS(svg.namespaceURI, 'use')
  icon.setAttribute('href', '#i-undo')
  svg.setAttribute('aria-hidden', 'true')
  svg.append(icon)
  return svg
}

function fieldName(part: LookPart, key: string) {
  if (part === 'card') return ('card.' + key) as Label
  if (part === 'aim') return ('aim.' + key) as Label
  if (part === 'list' && key === 'muted') return 'look.disabled'
  if (part === 'gauge' && key === 'width') return 'look.thickness'
  if (part === 'gauge' && key === 'height') return 'look.extent'
  return ('look.' + key) as Label
}
function optionName(key: string, v: string) {
  if (key === 'numbers' && v === 'fraction') return 'value.hp'
  if (key === 'numbers' && v === 'hp') return 'value.current'
  if (key === 'side' && v === 'auto') return 'aim.auto'
  if (key === 'flow' && v === 'left') return 'value.west'
  if (key === 'flow' && v === 'right') return 'value.east'
  return ('value.' + v) as Label
}

/** @brief 一个局部覆盖。还原操作会删除该项，以后可以继续继承主题。 */
export function lookField(book: Session, part: LookPart, key: string, field: Field) {
  const id = 'look-' + part + '-' + key
  const box = document.createElement('div')
  box.className = 'look-field ' + field.kind
  const heading = document.createElement('label')
  heading.htmlFor = id
  const output = document.createElement('output')
  output.htmlFor.add(id)
  const reset = document.createElement('button')
  reset.className = 'revert'
  reset.append(resetIcon())
  const input = document.createElement('input')
  const list = document.createElement('select')
  const control = field.kind === 'choice' ? list : input
  control.id = id
  const body = document.createElement('div')
  body.className = 'look-input'
  body.append(control)
  box.append(heading, output, reset, body)
  const hex = document.createElement('input')
  const change = (value: string | number, group?: string) =>
    book.edit((d) => {
      const look = book.look(d)
      book.setLook(d, { ...look, [part]: { ...look?.[part], [key]: value } })
    }, group)
  const split = () => book.history.split()
  reset.onclick = () => {
    book.edit((d) => {
      const attrs = book.look(d)?.[part]
      if (attrs) Reflect.deleteProperty(attrs, key)
    })
    control.focus({ preventScroll: true })
  }
  if (field.kind === 'choice') list.onchange = () => change(list.value)
  else {
    input.type = field.kind
    input.onblur = input.onchange = split
    input.oninput = () => change(field.kind === 'range' ? input.valueAsNumber : input.value, id)
    if (field.kind === 'range') {
      input.min = String(field.min)
      input.max = String(field.max)
    } else {
      hex.id = id + '-hex'
      hex.maxLength = 7
      hex.autocomplete = 'off'
      hex.spellcheck = false
      body.append(hex)
      hex.oninput = () => {
        const match = /^#?([0-9a-f]{6})$/i.exec(hex.value)
        hex.setAttribute('aria-invalid', String(!match))
        if (match) change('#' + match[1], id)
      }
      hex.onblur = () => {
        split()
        hex.value = input.value
        hex.removeAttribute('aria-invalid')
      }
      hex.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === 'Escape') hex.blur()
      }
    }
  }
  let language = ''
  function draw() {
    const { tr, draft } = book
    if (language !== draft.locale) {
      language = draft.locale
      const name = tr(fieldName(part, key))
      setText(heading, name)
      hint(reset, tr('lookInherit') + ' · ' + name)
      if (field.kind === 'choice') options(list, field.values, (v) => tr(optionName(key, v)))
      if (field.kind === 'color') hint(hex, name + ' · ' + tr('hexHint'))
    }
    const attrs = book.look()?.[part]
    const local = book.moveLook() && book.individual(part) ? book.role().localLook : undefined
    const inherited = {
      ...draft.look?.[part],
      ...(local && isPersonalLook(part) ? local[part] : {}),
    }
    const value = attrs ? Reflect.get(attrs, key) : undefined
    const flow = book.look()?.gauge?.flow ?? draft.look?.gauge?.flow
    const fallback =
      part === 'gauge' && key === 'y' && (flow === 'left' || flow === 'right') ? 12 : field.initial
    const raw = String(value ?? (inherited && Reflect.get(inherited, key)) ?? fallback)
    if (control.value !== raw) control.value = raw
    reset.disabled = value === undefined
    box.toggleAttribute('data-edited', !reset.disabled)
    if (field.kind === 'color' && document.activeElement !== hex) hex.value = raw
    if (field.kind === 'range')
      setText(
        output,
        raw +
          (key === 'seconds' || key === 'captionSeconds' || key === 'hintSeconds'
            ? ' s'
            : key === 'lowAt' || key === 'goalPercent' || key === 'others'
              ? '%'
              : key === 'segments' || key === 'rows' || key === 'ticks'
                ? ''
                : ' px'),
      )
  }
  return { box, draw }
}
