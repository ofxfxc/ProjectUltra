/** @file 在独立世界用正式游戏的绘图、头像、分页与语音试听。读到战斗时由作者代入结果。 */
import { advanceTime } from '../../../engine/index.ts'
import { DialogueBox, pauseAudio, unlock } from '../../../player/index.ts'
import { createTheme } from '../../../kit/index.ts'
import { battleTitle, lineupFor } from '../../project/lineups.ts'
import { channels, type Channel } from '../../project/signals.ts'
import { drawMap } from '../../project/map.ts'
import { button, el, select, options, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import { endings } from '../board.ts'
import type { Book } from './book.ts'
import { Recital } from './reading.ts'

const ok = new Set(['ok']),
  back = new Set(['back']),
  empty = new Set<string>()
const skin = createTheme({ drawMap })

/** @brief 每次打开弹窗创建私有开关。关闭、换句和切语种时释放旧实例及回调。 */
export class Viewer {
  private readonly session: Session
  private readonly book: Book
  private readonly canvas = el<HTMLCanvasElement>('talk-frame')
  private readonly ink = this.canvas.getContext('2d')!
  private readonly box = new DialogueBox()
  private readonly switches = new Map<Channel, HTMLButtonElement>()
  private readonly flags: Set<Channel>
  private readonly ending = select('talk-ending')
  private run?: Recital
  private timer = 0
  private tick = 0
  private last = 0
  private started = 0
  private time = 0
  private stamp = ''
  constructor(s: Session, book: Book) {
    this.session = s
    this.book = book
    this.flags = new Set(s.board.on)
    this.ink.imageSmoothingEnabled = false
    options(this.ending, endings, (_, i) =>
      s.tr(i === 0 ? 'spawn.before' : endings[i] === 'safe' ? 'spawn.safe' : 'spawn.quiet'),
    )
    this.ending.value = s.board.ending
    this.ending.setAttribute('aria-label', s.tr('talk.gates'))
    this.ending.onchange = () => this.load()
    for (const c of channels) {
      const lamp = document.createElement('button')
      lamp.textContent = c
      lamp.dataset.channel = c
      lamp.onclick = () => {
        if (!this.flags.delete(c)) this.flags.add(c)
        this.load()
      }
      this.switches.set(c, lamp)
    }
    el('talk-flags').replaceChildren(...this.switches.values())
    button('talk-hear').onclick = () => this.load(false, true)
    button('talk-test').onclick = () => this.load(true, true)
    button('talk-edit').onclick = () => this.load()
    button('talk-step').onclick = () => this.continue()
    for (const result of ['safe', 'quiet', 'pacified', 'frozen', 'lost'] as const)
      button('talk-' + result).onclick = () => {
        if (this.run?.finish(result)) this.play()
      }
    this.canvas.onclick = (e) => {
      const rect = this.canvas.getBoundingClientRect()
      const hit = this.box.pickTarget(
        ((e.clientX - rect.left) * 768) / rect.width,
        ((e.clientY - rect.top) * 432) / rect.height,
      )
      if (hit && hit.action !== 'choice') this.cursor(hit.index)
      else if (hit || !this.box.complete || !this.run?.world.dialogue?.choices.length)
        this.continue(hit?.index)
    }
    this.canvas.onkeydown = (e) => {
      if (e.isComposing || e.repeat) return
      const line = this.run?.world.dialogue
      if (!line) return
      const n = line.choices.length
      if (['Enter', ' ', 'z', 'Z', 'x', 'X'].includes(e.key)) this.continue()
      else if (n && ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        this.cursor((line.selected + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + n) % n)
      } else return
      e.preventDefault()
    }
  }
  private cursor(index: number) {
    if (this.run?.world.selectChoice(index)) {
      this.paint(0)
    }
  }
  private cleanup() {
    clearTimeout(this.timer)
    cancelAnimationFrame(this.tick)
    this.run?.dispose()
    this.run = undefined
    this.box.reset()
    this.stamp = ''
    this.time = 0
    pauseAudio(true)
  }
  dispose() {
    this.cleanup()
    this.canvas.onclick = null
    this.canvas.onkeydown = null
    this.ending.onchange = null
    for (const id of ['hear', 'test', 'edit', 'step', 'safe', 'quiet', 'pacified', 'frozen', 'lost'])
      button('talk-' + id).onclick = null
    el('talk-flags').replaceChildren()
    el('talk-picks').replaceChildren()
  }
  /** @brief 输入长文时合并接连的重绘，避免每个输入法事件创建一个世界。 */
  schedule() {
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.load(), 90)
  }
  load(test = false, audible = false) {
    this.cleanup()
    const s = this.session,
      b = this.book
    const id = s.board.id
    if (!id) return
    const end = this.ending.value
    this.run = new Recital({
      id,
      draft: s.draft,
      room: s.board.room,
      rows: b.rows,
      locale: b.locale,
      ...(!test ? { index: b.index, answer: b.pick } : {}),
      flags: [...this.flags, ...(end === 'safe' || end === 'quiet' ? (['done', end] as const) : [])],
    })
    if (audible) {
      unlock()
      pauseAudio(false)
      this.play()
    } else this.paint(0, true)
  }
  private play() {
    this.box.reset()
    this.last = this.started = performance.now()
    cancelAnimationFrame(this.tick)
    this.paint(0)
    this.tick = requestAnimationFrame(this.frame)
  }
  private readonly frame = (now: number) => {
    const dt = Math.max(0, Math.min(0.08, (now - this.last) / 1000))
    this.last = now
    this.paint(dt)
    if (this.run?.world.dialogue && now - this.started < 65000)
      this.tick = requestAnimationFrame(this.frame)
  }
  private continue(index?: number) {
    const r = this.run
    if (!r?.world.dialogue) return
    const fast = this.box.advance(0, ok, ok)
    if (fast) {
      this.paint(0, true)
      return
    }
    if (r.preview) {
      if (index !== undefined) this.cursor(index)
      else this.load(false, true)
    } else if (r.next(index)) this.play()
  }
  private paint(dt: number, instant = false) {
    const r = this.run
    if (!r) return
    if (dt > 0) advanceTime(r.game.events, dt, 'dialogue')
    this.time += dt
    const line = r.world.dialogue,
      c = this.ink
    drawMap(c, r.game, this.time, true)
    if (line) {
      this.box.layout(c, line, skin.portrait, skin.dialogue, r.game)
      this.box.advance(dt, empty, instant ? back : empty)
      this.box.draw(c, line, this.time, skin.portrait)
    }
    const key = [
      r.world.lineRevision,
      r.world.encounter,
      line?.selected,
      this.box.complete,
      ...channels.map((key) => r.active(key)),
    ].join()
    if (this.stamp !== key) {
      this.stamp = key
      this.controls(r)
    }
  }
  private controls(r: Recital) {
    const tr = this.session.tr,
      line = r.world.dialogue
    const fight = !!r.world.encounter
    const current = !r.preview
    this.canvas.dataset.state = fight ? 'battle' : current ? (line ? 'dialogue' : 'end') : 'preview'
    this.canvas.setAttribute(
      'aria-label',
      line ? [line.speaker, line.text, ...line.choices.map((c) => c.text)].join(' ') : tr('talk.scene'),
    )
    setText(button('talk-test'), tr(current ? 'talk.restart' : 'talk.test'))
    setText(el('talk-state'), tr(current ? 'talk.signal' : 'talk.gates'))
    button('talk-edit').hidden = !current
    button('talk-hear').hidden = current
    button('talk-step').disabled = !line || !!(line.choices.length && this.box.complete && current)
    this.ending.hidden = current
    for (const [c, node] of this.switches) {
      node.disabled = current
      node.setAttribute('aria-pressed', String(current ? r.active(c) : this.flags.has(c)))
    }
    el('talk-results').hidden = !fight
    if (r.world.encounter) {
      const d = this.session.draft
      const table = lineupFor(d, r.world.encounter)?.settlement
      setText(
        el('talk-result-title'),
        tr('talk.state') + ' · ' + battleTitle(d, r.world.encounter, this.book.locale),
      )
      for (const id of ['pacified', 'frozen'] as const) button('talk-' + id).hidden = !table?.[id]
    }
    const choices = current && line && this.box.complete ? line.choices : []
    el('talk-picks').replaceChildren(
      ...choices.map((v, i) => {
        const pick = document.createElement('button')
        pick.textContent = v.text
        pick.dataset.answer = String(i)
        pick.onclick = () => this.continue(i)
        return pick
      }),
    )
    const tip = !current
      ? 'talk.preview'
      : !r.started
        ? 'talk.hidden'
        : !line && !fight
          ? 'talk.done'
          : 'talk.readHelp'
    setText(el('talk-note'), tr(tip))
  }
}
