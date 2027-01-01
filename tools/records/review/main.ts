/** @file 离线程序贡献记录。文件读取、确认、批量更新与回退分别持有清晰的作用域。 */
import type { Catalogue, Item } from './catalogue.ts'
import { button, confirmChange, el, fingerprint, input, select, snapshot, matchesSource } from './dom.ts'
import { save, table } from './export.ts'
import { draftFile } from '../game/parts.ts'
import { relativeFiles, verifyLocal, type Verification } from './local.ts'
import { matching, today } from './filter.ts'
import { mountForm, proof, readForm } from './form.ts'
import { terms, words } from './language.ts'
import { apply, inspectSheet, toSheet } from './sheet.ts'
import { actions, limit, paint, translate, type View } from './view.ts'

const c: Catalogue = JSON.parse(el('catalogue').textContent!)
const state: View = {
  c,
  list: c.files,
  item: c.files[0],
  notes: new Map(),
  page: 0,
  t: words('zh-CN'),
  dirty: false,
  pending: false,
}
const name = ['Contributions', c.scope, c.gameKey?.slice(0, 12), c.version].filter(Boolean).join('-')
const filter = { group: 'all', mode: 'all', search: '', day: today() }
const file = input('read')
const evidence = input('evidence-file')
let busy = false
function message(key = '', error = false) {
  el('message').textContent = key ? state.t(key) : ''
  el('message').classList.toggle('error', error)
}
function allowed() {
  if (state.pending) message('pending', true)
  return !state.pending && !busy
}
function refresh(keep = false) {
  paint(state, today(), open, keep)
}
function open(item: Item) {
  if (!allowed()) return
  state.item = item
  message()
  refresh()
  if (matchMedia('(max-width:760px)').matches) {
    el('name').scrollIntoView({ block: 'start' })
    el('name').focus({ preventScroll: true })
  } else el('rows').querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
}
function page(index: number) {
  if (!allowed()) return
  state.page = index
  state.item = state.list[index * limit]
  refresh()
  el('rows').scrollTop = 0
}
function query(preserve = true) {
  filter.day = today()
  state.list = matching(c, state.notes, filter, state.compare, state.local)
  const pos = state.item && preserve ? state.list.indexOf(state.item) : -1
  if (pos === -1) state.item = state.list[0]
  state.page = Math.max(0, Math.floor(pos / limit))
  refresh()
  if (!preserve) el('rows').scrollTop = 0
}
function edit() {
  state.pending = true
  message()
  actions(state)
}
/** @brief 不交错读取凭据、旧表或确认对话框，覆盖前可取消。 */
async function act(job: () => Promise<void>) {
  if (busy) return
  busy = true
  const nodes = document.querySelectorAll<HTMLElement>('body>main,body>header')
  nodes.forEach((n) => (n.inert = true))
  try {
    message()
    await job()
  } catch (e) {
    message(e instanceof Error && Object.hasOwn(terms, e.message) ? e.message : 'invalid', true)
  } finally {
    busy = false
    nodes.forEach((n) => (n.inert = false))
    actions(state)
  }
}
function change(notes: View['notes'], compare = state.compare) {
  state.undo = { notes: state.notes, compare: state.compare }
  state.notes = notes
  state.compare = compare
  state.pending = false
  state.dirty = true
  translate(state)
  filter.mode = select('filter').value
  query()
  message('updated')
}
function write(batch: boolean) {
  if (!state.item) return
  const files = batch ? state.list : [state.item]
  void act(async () => {
    const value = readForm()
    if (
      batch &&
      !(await confirmChange(
        state.t('askBatch') + ' · ' + files.length,
        state.t('status') + ' · ' + state.t(value.status),
        files.map((x) => x.path),
      ))
    )
      return
    change(apply(c, state.notes, files, value))
  })
}

function locale() {
  const lang = select('lang').value
  document.documentElement.lang = lang
  state.t = words(lang)
  translate(state)
  message()
  refresh(state.pending)
}
mountForm()
const languages = select('lang')
const tag = new URLSearchParams(location.search).get('lang') ?? 'zh-CN'
languages.value = ['ja', 'en'].includes(tag) ? tag : 'zh-CN'
languages.onchange = locale
locale()

for (const key of ['group', 'filter', 'search'] as const) {
  const control = key === 'search' ? input(key) : select(key)
  const field = key === 'filter' ? 'mode' : key
  control.oninput = () => {
    if (!allowed()) {
      control.value = filter[field]
      return
    }
    filter[field] = control.value
    message()
    query(false)
  }
}
button('prev').onclick = () => page(state.page - 1)
button('next').onclick = () => page(state.page + 1)
button('back').onclick = () => {
  if (!allowed()) return
  el('files').scrollIntoView({ block: 'start' })
  el('files').focus({ preventScroll: true })
}
el('data').oninput = edit
el('form').onsubmit = (e) => {
  e.preventDefault()
  write(false)
}
button('batch').onclick = () => write(true)
button('reset').onclick = () => {
  state.pending = false
  refresh()
  message()
}
button('undo').onclick = () => {
  if (!allowed() || !state.undo) return
  state.notes = state.undo.notes
  state.compare = state.undo.compare
  state.undo = undefined
  state.dirty = true
  translate(state)
  filter.mode = select('filter').value
  query()
  message('updated')
}
function useCheck(local?: Verification) {
  state.local = local
  translate(state)
  filter.mode = select('filter').value
  query()
  message()
}
const folder = input('folder')
const draft = input('draft-file')
button('pick-folder').onclick = () => {
  if (allowed()) folder.click()
}
// 小窗口可能不显示浏览器的目录选择器，取消事件保留上一次比对。
folder.addEventListener('cancel', () => {
  if (!busy && !state.pending && (innerWidth < 400 || innerHeight < 300)) message('smallPicker')
})
button('pick-draft').onclick = () => {
  if (allowed()) draft.click()
}
button('remove-scan').onclick = () => {
  if (allowed()) useCheck()
}
for (const pick of [folder, draft])
  pick.onchange = () => {
    const files = pick.files
    if (!files?.length || !allowed()) {
      pick.value = ''
      return
    }
    void act(async () => {
      try {
        const list = pick === folder ? relativeFiles(files) : [{ path: draftFile, data: files[0] }]
        message('wait')
        const result = await verifyLocal(c, list, pick === draft, (i, n) => {
          el('message').textContent = state.t('wait') + '  ' + i + '/' + n
        })
        useCheck(result)
      } catch (e) {
        useCheck()
        throw e
      } finally {
        pick.value = ''
      }
    })
  }

const source = input('source-file')
button('check').onclick = () => source.click()
source.onchange = () => {
  const f = source.files?.[0]
  const item = state.item
  source.value = ''
  if (f && item)
    void act(async () => {
      message('wait')
      const same = await matchesSource(f, item)
      if (state.item !== item) return
      message(same ? 'matched' : 'different', !same)
    })
}
button('compute').onclick = () => evidence.click()
evidence.onchange = () => {
  const f = evidence.files?.[0]
  evidence.value = ''
  if (f)
    void act(async () => {
      message('wait')
      proof(await fingerprint(f))
      edit()
    })
}
button('clear').onclick = () => {
  proof('')
  edit()
}
button('load').onclick = () => {
  if (allowed()) file.click()
}
file.onchange = () => {
  const f = file.files?.[0]
  file.value = ''
  if (!f || !allowed()) return
  void act(async () => {
    message('wait')
    const result = inspectSheet(c, await snapshot(f))
    const { t } = state
    const list = [
      result.previous.title + ' → ' + c.title,
      t('same') + '  ' + result.matches,
      t('changed') + '  ' + result.changed,
      t('added') + '  ' + result.added,
      t('removed') + '  ' + result.removed.length,
      ...result.removed.map((path) => '− ' + path),
    ]
    message()
    if (await confirmChange(t('askImport'), t('importNote'), list)) change(result.notes, result)
  })
}
function download(asTable: boolean) {
  if (!allowed()) return
  void act(async () => {
    if (asTable) save(name + '.csv', 'text/csv;charset=utf-8', table(c, state.notes, state.t))
    else {
      save(name + '.json', 'application/json', toSheet(c, state.notes))
      state.dirty = false
    }
    message('saved')
  })
}
button('save').onclick = () => download(false)
button('csv').onclick = () => download(true)
window.addEventListener('beforeunload', (e) => {
  if (state.dirty || state.pending) {
    e.preventDefault()
    e.returnValue = true
  }
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && filter.day !== today() && !state.pending && !busy) query()
})
