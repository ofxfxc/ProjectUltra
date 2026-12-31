/** @file 在时间轴副本上导入、合并或导出一份弹幕，不连带其他剧本内容。 */
import { readChartFile, shareChart, type ChartFile } from '../../../chart/index.ts'
import type { Session } from '../state.ts'
import { button, el, input, setText } from '../dom.ts'
import { status } from './status.ts'
import { send } from '../download.ts'
import type { ChartBook } from './book.ts'
import { millis, type ChartUI, type Translate } from './ui.ts'

function message(e: unknown, tr: Translate) {
  const name = e instanceof RangeError ? e.message : ''
  if (name === 'size') return tr('fileSize')
  if (name === 'chart.duration') return tr('fileLong')
  if (name === 'chart.credit') return tr('fileCredit')
  if (name === 'chart.cues') return tr('err.limit')
  if (name === 'chart.projectiles') return tr('err.projectiles')
  if (name === 'chart.events') return tr('err.events')
  if (['art.size', 'art.area', 'art.sources'].includes(name)) return tr('fileRoom')
  return tr('fileInvalid') + (name ? ' · ' + name : '')
}

/** @brief 读取完成后先列出外来写入，不经过作者勾选的联动保持断开。关闭窗口使等待中的读取失效。 */
export function transfer(
  b: ChartBook,
  ui: ChartUI,
  at: number,
  wave: number,
  renew: (changed: boolean) => void,
  label: Session['tr'],
) {
  const dialog = el<HTMLDialogElement>('chart-transfer')
  if (dialog.open) return
  const { tr, palette } = ui,
    notice = el('chart-file-state'),
    panel = el('chart-incoming')
  const include = input('chart-include'),
    connect = input('chart-connect'),
    fileInput = input('chart-file-input')
  const credit = el<HTMLTextAreaElement>('chart-credit')
  const life = new AbortController()
  const { signal } = life
  let selected: ChartFile | undefined
  let epoch = 0
  const close = () => {
    if (dialog.open) return
    life.abort()
    fileInput.value = ''
    ui.signal.removeEventListener('abort', dispose)
    b.split()
    if (!ui.signal.aborted) status(b, tr)
  }
  function dispose() {
    dialog.close()
    close()
  }
  dialog.addEventListener('close', close, { signal })
  ui.signal.addEventListener('abort', dispose, { once: true })
  b.split()
  credit.value = b.chart.credit ?? ''
  include.checked = false
  panel.hidden = true
  connect.checked = false
  setText(notice, '')
  setText(el('chart-file-place'), tr('fileHere') + ' · ' + millis(at) + ' s')
  const click = (id: string, run: () => void) =>
    button('chart-' + id).addEventListener('click', run, { signal })
  click('file-back', dispose)
  credit.addEventListener(
    'input',
    () => {
      b.setup({ credit: credit.value }, 'credit')
    },
    { signal },
  )
  click('save-file', () => {
    try {
      const file = shareChart(b.chart, palette.preview.art, include.checked ? b.backing : undefined)
      send(
        'wave-' + String(wave + 1).padStart(2, '0') + '.chart.json',
        JSON.stringify(file),
        'application/json',
      )
      setText(notice, '')
    } catch (e) {
      setText(notice, message(e, tr))
    }
  })
  const pick = button('chart-pick')
  pick.disabled = false
  click('pick', () => {
    fileInput.value = ''
    fileInput.click()
  })
  fileInput.addEventListener(
    'change',
    async () => {
      const file = fileInput.files?.[0]
      if (!file) return
      // 拖放和辅助技术也可以在上一次读取结束前更换文件。只让最后一次选择写回界面。
      const ticket = ++epoch
      const current = () => !signal.aborted && dialog.open && ticket === epoch
      fileInput.value = ''
      panel.hidden = pick.disabled = true
      selected = undefined
      setText(notice, tr('fileReading'))
      try {
        if (file.size > 2 * 1024 * 1024) throw RangeError('size')
        const raw = await file.text()
        if (!current()) return
        selected = readChartFile(JSON.parse(raw))
        const { chart, sources } = selected,
          channels = new Set<string>()
        for (const c of chart.cues) if (c.kind === 'mark' && c.send) channels.add(c.send.channel)
        setText(el('chart-filename'), file.name)
        setText(
          el('chart-file-stats'),
          millis(chart.duration) +
            ' s · ' +
            tr('tracks') +
            ' ' +
            chart.cues.length +
            ' · ' +
            tr('fileCount') +
            ' ' +
            sources.length,
        )
        setText(el('chart-file-credit'), chart.credit ?? '')
        const base = selected.backing
        button('chart-file-whole').hidden = !base
        setText(
          el('chart-backing'),
          base
            ? [
                label(base.mode),
                label('damage') + ' ' + base.damage,
                label('beat') + ' ' + base.beat + ' ms',
                label('speed') + ' ' + base.speed + ' px/s',
                label('tilt') + ' ' + base.tilt + '°',
              ].join(' · ')
            : '',
        )
        connect.checked = false
        el('chart-switches').hidden = channels.size === 0
        setText(el('chart-ports'), [...channels].join(' · '))
        setText(notice, '')
        panel.hidden = false
        panel.scrollIntoView({ block: 'nearest' })
      } catch (e) {
        if (current()) setText(notice, message(e, tr))
      } finally {
        if (current()) pick.disabled = false
      }
    },
    { signal },
  )
  function use(merge: boolean, whole = false) {
    if (!selected) return
    try {
      const index = merge ? b.chart.cues.length : 0
      const next = palette.receive(selected, connect.checked, merge ? { base: b.chart, at } : undefined)
      const changed = b.replace(next, index, whole ? selected.backing : undefined)
      dispose()
      renew(changed)
    } catch (e) {
      setText(notice, message(e, tr))
      notice.scrollIntoView({ block: 'nearest' })
    }
  }
  click('file-whole', () => use(false, true))
  click('file-join', () => use(true))
  click('file-replace', () => use(false))
  dialog.showModal()
  dialog.scrollTop = 0
  pick.focus({ preventScroll: true })
}
