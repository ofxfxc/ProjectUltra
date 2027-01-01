/** @file 发行准备页。所有内容留在内存，用户自行决定保存与对外沟通范围。 */
import { format, products, rights, type Plan } from './profile.ts'
import { freshTemplate, load } from './plan.ts'
import { el, input, btn, notify, fail, download, pressed, all } from './dom.ts'
import { brief, summary } from './brief.ts'
import { configure, showForm } from './setup.ts'
import { queue } from './queue.ts'
import { costs } from './costs.ts'
import { json, pack } from './archive.ts'
import { printView } from './paper.ts'
import { checkedOn } from './sources.ts'

let plan: Plan | undefined
let dirty = false
function change() {
  dirty = true
  notify()
}
const refresh = queue(change)
const budget = costs(change)

function tab(name: string) {
  for (const b of all('[data-tab]')) {
    const selected = b.dataset.tab === name
    pressed(b, selected)
    el(b.dataset.tab!).hidden = !selected
  }
  notify()
}
function display(next: Plan) {
  plan = next
  el('setup').hidden = true
  el('workspace').hidden = false
  btn('save').hidden = false
  el('project').textContent = [next.name || products[next.profile.product], next.version]
    .join(' ')
    .trim()
  el('scope').textContent = summary(next)
  const r = next.profile.rights
  el('kind').textContent = '内容来源　/　' + rights[r]
  const warning = el('warning')
  warning.hidden = r !== 'unknown' && r !== 'fan'
  warning.textContent =
    r === 'fan'
      ? '借用内容的授权还未落实。先取得适用许可，或替换相关内容，再安排分发。'
      : '权利状态待核实。先核对代码、素材和合同，暂不对外承诺发行。'
  tab('todo')
  refresh(next)
  budget(next.budget)
  el('text').textContent = brief(next)
  window.scrollTo(0, 0)
  el('project').focus({ preventScroll: true })
}

function populated() {
  return !!plan && (!!Object.keys(plan.entries).length || !!plan.budget.length)
}
function leave() {
  return !dirty || window.confirm('尚有改动未保存。继续会替换本页记录。要放弃未保存的改动吗？')
}
configure(
  (next) => {
    if (
      plan &&
      next.name === plan.name &&
      next.version === plan.version &&
      JSON.stringify(next.profile) === JSON.stringify(plan.profile)
    ) {
      display(plan)
      return
    }
    if (
      populated() &&
      !window.confirm(
        '范围或版本已更改。新计划将清空当前进度、内部索引与试算。需要保留时请取消修改并先下载记录。确认新建吗？',
      )
    )
      return
    dirty = true
    display(next)
  },
  () => {
    if (plan) display(plan)
  },
)
btn('change').onclick = () => showForm(plan)
for (const button of all('[data-tab]')) button.onclick = () => tab(button.dataset.tab!)
el('data-date').textContent = checkedOn
const guide = el<HTMLDialogElement>('guide')
btn('help').onclick = () => guide.showModal()
btn('close').onclick = () => guide.close()

const reader = input('reader')
btn('import').onclick = () => reader.click()
reader.onchange = async () => {
  const f = reader.files?.[0]
  reader.value = ''
  if (!f) return
  try {
    if (f.size > 512 * 1024 || !f.size) throw Error('请选择不超过 512 KiB 的 ' + format + ' 记录文件')
    const raw = new TextDecoder('utf8', { fatal: true }).decode(await f.arrayBuffer())
    const next = load(JSON.parse(raw))
    if (!leave()) return
    display(next)
    dirty = false
    notify('已读入记录。请确认产品、版本与范围。')
  } catch (e) {
    fail(e)
  }
}
/** @brief 验证、保存和打印均基于同一份选项快照。下载联系草稿不会取消未保存提醒。 */
function save(id: string, write: (p: Plan) => void) {
  btn(id).onclick = () => {
    if (!plan) return
    try {
      write(load(plan))
      if (id === 'save' || id === 'pack') dirty = false
      notify(
        id === 'draft'
          ? '已生成联系提纲，请检查并自行编辑。没有发送。'
          : '已准备下载。请妥善保管，确认文件已保存后再关页。',
      )
    } catch (e) {
      fail(e)
    }
  }
}
save('save', (p) => download('plan.json', json(p), 'application/json'))
save('pack', (p) => download('launch-plan.zip', pack(p), 'application/zip'))
save('draft', (p) => download('inquiry.txt', '\ufeff' + brief(p), 'text/plain;charset=utf-8'))
btn('print').onclick = () => window.print()
window.addEventListener('beforeprint', () => {
  if (plan && !el('workspace').hidden) printView(plan)
  else el('paper').replaceChildren(document.createTextNode('请先生成办理清单。'))
})
window.addEventListener('beforeunload', (e) => {
  if (!dirty) return
  e.preventDefault()
  e.returnValue = true
})
const seed = document.getElementById('starting-plan')
if (seed) {
  try {
    const preset = freshTemplate(JSON.parse(seed.textContent ?? ''))
    display(preset)
    notify('正在使用空白模板。请先确认名称、版本和发行范围。')
  } catch (e) {
    showForm()
    fail(e)
  }
} else showForm()
