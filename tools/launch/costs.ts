/** @file 盘点准备中的申请数量。费率和数量不随选中地区自动增加。 */
import { el, node, link, all, notify } from './dom.ts'
import {
  emptyQuote,
  examples,
  price,
  categories,
  subtotals,
  symbols,
  limits,
  maxLines,
  type Fee,
  type Quote,
} from './budget.ts'
const money = (v: number) => v.toLocaleString('zh-CN')
export const quoteLine = (q: Quote) => examples[q.type].unit + ' ' + money(price(q))
export function costs(update: () => void) {
  let selected: Quote[] = []
  const area = el('estimate')
  el('madrid-price').replaceChildren(link('madFee'))
  function total() {
    const panel = el('sum')
    panel.hidden = !selected.length
    panel.replaceChildren(node('span', '所选项目小计'))
    for (const { unit, value } of subtotals(selected)) {
      const valueNode = node('strong', symbols[unit] + ' ' + money(value))
      valueNode.id = unit.toLowerCase()
      panel.append(valueNode)
    }
    for (const button of all('[data-add]')) button.disabled = selected.length >= maxLines
  }
  function render() {
    area.replaceChildren()
    if (!selected.length) area.append(node('p', '尚未选取项目。添加一行后可修改件数。'))
    for (const [i, q] of selected.entries()) {
      const ref = examples[q.type]
      const item = node('section', '', 'row')
      item.dataset.fee = q.type
      const head = node('div', '', 'line')
      const remove = node('button', '移除')
      remove.onclick = () => {
        selected.splice(i, 1)
        update()
        render()
      }
      remove.setAttribute('aria-label', '移除第 ' + (i + 1) + ' 行')
      head.append(node('h3', i + 1 + '　' + ref.label), link(ref.source), remove)
      const row = node('div', '', 'actions')
      const value = node('strong', quoteLine(q))
      function field(name: keyof typeof limits, label: string) {
        const max = limits[name]
        const wrap = node('label', label)
        const control = node('input')
        control.type = 'number'
        control.min = '1'
        control.max = String(max)
        control.required = true
        control.value = String(q[name])
        control.dataset.key = name
        control.inputMode = 'numeric'
        control.oninput = () => {
          if (!control.checkValidity()) return
          q[name] = control.valueAsNumber
          value.textContent = quoteLine(q)
          update()
          total()
        }
        control.onchange = control.onblur = () => {
          if (!control.checkValidity()) {
            control.value = String(q[name])
            notify('数量须为 1 到 ' + max + ' 的整数，已恢复上次有效数值。', true)
          }
        }
        wrap.append(control)
        row.append(wrap)
      }
      field('count', q.type === 'steam' ? '产品数' : q.type === 'eco' ? '申请份数' : '商标件数')
      if (ref.scale === 'classes')
        field('classes', q.type === 'jpGrant' ? '每件获准类别数' : '每件类别数')
      if (ref.scale === 'items') field('items', '每件本类项目数')
      row.append(value)
      item.append(head, row, node('p', ref.basis, 'minor'))
      area.append(item)
    }
    total()
  }
  const blocks = new Map<string, HTMLElement>()
  for (const [id, label] of Object.entries(categories)) {
    const body = node('div', '', 'actions')
    const group = node('section')
    group.append(node('h3', label), body)
    el('add').append(group)
    blocks.set(id, body)
  }
  for (const [id, example] of Object.entries(examples)) {
    const b = node('button', '＋ ' + example.label)
    b.dataset.add = id
    b.onclick = () => {
      if (selected.length >= maxLines) return
      selected.push(emptyQuote(id as Fee))
      update()
      render()
      area.querySelector<HTMLInputElement>('.row:last-child input')?.focus()
    }
    blocks.get(example.group)!.append(b)
  }
  return (quotes: Quote[]) => {
    selected = quotes
    render()
  }
}
