/** @file 波次录像的保存、读回和定位。只在暂停或结束后校验，游戏逐帧运行时不反复模拟。 */
import type { WaveRun, WaveTape } from '../../engine/index.ts'
import { inspectTake, recordingFile, routeFile, recordingLimit, Takes, type Take } from '../recording.ts'
import { openChart } from './chart/panel.ts'
import { title, translator } from './chart/ui.ts'
import type { Matrix } from './matrix.ts'
import type { Session } from './state.ts'
import type { Label } from './labels.ts'
import { button, el, input, options, select, setText } from './dom.ts'
import { send } from './download.ts'

/** @brief 试玩时展示当前回放，退出后显示手动保留的版本。原稿和范例相互隔离。 */
export class RunPanel {
  private readonly banks = new WeakMap<Session['history'], Takes>()
  private readonly root = el('rehearsal')
  private readonly issue = el('run-error')
  private readonly cue = select('run-cue')
  private readonly picker = input('run-file')
  private readonly book: Session
  private readonly grid: Matrix
  private active?: Take
  private current?: WaveRun
  private at = -1
  private epoch = 0

  constructor(book: Session, grid: Matrix, play: () => void, seek: (frame: number) => void) {
    this.book = book
    this.grid = grid
    this.cue.onchange = () => this.locate()
    button('run-cell').onclick = () => {
      const take = this.active ?? this.stored
      const contact = take?.cues[this.cue.selectedIndex]
      if (!take || !contact?.cue) return grid.focusTrace()
      const { cue, frame } = contact
      // 切回编辑时会重置当前录像控件。用已校验的独立按键快照重建接触，绝不复制运行中的实体。
      book.refresh(false)
      openChart(book, cue, { tape: take.tape, frame })
    }
    button('run-replay').onclick = play
    button('run-keep').onclick = () => {
      if (!this.active) return
      this.bank.keep(this.active)
      this.draw(this.active, true)
    }
    button('run-remove').onclick = () => {
      this.bank.remove(book.draft, book.index)
      this.reset()
    }
    button('run-open').onclick = () => this.picker.click()
    this.picker.onchange = () => void this.load()
    button('run-save').onclick = () => {
      const take = this.active ?? this.stored
      if (take)
        send(
          book.draft.id + '-wave-' + (book.index + 1) + '.json',
          recordingFile(take),
          'application/json;charset=utf-8',
        )
    }
    button('run-route').onclick = () => {
      const take = this.active ?? this.stored
      if (!take) return
      try {
        send(
          'wave-' + String(book.index + 1).padStart(2, '0') + '.route.json',
          routeFile(book.score, take),
          'application/json;charset=utf-8',
        )
      } catch {
        this.error('record.changed')
      }
    }
    const jump = (lead: number) => {
      const event = (this.active ?? this.stored)?.cues[this.cue.selectedIndex]
      if (!event) return
      if (!this.active) play()
      seek(Math.max(0, event.frame - lead))
    }
    button('run-jump').onclick = () => jump(0)
    button('run-lead').onclick = () => jump(30)
  }

  private get bank() {
    const key = this.book.history
    const existing = this.banks.get(key)
    if (existing) return existing
    const bank = new Takes()
    this.banks.set(key, bank)
    return bank
  }

  get stored() {
    return this.bank.get(this.book.draft, this.book.index)
  }

  private error(key: Label) {
    setText(this.issue, this.book.tr(key))
    this.issue.hidden = false
  }

  private async load() {
    const file = this.picker.files?.[0]
    this.picker.value = ''
    if (!file) return
    const epoch = ++this.epoch
    if (file.size > recordingLimit) return this.error('record.size')
    try {
      const value = await file.text()
      if (this.epoch !== epoch) return
      const take = inspectTake(this.book.draft, this.book.index, JSON.parse(value))
      if (typeof take === 'string') return this.error(take)
      this.bank.keep(take)
      this.reset()
    } catch {
      if (this.epoch === epoch) this.error('record.invalid')
    }
  }

  private locate() {
    const contact = (this.active ?? this.stored)?.cues[this.cue.selectedIndex]
    const cell = this.grid.trace(contact?.cell)
    const button = el('run-cell')
    const row = contact?.cue && this.book.score.chart?.cues.find((c) => c.id === contact.cue)
    const name = row ? title(translator(this.book), row) : cell
    button.hidden = !name
    if (name) setText(button, this.book.tr(row ? 'record.emitter' : 'record.origin') + ' ' + name)
  }

  private draw(take: Take | undefined, live: boolean) {
    const t = this.book.tr,
      status = el('run-result')
    const keep = button('run-keep')
    this.issue.hidden = true
    this.root.hidden = false
    const saved = this.stored
    this.root.dataset.status = take?.status ?? 'none'
    const pinned = take && take === saved
    keep.hidden = !live || !take
    keep.disabled = !!pinned
    setText(keep, t(pinned ? 'record.saved' : saved ? 'record.replace' : 'record.use'))
    button('run-replay').hidden = button('run-remove').hidden = live || !take
    button('run-open').hidden = live
    button('run-route').hidden = button('run-save').hidden = !take
    const before = take?.original
    setText(el('run-help'), t(before ? 'record.adjusted' : take ? 'record.private' : 'record.empty'))
    el('run-comparison').hidden = !before
    if (take) {
      const { frames, result } = take.tape
      if (before) {
        const metrics = (row: string, n: number, out: { hits: number; grazes: number; tp: number }) => {
          const cells = el(row).querySelectorAll('td')
          for (const [i, k] of [n, out.hits, out.grazes, out.tp].entries()) setText(cells[i], String(k))
        }
        metrics('run-previous', before.frames, before)
        metrics('run-local', frames, result)
        setText(status, t(`record.${take.status}`))
      } else
        setText(
          status,
          [
            t(`record.${take.status}`),
            frames + ' ' + t('frame'),
            t('record.hits') + ' ' + result.hits,
            t('record.grazes') + ' ' + result.grazes,
          ].join(' · '),
        )
    } else setText(status, '')
    const cues = take?.cues ?? []
    el('run-events').hidden = !cues.length
    const selected = this.cue.value
    options(
      this.cue,
      cues.map(({ frame, kind, id }) => frame + '/' + kind + '/' + id),
      (_, i) => {
        const { frame, kind, id } = cues[i]
        return 'F' + frame + ' · ' + t(`contact.${kind}`) + ' #' + id
      },
    )
    if (cues.length) {
      this.cue.value = selected
      if (this.cue.selectedIndex < 0)
        this.cue.selectedIndex = Math.max(
          0,
          cues.findIndex((c) => c.kind === 'hit'),
        )
    }
    this.locate()
  }

  reset(live = false, preview?: Take) {
    this.epoch++
    this.grid.trace()
    this.active = preview
    this.current = undefined
    this.at = -1
    this.root.hidden = true
    if (!live && this.book.pane === 'waves') this.draw(this.stored, false)
  }

  /** @brief 回放拖动时复用完整的接触列表。接手后第一帧开始独立录制。 */
  update(run: WaveRun, paused: boolean) {
    if (!paused && !run.done) {
      if (!this.root.hidden) this.grid.trace()
      this.root.hidden = true
      if (!run.replaying) this.active = undefined
      return
    }
    if (this.current === run && this.at === run.frames && !this.root.hidden) return
    this.current = run
    this.at = run.frames
    if (!run.replaying) this.active = undefined
    if (!this.active) {
      const data: WaveTape | undefined = run.tape()
      if (!data) return
      const current = inspectTake(this.book.draft, this.book.index, data)
      if (typeof current === 'string') {
        this.draw(undefined, true)
        this.error(current)
        return
      }
      this.active = current
    } else if (!this.root.hidden) return
    this.draw(this.active, true)
  }
}
