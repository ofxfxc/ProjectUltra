/** @file 发行范围表单。只有显式应用新范围后才会重置记录。 */
import { el, btn, input, select, all, pressed, notify, fail, node, addOptions } from './dom.ts'
import {
  products,
  regions,
  stores,
  features,
  rights,
  profile,
  templates,
  format,
  type Plan,
  type Profile,
} from './profile.ts'
import { list, load } from './plan.ts'
const root = () => el<HTMLFormElement>('choices')
function checkboxes(name: string, options: Record<string, string>) {
  for (const [id, label] of Object.entries(options)) {
    const box = node('label')
    const control = node('input')
    control.type = 'checkbox'
    control.name = name
    control.value = id
    control.id = name + '-' + id
    box.append(control, document.createTextNode(label))
    el(name).append(box)
  }
}
function options() {
  const f = new FormData(root())
  return profile({
    product: select('product').value,
    rights: select('rights').value,
    regions: f.getAll('regions'),
    stores: f.getAll('stores'),
    features: f.getAll('features'),
  })
}
function refresh() {
  const game = select('product').value === 'game'
  const ex = input('features-example')
  ex.disabled = game
  ex.closest('label')!.hidden = game
  if (game) ex.checked = false
  if (input('features-random').checked) input('features-paid').checked = true
  if (input('features-live').checked) input('features-ai').checked = true
  let p: Profile | undefined
  try {
    p = options()
    el('next-caption').textContent =
      '共有 ' +
      list(p).length +
      ' 项可核对 · ' +
      p.regions.length +
      ' 个地区 · ' +
      p.stores.length +
      ' 种渠道'
  } catch {
    el('next-caption').textContent = '至少选一个地区和一种渠道'
  }
  for (const b of all('[data-preset]')) {
    const template = templates[b.dataset.preset as keyof typeof templates]
    pressed(b, !!p && JSON.stringify(profile(template)) === JSON.stringify(p))
  }
}
function fill(p: Profile) {
  select('product').value = p.product
  select('rights').value = p.rights
  for (const name of ['regions', 'stores', 'features'] as const) {
    const list: readonly string[] = p[name]
    for (const item of el(name).querySelectorAll('input')) item.checked = list.includes(item.value)
  }
  refresh()
}
export function showForm(plan?: Plan) {
  el('workspace').hidden = true
  el('setup').hidden = false
  btn('save').hidden = true
  btn('cancel').hidden = !plan
  input('name').value = plan?.name ?? 'ProjectUltra'
  input('version').value = plan?.version ?? ''
  fill(plan?.profile ?? templates.library)
  el('welcome-title').textContent = plan ? '调整范围' : '这次要发行什么？'
  notify()
  window.scrollTo(0, 0)
}
export function configure(apply: (value: Plan) => void, cancel: () => void) {
  addOptions('product', products)
  addOptions('rights', rights)
  checkboxes('regions', regions)
  checkboxes('stores', stores)
  checkboxes('features', features)
  for (const b of all('[data-preset]'))
    b.onclick = () => {
      const k = b.dataset.preset as keyof typeof templates
      fill(templates[k])
      if (input('name').value === 'ProjectUltra' && k !== 'library') input('name').value = ''
    }
  btn('cancel').onclick = cancel
  root().onchange = (event) => {
    if (
      event.target === select('product') &&
      select('product').value !== 'library' &&
      input('name').value === 'ProjectUltra'
    )
      input('name').value = ''
    if (event.target === input('features-paid') && !input('features-paid').checked)
      input('features-random').checked = false
    if (event.target === input('features-ai') && !input('features-ai').checked)
      input('features-live').checked = false
    refresh()
  }
  root().onsubmit = (e) => {
    e.preventDefault()
    try {
      const p = load({
        format,
        profile: options(),
        name: input('name').value,
        version: input('version').value,
        entries: {},
        budget: [],
      })
      apply(p)
    } catch (e) {
      fail(e)
    }
  }
}
