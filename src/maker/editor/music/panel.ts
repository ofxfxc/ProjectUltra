/** @file 战斗和房间共用的编配窗口。独听和条件试用只影响本次播放。 */
import { music, unlock, pauseAudio, tempo } from '../../../player/index.ts'
import { sections, type Stem, type Section } from '../../project/mix.ts'
import { maxTests } from '../../project/tactics.ts'
import { lineupFor } from '../../project/lineups.ts'
import { button, el, options, select, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import { condition } from '../rule-fields.ts'
import { numeric } from '../numeric.ts'
import { Mixing, tracks, type MusicSettings } from './book.ts'

export function openLineMusic(s: Session, key: Section = 'lead') {
  const group = lineupFor(s.draft, s.battle)
  if (group) openMusic(s, group, (book) => s.edit((d) => book.save(lineupFor(d, group.id)!)), key)
}

/** @brief 不传入声部时编辑环境规则。指定声部时提供编队的条件读数。 */
export function openMusic(
  s: Session,
  source: MusicSettings,
  apply: (book: Mixing) => void,
  focus?: Section,
) {
  const dialog = el<HTMLDialogElement>('music-dialog')
  if (dialog.open) return
  const book = new Mixing(source, !!focus, focus ?? 'lead'),
    tr = s.tr
  const track = select('music-track'),
    player = button('music-play'),
    mode = select('music-mode')
  let running = false
  const update = (fn: (row: Stem) => void, group?: string) => {
    book.edit(fn, group)
    render()
  }
  options(track, tracks, (_, i) => tr(`sky.${tracks[i]}`))
  track.onchange = () => {
    book.choose(tracks[track.selectedIndex])
    render()
  }
  const controls = (['level', 'rest'] as const).map((key) => {
    const number = numeric(s, 'music-' + key, (n, id) =>
      update((row) => {
        row[key] = n
      }, id),
    )
    number.node.addEventListener('blur', () => book.split())
    el('music-' + key + '-row').replaceChildren(
      el('music-' + key + '-row').querySelector('span')!,
      number.node,
    )
    return (row: Stem) => number.draw(row[key], [0, 100])
  })
  const tabs = sections.map((key) => {
    const tab = document.createElement('button')
    tab.type = 'button'
    tab.id = 'music-part-' + key
    const bar = document.createElement('i'),
      name = document.createElement('span'),
      read = document.createElement('b')
    name.textContent = tr(`music.${key}`)
    tab.onclick = () => {
      book.select(key)
      render()
    }
    tab.append(name, bar, read)
    return {
      tab,
      draw() {
        const level = book.level(key),
          active = Object.hasOwn(book.score.mix, key)
        tab.setAttribute('aria-pressed', String(key === book.part))
        tab.classList.toggle('silent', !active || (book.solo && key !== book.part))
        tab.classList.toggle('assigned', book.has(key))
        bar.style.setProperty('--level', level + '%')
        setText(read, active ? level + '%' : '—')
      },
    }
  })
  el('music-sections').replaceChildren(...tabs.map((t) => t.tab))
  const tests = el('music-tests')
  tests.replaceChildren()
  const fields = focus
    ? Array.from({ length: maxTests }, (_, i) => condition(s, i, update, 'music'))
    : []
  el('music-criteria').hidden = !focus
  el('music-inherit').hidden = !!source.song && source.song !== 'off' && source.song !== 'auto'
  setText(el('music-tips'), tr(focus ? 'music.tips' : 'music.map'))
  function stop() {
    running = false
    music('off')
    pauseAudio(true)
  }
  function render() {
    const row = book.row,
      gate = !!row.tests.length
    for (const t of tabs) t.draw()
    setText(el('music-bpm'), tempo[book.song] + ' BPM')
    setText(el('music-part'), tr(`music.${book.part}`))
    setText(el('music-level-title'), tr(gate ? 'music.yes' : 'music.level'))
    setText(player, tr(running ? 'music.stop' : 'music.play'))
    player.setAttribute('aria-pressed', String(running))
    setText(button('music-solo'), tr(book.solo ? 'music.full' : 'music.solo'))
    button('music-solo').setAttribute('aria-pressed', String(book.solo))
    el('music-quiet').hidden = Object.hasOwn(book.score.mix, book.part)
    track.value = book.song
    button('music-undo').disabled = !book.canUndo
    button('music-redo').disabled = !book.canRedo
    button('music-reset').disabled = !book.has(book.part)
    button('music-add').disabled = row.tests.length >= maxTests
    el('music-rest-row').hidden = el('music-toggle').hidden = tests.hidden = !gate
    setText(el('music-toggle'), tr(book.muted.has(book.part) ? 'music.pass' : 'music.rest'))
    mode.value = row.mode
    mode.hidden = row.tests.length < 2
    for (const draw of controls) draw(row)
    fields.forEach((draw, i) => draw(row.tests[i]))
    if (running) music(book.listen())
  }
  function undo(redo = false) {
    if (book.undo(redo)) render()
  }
  mode.onchange = () =>
    update((row) => {
      row.mode = mode.value as Stem['mode']
    })
  button('music-add').onclick = () => {
    if (book.row.tests.length >= maxTests) return
    update((row) => {
      row.tests.push({ fact: 'active', op: 'eq', value: 1 })
    })
    select('fact-music-' + (book.row.tests.length - 1)).focus()
  }
  player.onclick = () => {
    if (running) stop()
    else {
      running = true
      unlock()
      music(book.listen())
      pauseAudio(false)
    }
    render()
  }
  button('music-solo').onclick = () => {
    book.solo = !book.solo
    render()
  }
  button('music-reset').onclick = () => {
    book.edit()
    render()
  }
  button('music-toggle').onclick = () => {
    if (!book.muted.delete(book.part)) book.muted.add(book.part)
    render()
  }
  button('music-undo').onclick = () => undo()
  button('music-redo').onclick = () => undo(true)
  const exit = () => {
    if (running) stop()
    dialog.close()
  }
  dialog.oncancel = () => {
    if (running) stop()
  }
  button('music-cancel').onclick = exit
  button('music-apply').onclick = () => {
    exit()
    apply(book)
  }
  dialog.onkeydown = (e) => {
    if (e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey)) return
    const key = e.key.toLowerCase()
    if (key === 'z' || key === 'y') {
      e.stopPropagation()
      e.preventDefault()
      undo(e.shiftKey || key === 'y')
    }
  }
  dialog.onclose = () => {
    if (dialog.open) return
    if (running) stop()
    for (const node of dialog.querySelectorAll<HTMLElement>('input,select,button'))
      node.onclick = node.oninput = node.onchange = null
    tests.replaceChildren()
    dialog.onkeydown = dialog.onclose = dialog.oncancel = null
  }
  render()
  dialog.showModal()
  dialog.scrollTop = 0
  player.focus({ preventScroll: true })
}
