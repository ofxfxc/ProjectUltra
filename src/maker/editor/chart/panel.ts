/** @file 编排控制器。对话框独享暂存和历史，取消时释放试跑，应用时一次写回选中的作品。 */
import type { WaveTape } from '../../../engine/index.ts'
import { kinds, spanRange } from '../../../chart/model.ts'
import { readBacking } from '../../../chart/backing.ts'
import { readChart } from '../../../chart/read.ts'
import { button, el, input, options, select, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import { ChartBook, earliest, snap } from './book.ts'
import { inspect } from './inspector.ts'
import { transfer } from './transfer.ts'
import { Palette } from './palette.ts'
import { preview } from './preview.ts'
import { ruler } from './ruler.ts'
import { status } from './status.ts'
import { cause, sketch, sketches } from './sketch.ts'
import { millis, numberField, translator, type ChartUI, type Tab } from './ui.ts'

const mounted = new WeakMap<HTMLDialogElement, AbortController>()
function release(dialog: HTMLDialogElement) {
  for (const node of dialog.querySelectorAll<HTMLElement>('input,select,button')) {
    node.onclick = node.onchange = node.oninput = node.onblur = node.onkeydown = null
  }
  el('chart-fields').replaceChildren()
  dialog.onclose = dialog.onkeydown = null
  mounted.delete(dialog)
}
const section = (book: ChartBook) => (book.row?.kind === 'fire' ? 'fire' : 'effects')

/** @brief 可从波次、信号表或试跑接触直接进入指定轨。录像只读取已验证的按键。 */
export function openChart(
  s: Session,
  id?: string,
  contact?: { frame: number; tape: WaveTape },
  initial?: Tab,
) {
  const dialog = el<HTMLDialogElement>('chart-dialog')
  if (dialog.open) return
  mounted.get(dialog)?.abort()
  const life = new AbortController()
  mounted.set(dialog, life)
  life.signal.addEventListener('abort', () => release(dialog), { once: true })
  const index = s.index
  const b = new ChartBook(s.score.chart, id, s.score)
  const tr = translator(s)
  const length = input('chart-span-ms')
  const menu = select('chart-sketch')
  const snapMenu = select('chart-snap')
  s.history.split()
  let tab: Tab = initial ?? section(b)
  const ui: ChartUI = {
    tr,
    palette: new Palette(s.draft),
    signal: life.signal,
    change,
    tab(next) {
      tab = next
      b.split()
      form()
    },
  }
  const scale = ruler(
    s,
    b,
    {
      tr,
      focus,
      move(i, n) {
        if (b.index !== i) return
        if (
          b.update((c) => {
            c.at = n
          }, 'slide')
        ) {
          change(true, true)
          locate()
        } else status(b, tr)
      },
      seek: (t) => stage.seek(t),
    },
    life.signal,
  )
  const stage = preview(s, b, ui, life.signal, scale.tick, contact?.tape)
  function locate() {
    if (b.row) stage.seek(Math.min(earliest(b.chart.cues, b.row) + 17, b.chart.duration))
    else stage.seek(0)
  }
  function form(reset = false) {
    const current = document.activeElement
    if (reset || (tab !== 'timing' && (tab === 'effects') === (b.row?.kind === 'fire'))) {
      tab = section(b)
      el('chart-detail').scrollTop = 0
    }
    inspect(s, b, ui, tab)
    if (current instanceof HTMLElement && current.id && !current.isConnected) {
      const next = document.getElementById(current.id)
      if (next && dialog.contains(next)) next.focus({ preventScroll: true })
    }
    status(b, tr)
  }
  function refresh() {
    ui.palette.preview.waves[index] = { ...s.score, ...b.backing, chart: b.chart }
    setText(
      el('chart-wave'),
      tr('nameWave') +
        ' ' +
        String(index + 1).padStart(2, '0') +
        '  /  ' +
        s.tr(b.backing?.mode ?? s.score.mode),
    )

    numberField(
      length,
      b.chart.duration,
      spanRange,
      (n) => {
        const ok = b.setup({ duration: n }, 'span')
        change(ok, true)
        return ok
      },
      () => b.split(),
    )
    length.removeAttribute('aria-invalid')
    input('chart-grid').checked = b.chart.grid
  }
  function change(ok: boolean, rebuild = false, preserve = false) {
    if (!ok) {
      status(b, tr)
      return
    }
    if (rebuild) form()
    else status(b, tr)
    scale.refresh()
    if (!preserve) stage.restart()
  }
  function focus(i: number, seek: boolean) {
    const changed = i !== b.index
    if (!b.select(i)) return
    if (changed) form(true)
    else status(b, tr)
    scale.refresh()
    if (seek) locate()
    else stage.paint()
  }
  function renew(ok: boolean, reset = true, jump = true) {
    if (!ok) {
      status(b, tr)
      return
    }
    refresh()
    form(reset)
    scale.refresh()
    scale.reveal()
    stage.restart()
    if (jump) locate()
  }
  function history(redo = false) {
    renew(b.undo(redo), false, false)
  }
  function apply(remove = false) {
    const result = remove ? undefined : readChart(b.chart)
    life.abort()
    dialog.close()
    s.edit((d) => {
      if (result) {
        ui.palette.commit(d, result)
        d.waves[index] = { ...d.waves[index], ...(b.backing && readBacking(b.backing)), chart: result }
      } else delete d.waves[index].chart
    })
  }
  options(menu, ['', ...sketches], (_, i) => (i ? tr(sketches[i - 1]) : tr('choose')))
  menu.onchange = () => {
    const key = sketches[menu.selectedIndex - 1]
    menu.selectedIndex = 0
    if (!key) return
    renew(b.replace(sketch(key)), true, false)
    stage.seek(1150)
  }
  options(snapMenu, ['1', '10', '50', '-4', '-2', '-1'], (v) => {
    const n = Number(v)
    return n === 1 ? tr('none') : n > 0 ? v + ' ms' : (n === -1 ? '1' : '1/' + -n) + ' ' + tr('beat')
  })
  snapMenu.value = '50'
  for (const key of kinds)
    button('chart-add-' + key).onclick = () => {
      renew(b.add(key, snap(stage.ms, scale.quantum(), b.chart.duration - 1)))
    }
  button('chart-chain').onclick = () => {
    if (!b.row || b.row.kind !== 'fire') return
    const { id, life } = b.row
    if (!b.add('fire', 0, cause(id, 'age', Math.min(520, Math.floor(life * 0.5))))) return status(b, tr)
    tab = 'timing'
    renew(true, false)
  }
  button('chart-file').onclick = () => {
    stage.pause()
    transfer(b, ui, stage.ms, index, renew, s.tr)
  }
  button('chart-undo').onclick = () => history()
  button('chart-redo').onclick = () => history(true)
  button('chart-before').onclick = () => renew(b.move(-1), false, false)
  button('chart-after').onclick = () => renew(b.move(1), false, false)
  button('chart-focus').onclick = () => {
    locate()
    scale.reveal()
  }
  button('chart-copy').onclick = () => renew(b.add('copy', 0))
  button('chart-remove').onclick = () => renew(b.remove())
  input('chart-grid').onchange = () => change(b.setup({ grid: input('chart-grid').checked }))
  button('chart-apply').onclick = () => apply()
  button('chart-cancel').onclick = () => dialog.close()
  button('chart-clear').hidden = !s.score.chart
  button('chart-clear').onclick = () => apply(true)
  dialog.onkeydown = (e) => {
    if (e.isComposing || e.altKey) return
    if (e.key === ' ' && (e.target === el('chart-preview') || e.target === dialog)) {
      e.preventDefault()
      if (!e.repeat) stage.toggle()
      return
    }
    if (!(e.ctrlKey || e.metaKey)) return
    const k = e.key.toLowerCase()
    if (k !== 'z' && k !== 'y') return
    e.preventDefault()
    e.stopPropagation()
    history(e.shiftKey || k === 'y')
  }
  dialog.onclose = () => {
    if (!dialog.open) life.abort()
  }
  refresh()
  form()
  scale.refresh()
  dialog.showModal()
  scale.reveal()
  dialog.scrollTop = el('chart-detail').scrollTop = 0
  if (contact) stage.seek((contact.frame * 1000) / 60)
  else if (id) locate()
  else stage.seek(b.row ? Math.min(1150, b.chart.duration / 3) : 0)
  const start = initial === 'image' ? document.getElementById('chart-image-source') : null
  if (start) {
    start.scrollIntoView({ block: 'nearest' })
    start.focus({ preventScroll: true })
  } else button('chart-play').focus({ preventScroll: true })
}

/** @brief 按波次和稳定的轨道编号定位，供信号检查和断点列表共用。 */
export function jumpChart(s: Session, wave: number, id: string, tab?: Tab) {
  const chart = s.draft.waves[wave]?.chart
  if (!chart?.cues.some((c) => c.id === id)) return false
  s.pane = 'waves'
  s.index = wave
  s.history.split()
  s.refresh(true)
  openChart(s, id, undefined, tab)
  return true
}
export function waveSummary(s: Session) {
  const chart = s.score.chart,
    tr = translator(s)
  const empty = tr('blank')
  const solo = chart && !chart.grid
  for (const id of ['gridbar', 'matrix', 'paint-help']) el(id).hidden = !!solo
  setText(
    el('chart-label'),
    chart
      ? chart.cues.length +
          ' ' +
          tr('tracks') +
          ' · ' +
          millis(chart.duration) +
          ' s · ' +
          tr(chart.grid ? 'grid' : 'solo')
      : empty,
  )
}
