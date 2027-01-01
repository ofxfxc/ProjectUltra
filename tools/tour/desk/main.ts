/** @file 离线试玩录制页。选定游戏后，记录、留图、导出与重演均在本机完成。 */
import { readTour, type Tour } from '../plan.ts'
import { language } from '../labels.ts'
import { bindInput } from './bindings.ts'
import { gameFile, type GameFile } from './booth.ts'
import { albumZip, json, routeFile, save } from './files.ts'
import { locale, t, use } from './locale.ts'
import { prepare, chooseStop } from './rehearse.ts'
import type { Session, Photo } from './session.ts'
import {
  el,
  field,
  selector,
  dialog,
  btn,
  modes,
  notice,
  show,
  status,
  confirmReset,
  gallery,
} from './view.ts'

let session: Session | undefined, host: HTMLElement | undefined
let busy = false,
  hide = false,
  dirty = false
let examples: Tour[] = []
let previous: Tour | undefined
function keep(route?: Tour) {
  previous = route
  el('prior').hidden = !route
  el('prior-name').textContent = route?.title ?? ''
}
btn('backup').onclick = () =>
  void action(async () => {
    if (!previous) return
    save('previous.json', json(previous), 'application/json')
    show('done')
  })
const ui = selector('ui')
const include = document.getElementById('included')

/** @brief 控件切换期间禁止并发打开两个玩家。失焦请求记到本次操作结束。 */
async function action(fn: () => Promise<void>) {
  if (busy) return
  busy = true
  document.body.setAttribute('aria-busy', 'true')
  show()
  try {
    await fn()
  } catch (e) {
    notice(e)
  } finally {
    busy = false
    modes(session)
    document.body.removeAttribute('aria-busy')
    if (hide) {
      hide = false
      pause()
    }
  }
}
async function pauseSession() {
  if (session?.live) await session.pause()
  modes(session)
}
function pause() {
  if (busy) {
    hide = true
    return
  }
  if (session?.live) void action(pauseSession)
}
function needTitle() {
  const input = field('name'),
    name = input.value.trim()
  if (!name) {
    input.focus()
    throw Error('required')
  }
  return name
}
function plan() {
  if (!session) throw Error('closed')
  return session.plan(needTitle())
}
const leave = async () => !dirty || !session?.tape.length || (await confirmReset())
function photos() {
  if (session)
    gallery(
      session,
      (p) => void action(() => edit(p)),
      (p) => void action(() => review(plan(), p.index + 1, true)),
    )
}
function refresh() {
  use(ui.value)
  status()
  modes(session)
  photos()
}
ui.value = language(new URLSearchParams(location.search).get('lang') || navigator.language)
ui.onchange = () => {
  refresh()
  ui.blur()
}
refresh()
function replace(next: Awaited<ReturnType<typeof prepare>>, name?: string) {
  const last = session
  session = next.scene
  last?.dispose()
  host?.remove()
  host = next.host
  el('project').textContent = next.title
  el('signature').textContent = session.locale + '　/　SHA-256　' + session.file.sha256.slice(0, 12)
  el('signature').title = session.file.sha256
  field('name').value = name ?? next.title.trim().slice(0, 120)
  dirty = false
  modes(session)
  photos()
}
async function open(file: File, routes: Tour[] = []) {
  const source = await gameFile(file)
  if (!(await leave())) return
  const next = await prepare(source, selector('lang').value)
  replace(next)
  resetPositions()
  keep()
  examples = routes
  el('examples').hidden = !routes.length
  selector('presets').replaceChildren(...routes.map((r, i) => new Option(r.title, String(i))))
}
function select(id: string, fn: (f: File) => Promise<void>) {
  const pick = field(id)
  pick.onchange = () => {
    const f = pick.files?.[0]
    pick.value = ''
    if (f) void action(() => fn(f))
  }
  pick.click()
}
async function load(f: File) {
  if (f.size > 4 * 1024 ** 2) throw Error('route')
  const data = await routeFile(f).catch((e) => {
    throw e instanceof SyntaxError ? Error('route') : e
  })
  await review(data)
}
async function review(route: Tour, step?: number, current = false) {
  if (!session) return
  const file: GameFile = session.file
  if (route.sha256 && file.sha256 !== route.sha256) throw Error('mismatch')
  const stop = await chooseStop(route, step)
  if (!stop) return
  const branch = stop !== route.steps.length
  const store = (branch || !current) && session.tape.length
  const backup = store ? session.plan(field('name').value.trim() || t('route')) : undefined
  const changed = dirty && current
  const next = await prepare(file, route.locale, route, stop)
  replace(next, route.title)
  if (backup) keep(backup)
  dirty = changed || branch
  show('ready')
  el('screen').scrollIntoView({ block: 'nearest' })
}
btn('sample').hidden = !include
btn('sample').onclick = () =>
  void action(async () => {
    if (!include) return
    const { game, routes } = JSON.parse(include.textContent!)
    const bytes = Uint8Array.from(atob(game), (c) => c.charCodeAt(0))
    await open(new File([bytes], 'game.html', { type: 'text/html' }), routes.map(readTour))
  })
btn('choose').onclick = () => select('game', open)
btn('other').onclick = () => select('game', open)
btn('read').onclick = () => select('inputs', load)
btn('replay').onclick = () => void action(() => review(plan(), undefined, true))
btn('inspect').onclick = () => void action(() => review(examples[Number(selector('presets').value)]))
btn('reset').onclick = () =>
  void action(async () => {
    if (session && (await leave())) {
      replace(await prepare(session.file, session.locale))
      keep()
    }
  })
field('name').oninput = () => {
  dirty = true
}
btn('help').onclick = () =>
  void action(async () => {
    await pauseSession()
    dialog('guide').showModal()
  })
btn('go').onclick = () =>
  void action(async () => {
    const s = session
    if (!s) return
    btn('go').blur()
    if (s.live) await s.pause()
    else {
      await s.resume()
      dirty = true
    }
  })
btn('single').onclick = () =>
  void action(async () => {
    const s = session
    if (s) {
      await s.single()
      dirty = true
    }
  })
btn('mark').onclick = () =>
  void action(async () => {
    await pauseSession()
    await edit()
  })

/** @brief 标记对话框保持暂停。取消后原标记和相册均不变。 */
async function edit(photo?: Photo) {
  const s = session
  if (!s || (!photo && (!s.tape.length || s.tape.marked))) return
  const box = dialog('shot'),
    name = field('label'),
    note = field('note'),
    chapter = field('chapter')
  el<HTMLImageElement>('still').src = photo?.png ?? (await s.picture())
  name.value = photo?.shot ?? t('caption') + ' ' + String(s.shots.length + 1).padStart(2, '0')
  name.setCustomValidity('')
  name.oninput = () => name.setCustomValidity('')
  note.value = photo?.note ?? ''
  el('fresh').hidden = !!photo
  chapter.checked = !photo && !s.shots.length
  btn('remove').hidden = !photo
  btn('remove').onclick = () => {
    if (photo) {
      s.rename(photo)
      dirty = true
      photos()
    }
    box.close()
    modes(s)
  }
  btn('close').onclick = () => box.close()
  el<HTMLFormElement>('shot-form').onsubmit = (e) => {
    e.preventDefault()
    const shot = name.value.trim()
    if (!shot) {
      name.setCustomValidity(t('required'))
      name.reportValidity()
      return
    }
    void action(async () => {
      const annotation = { shot, note: note.value.trim() || undefined }
      try {
        if (photo) s.rename(photo, annotation)
        else await s.mark({ ...annotation, chapter: chapter.checked ? shot : undefined })
        dirty = true
        photos()
      } finally {
        box.close()
      }
    })
  }
  box.showModal()
  name.select()
}
btn('save').onclick = () =>
  void action(async () => {
    save('route.json', json(plan()), 'application/json')
    dirty = false
    show('done')
  })
btn('book').onclick = () =>
  void action(async () => {
    if (!session) return
    show('busy')
    const archive = await albumZip(session, plan(), locale())
    save('playtest.zip', archive, 'application/zip')
    dirty = false
    show('done')
  })
const resetPositions = bindInput({
  active: () => session,
  pause,
  drop: (f) => void action(() => (session && /\.json$/i.test(f.name) ? load(f) : open(f))),
})
window.addEventListener('beforeunload', (e) => {
  if (dirty && session?.tape.length) {
    e.preventDefault()
    e.returnValue = true
  }
})
