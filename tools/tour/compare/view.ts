/** @file 独立的离线查看器。只读取报告内记录，游戏和路线名称一律作为文本展示。 */
import { display } from '../../../src/maker/publish/credits.ts'
import { language } from '../labels.ts'
import { word, type Word } from './labels.ts'
import { changed, type Review } from './report.ts'
import type { Picture } from './flow.ts'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const pick = (id: string) => el<HTMLSelectElement>(id)
const check = (id: string) => el<HTMLInputElement>(id)
const button = (id: string) => el<HTMLButtonElement>(id)
const review: Review = JSON.parse(el('data').textContent!)
const list = review.comparisons
const labels = pick('lang')
const t = (key: Word) => word(key, labels.value)
const line = (id: string, value: string) => {
  el(id).textContent = display(value)
}
const paths = (id: string, href: string) => (el<HTMLAnchorElement>(id).href = href)
const plural = (a: number, b: number) => (a === b ? String(a) : a + ' → ' + b)
const modes = ['wipe', 'split', 'diff'] as const
let route = list[0],
  pool: Picture[] = [],
  selected = 0,
  mode: (typeof modes)[number] = 'wipe'
labels.value = language(route.locale)
line('old-id', review.before)
line('new-id', review.after)
line('browser', review.browser)

function picture(id: string, host: string, url: string | undefined, label: string) {
  const img = el<HTMLImageElement>(id)
  el(host).hidden = !url
  if (!url) {
    img.removeAttribute('src')
    el(host).removeAttribute('href')
    return
  }
  img.alt = display(label)
  img.src = url
  paths(host, url)
}
function layout() {
  const s = pool[selected]
  const has = !!s?.change?.mask
  const both = !!(s?.before && s.after)
  const show = !both ? 'single' : mode === 'diff' && !has ? 'split' : mode
  el('images').className = show
  check('range').hidden = show !== 'wipe'
  check('range').setAttribute('aria-label', t('wipe'))
  for (const id of modes) {
    button(id).disabled = !both || (id === 'diff' && !has)
    button(id).setAttribute('aria-pressed', String(show === id))
  }
}
function show(at: number, scroll = true) {
  if (!pool.length) return
  selected = Math.max(0, Math.min(pool.length - 1, at))
  const shot = pool[selected],
    a = shot.before,
    b = shot.after,
    delta = shot.change
  const title = (a ?? b)!.title
  for (const [i, btn] of Array.from(el('shots').children).entries()) {
    if (i === selected) {
      btn.setAttribute('aria-current', 'true')
      if (scroll) btn.scrollIntoView({ block: 'nearest' })
    } else btn.removeAttribute('aria-current')
  }
  button('prev').disabled = !selected
  button('next').disabled = selected === pool.length - 1
  const path = route.id + '/'
  picture('original', 'left', a && path + 'before/screens/' + a.file, t('old') + ' · ' + title)
  picture('candidate', 'right', b && path + 'after/screens/' + b.file, t('new') + ' · ' + title)
  picture('mask', 'overlay', delta?.mask && path + delta.mask, t('pixelsTab') + ' · ' + title)
  line('name', title)
  line('note', a?.note ?? b?.note ?? '')
  const frame = a && b ? plural(a.frame, b.frame) : String((a ?? b)!.frame)
  line('frame', t('step') + ' ' + shot.step + '　/　' + t('frame') + ' ' + frame)
  const rect = delta?.rect
  const result =
    !a || !b
      ? t('one')
      : rect && delta
        ? delta.pixels.toLocaleString(labels.value) +
          ' ' +
          t('dots') +
          '　·　' +
          t('box') +
          ' (' +
          rect.x +
          ', ' +
          rect.y +
          ')　' +
          rect.width +
          ' × ' +
          rect.height
        : delta
          ? t('encoding')
          : t('match')
  line('result', a && b && a.frame !== b.frame ? t('shifted') + '　/　' + result : result)
  layout()
}
function gallery(keep?: number) {
  const filter = check('filter')
  const any = route.shots.some(changed)
  filter.disabled = !any
  if (!any) filter.checked = false
  pool = filter.checked ? route.shots.filter(changed) : route.shots
  el('desk').hidden = !pool.length
  el('empty').hidden = !!pool.length
  el('shots').replaceChildren(
    ...pool.map((s, i) => {
      const btn = document.createElement('button')
      btn.className = changed(s) ? 'changed' : ''
      const mark = document.createElement('small')
      mark.textContent = String(s.step)
      const caption = document.createElement('span')
      caption.textContent = display((s.before ?? s.after)!.title)
      btn.append(mark, caption)
      if (changed(s)) {
        const flag = document.createElement('b')
        flag.textContent = '◆'
        flag.setAttribute('aria-label', t('changed'))
        btn.append(flag)
      }
      btn.onclick = () => show(i, false)
      return btn
    }),
  )
  const index = pool.findIndex((s) => s.step === keep)
  const focus = pool.findIndex(changed)
  show(index >= 0 ? index : Math.max(focus, 0), false)
  const active = el('shots').querySelector<HTMLElement>('[aria-current]')
  if (active) el('shots').scrollTop = active.offsetTop - 8
}
function refresh(keep?: number) {
  document.documentElement.lang = labels.value
  document.title = t('compare') + ' · ' + display(route.title)
  for (const node of document.querySelectorAll<HTMLElement>('[data-t]'))
    node.textContent = t(node.dataset.t as Word)
  pick('routes').replaceChildren(
    ...list.map((r) => new Option(r.id + ' · ' + display(r.title) + ' · ' + t(r.status), r.id)),
  )
  pick('routes').value = route.id
  el('select').hidden = list.length === 1
  for (const [id, word] of [
    ['prev', 'previous'],
    ['next', 'next'],
  ] as const) {
    button(id).setAttribute('aria-label', t(word))
    button(id).title = t(word)
  }
  line('title', route.title)
  line('status', t(route.status))
  el('verdict').className = route.status
  const count = route.shots.filter(changed).length
  line(
    'numbers',
    [
      t('frame') + ' ' + plural(...route.frames),
      t('step') + ' ' + plural(...route.steps) + ' / ' + route.expected,
      t('changed') + ' ' + count + ' / ' + route.shots.length,
    ].join('　·　'),
  )
  const f = route.divergence
  el('difference').hidden = !f
  if (f)
    line(
      'difference',
      t('first') +
        '　·　' +
        t('step') +
        ' ' +
        f.step +
        '　/　' +
        t('frame') +
        ' ' +
        f.frame +
        '　/　' +
        f.key +
        '　' +
        JSON.stringify(f.before) +
        ' → ' +
        JSON.stringify(f.after),
    )
  paths('old', route.id + '/before/index.html')
  paths('new', route.id + '/after/index.html')
  paths('route', route.id + '/after/route.json')
  el('route').hidden = route.status === 'flow'
  document.querySelector('.fine')!.textContent = t(route.status === 'flow' ? 'stop' : 'tip')
  gallery(keep)
}
labels.onchange = () => refresh(pool[selected]?.step)
pick('routes').onchange = () => {
  route = list[pick('routes').selectedIndex]
  check('filter').checked = false
  refresh()
}
button('summary').onclick = () => {
  const panel = el('provenance')
  panel.hidden = !panel.hidden
  button('summary').setAttribute('aria-expanded', String(!panel.hidden))
}
button('prev').onclick = () => show(selected - 1)
button('next').onclick = () => show(selected + 1)
check('filter').onchange = () => gallery(pool[selected]?.step)
check('range').oninput = () => el('images').style.setProperty('--divider', check('range').value + '%')
for (const id of modes)
  button(id).onclick = () => {
    mode = id
    layout()
  }
refresh()
