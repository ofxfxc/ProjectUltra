/** @file 为任意可对话物件编排文本、条件与动作。只有“应用”会改变整部作品。 */
import { invalidLiteral, blankLiteral } from '../../variables.ts'
import { scenery, nameOfRoom } from '../../project/atlas.ts'
import { maxSpeech, speechBytes } from '../../project/speech.ts'
import type { Locale } from '../../project/draft.ts'
import type { Piece } from '../../project/pieces.ts'
import type { Session } from '../state.ts'
import { el, button, input, select, setText } from '../dom.ts'
import { openReel } from '../reel/panel.ts'
import { Book } from './book.ts'
import { Viewer } from './viewer.ts'
import { fields, type Sync } from './fields.ts'

function tabs(s: Session, b: Book, sync: Sync) {
  const t = s.tr,
    list = el('talk-list')
  function nav() {
    const before = list.scrollTop
    list.replaceChildren(
      ...b.rows.map((row, i) => {
        const item = document.createElement('button')
        item.dataset.row = String(i)
        item.setAttribute('aria-current', String(b.index === i))
        const clip = row.auto ? t('talk.silent') : row.text[b.locale].trim().replace(/\n/g, ' ') || '…'
        const num = document.createElement('span'),
          text = document.createElement('span'),
          count = document.createElement('small')
        num.textContent = String(i + 1).padStart(2, '0')
        text.textContent = clip
        item.title = clip
        count.textContent = [
          row.tests?.length ? '◇' + row.tests.length : '',
          row.challenge ? '⚔' : '',
          row.answers ? '↳' + row.answers.length : '',
          row.send?.channel ?? '',
        ]
          .filter(Boolean)
          .join(' ')
        item.append(num, text, count)
        item.onclick = () => {
          b.select(i)
          sync()
        }
        return item
      }),
    )
    list.scrollTop = before
    const active = list.querySelector<HTMLElement>('[aria-current=true]')
    if (active) {
      const top = active.offsetTop,
        bottom = top + active.offsetHeight
      if (top < before) list.scrollTop = top
      else if (bottom > before + list.clientHeight) list.scrollTop = bottom - list.clientHeight
    }
  }
  return (quick: boolean) => {
    nav()
    if (quick) return
    const items = [-1, ...(b.row.answers ?? []).map((_, i) => i)].map((i) => {
      const tab = document.createElement('button')
      tab.dataset.branch = String(i)
      tab.setAttribute('aria-pressed', String(b.pick === i))
      tab.textContent = i < 0 ? t('talk.main') : t('speech.option') + ' ' + (i + 1)
      tab.onclick = () => {
        b.select(b.index, i)
        sync()
      }
      return tab
    })
    const plus = document.createElement('button')
    plus.id = 'talk-plus'
    plus.textContent = t('talk.addChoice')
    plus.disabled = b.filled
    plus.onclick = () => {
      if (b.option()) {
        sync()
        input('talk-choice').focus({ preventScroll: true })
      }
    }
    el('talk-turns').replaceChildren(...items, plus)
    setText(el('talk-count'), t('speech.row') + ' ' + b.rows.length + ' / ' + maxSpeech.lines)
    setText(
      el('talk-here'),
      t('speech.row') +
        ' ' +
        (b.index + 1) +
        (b.answer ? ' · ' + t('speech.option') + ' ' + (b.pick + 1) : ''),
    )
    const n = b.answer ? b.row.answers!.length : b.rows.length
    const at = b.answer ? b.pick : b.index
    button('talk-up').disabled = at === 0
    button('talk-down').disabled = at === n - 1
    button('talk-remove').disabled = n === 1 && !b.answer
    button('talk-insert').disabled = button('talk-copy').disabled = b.full
  }
}

interface Focus {
  locale: Locale
  line: number
  answer?: number
  track?: number
}

/** @brief 从地图或发行检查进入同一个工作副本。切换译文不会更改游戏默认语言。 */
export function openSpeech(s: Session, focus?: Focus) {
  const p = s.board.selected(s.page)
  if (!p || p.act !== 'talk') return
  s.history.split()
  const modal = el<HTMLDialogElement>('talk-dialog'),
    book = new Book(p, s.draft.locale)
  if (focus) {
    book.locale = focus.locale
    book.select(focus.line, focus.answer)
  }
  const viewer = new Viewer(s, book),
    locale = select('talk-locale')
  const cards = tabs(s, book, refresh),
    sync = fields(s, book, refresh)
  const original = input('talk-original')
  original.checked = false
  el('talk-revert').hidden = !p.speech
  const other = speechBytes(scenery(s.draft).filter((item) => item !== p))
  const label = p.label?.[s.draft.locale]?.trim() || s.tr('act.talk')
  setText(el('talk-object'), nameOfRoom(s.draft, s.board.room) + ' · ' + label)
  locale.value = book.locale
  locale.onchange = () => {
    book.locale = locale.value as Locale
    book.split()
    refresh()
  }
  original.onchange = () => refresh()
  const editScene = (track?: number) => {
    viewer.load()
    openReel(s, book, () => refresh(), track)
  }
  button('talk-reel').onclick = () => editScene()
  function refresh(quick = false) {
    const reset = original.checked
    button('talk-undo').disabled = !book.back || reset
    button('talk-redo').disabled = !book.forward || reset
    const full = !reset && other + speechBytes([{ speech: book.rows }]) > maxSpeech.bytes
    button('talk-apply').disabled = full
    const warn = el('talk-warn')
    warn.hidden = !reset && !full
    setText(warn, reset ? s.tr('talk.simple') : full ? s.tr('talk.budget') : '')
    el('talk-card').inert = el('talk-turns').inert = el('talk-work').classList.toggle('revert', reset)
    el('talk-index').inert = reset
    cards(quick)
    if (!quick) sync()
    if (quick) viewer.schedule()
    else viewer.load()
  }
  const run = (id: string, f: () => boolean) => {
    button('talk-' + id).onclick = () => {
      if (f()) refresh()
    }
  }
  run('undo', () => book.undo())
  run('redo', () => book.undo(true))
  run('insert', () => book.insert())
  run('copy', () => book.insert(true))
  run('up', () => book.shift(-1))
  run('down', () => book.shift(1))
  run('remove', () => book.remove())
  button('talk-cancel').onclick = () => modal.close()
  button('talk-apply').onclick = () => {
    if (s.board.selected(s.page) !== p) {
      modal.close()
      return
    }
    s.editPage((page) => {
      const piece = page.pieces!.find((q) => q.id === p.id)!
      if (original.checked) delete piece.speech
      else piece.speech = book.rows
    })
    modal.close()
  }
  modal.onkeydown = (e) => {
    e.stopPropagation()
    if (e.isComposing || !(e.metaKey || e.ctrlKey)) return
    const direction = e.key.toLowerCase()
    if (direction === 'z' || direction === 'y') {
      e.preventDefault()
      button(direction === 'y' || e.shiftKey ? 'talk-redo' : 'talk-undo').click()
    }
  }
  modal.onclose = () => {
    viewer.dispose()
    for (const node of modal.querySelectorAll<HTMLElement>('button,input,textarea,select')) {
      node.onblur = node.oninput = node.onclick = node.onchange = null
    }
    modal.onkeydown = modal.onclose = null
  }
  modal.showModal()
  modal.scrollTop = 0
  for (const elem of modal.querySelectorAll('.talk-view,.talk-fields,#talk-list,#talk-work'))
    elem.scrollTop = 0
  refresh()
  if (focus?.track !== undefined) return editScene(focus.track)
  if (focus) {
    const label = book.answer?.text[book.locale]?.trim() ?? ''
    const node = book.answer
      ? blankLiteral(label) || invalidLiteral(label)
        ? 'talk-choice'
        : 'talk-reply'
      : invalidLiteral(book.row.name?.[book.locale] ?? '')
        ? 'talk-name'
        : book.row.auto
          ? 'talk-auto'
          : 'talk-text'
    el(node).focus()
  }
}

/** @brief 未展开编排时保留简单的单句输入，不要求作者先建一个空分支。 */
export function speechPanel(s: Session) {
  const open = button('piece-speech')
  open.onclick = () => openSpeech(s)
  return (p: Piece) => {
    open.hidden = p.act !== 'talk'
    setText(el('piece-rows'), p.speech ? String(p.speech.length) : '＋')
  }
}
