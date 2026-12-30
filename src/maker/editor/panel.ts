/** @file 每个输入只绑定一次。打字或拖动期间保留浏览器焦点、光标和输入法。 */
import { foeFields, type FoeField } from '../project/members.ts'
import { phasePanel } from './phase-panel.ts'
import { actPanel } from './act-panel.ts'
import { rosterPanel } from './roster.ts'
import { maxWaves } from '../project/limits.ts'
import { voices } from '../../player/index.ts'
import { preset } from '../defaults.ts'
import {
  delivery,
  menus,
  modes,
  ranges,
  textLimits,
  type Draft,
  type Field,
  type Score,
} from '../project/draft.ts'
import { button, el, options, select, setText, translate } from './dom.ts'
import { shelfPanel } from './shelf-panel.ts'
import { PlacementUI } from './placement.ts'
import { LookEditor } from './look-editor.ts'
import { changeWave } from '../project/tactics.ts'
import { RulePanel } from './rules.ts'
import { openChart, waveSummary } from './chart/panel.ts'
import { Matrix } from './matrix.ts'
import type { Session } from './state.ts'
import type { Pane } from './stage.ts'
import type { Label } from './labels.ts'

type VoiceSelect = 'voice' | 'enemyVoice'
type Scale = Exclude<keyof typeof ranges, VoiceSelect>
type Global = 'rate' | 'mercy' | 'hp'
type Choice = 'mode' | VoiceSelect | 'effect' | 'menu'
const unit = { rate: '', hp: ' HP', tilt: '°', beat: ' ms', damage: '', speed: ' px/s' }
const presets = voices.map((_, i) => String(i))
const choices = { mode: modes, effect: delivery, menu: menus, voice: presets, enemyVoice: presets }
function isVoice(key: Choice): key is VoiceSelect {
  return key === 'voice' || key === 'enemyVoice'
}
function caption(box: HTMLElement, key: string) {
  const text = document.createElement('span')
  const title = document.createElement('span')
  title.dataset.t = key
  text.append(title)
  box.append(text)
  return text
}
function numberBox(box: HTMLElement, key: Scale, book: Session) {
  const text = caption(box, key),
    output = document.createElement('output')
  const range = document.createElement('input')
  range.type = 'range'
  range.min = String(ranges[key][0])
  range.max = String(ranges[key][1])
  range.id = 'edit-' + key
  output.htmlFor.add(range.id)
  text.append(output)
  box.append(range)
  const global = (k: Scale): k is Global => k === 'rate' || k === 'hp' || k === 'mercy'
  range.oninput = () => {
    const n = Number(range.value)
    book.edit((d) => {
      if (key === 'hp' || key === 'mercy') book.role(d)[key] = n
      else if (global(key)) d[key] = n
      else d.waves[book.index][key] = n
    }, key)
  }
  range.onchange = () => book.history.split()
  return () => {
    const n = global(key) ? (key === 'rate' ? book.draft.rate : book.role()[key]) : book.score[key]
    if (key === 'hp') {
      const floor = book.role().gates?.[0]?.hp ?? 0
      range.min = String(Math.max(ranges.hp[0], floor + 1))
      range.title = floor ? book.tr('gate.hpHint') + ' ≥ ' + range.min : ''
    }
    range.value = String(n)
    setText(output, key === 'mercy' ? n + '% / ' + (100 - n) + '%' : n + unit[key])
  }
}

function selector(box: HTMLElement, key: Choice, book: Session) {
  const id = key === 'mode' ? 'soul' : key
  caption(box, id)
  const list = document.createElement('select')
  list.id = 'edit-' + key
  box.append(list)
  list.onchange = () => {
    const v = list.value
    book.edit((d) => {
      if (key === 'enemyVoice') book.role(d)[key] = Number(v)
      else if (isVoice(key)) d[key] = Number(v)
      else if (key === 'effect') d.effect = v as Draft['effect']
      else if (key === 'mode') d.waves[book.index].mode = v as Score['mode']
      else d.menu = v as Draft['menu']
    })
  }
  return () => {
    options(list, choices[key], (v, i) =>
      isVoice(key) ? '#' + i + ' · ' + voices[i].pitch + ' Hz' : book.tr(v as Label),
    )
    list.value = String(
      key === 'mode' ? book.score.mode : key === 'enemyVoice' ? book.role()[key] : book.draft[key],
    )
  }
}

function message(box: HTMLElement, key: Field, book: Session) {
  caption(box, key)
  const rows = box.dataset.rows
  const node = rows ? document.createElement('textarea') : document.createElement('input')
  node.id = 'edit-' + key
  const personal = (field: Field): field is FoeField => foeFields.some((name) => name === field)
  node.maxLength = textLimits[key]
  if (node instanceof HTMLTextAreaElement) node.rows = Number(rows)
  box.append(node)
  node.oninput = () => {
    const value = node.value
    book.edit((d) => {
      if (personal(key)) book.role(d).lines[d.locale][key] = value
      else d.lines[d.locale][key] = value
    }, key)
  }
  node.onfocus = () => {
    const line = key === 'safe' || key === 'quiet' ? key : 'hello'
    if (book.line !== line) {
      book.line = line
      book.refresh(false)
    }
  }
  node.onblur = () => book.history.split()
  return () => {
    const value = personal(key)
      ? book.role().lines[book.draft.locale][key]
      : book.draft.lines[book.draft.locale][key]
    if (node.value !== value) node.value = value
    node.lang = book.draft.locale
  }
}

/** @brief 页面布局由模板决定，所有文案按语言即时替换。 */
export class Panel {
  readonly look: LookEditor
  readonly rules: RulePanel
  readonly matrix: Matrix
  private readonly phases: () => void
  private readonly acts: () => void
  private readonly roster: () => void
  private readonly shelf: () => void
  private readonly placement: PlacementUI
  private readonly book: Session
  private readonly sync: (() => void)[] = []
  private readonly numbers: (() => void)[] = []
  constructor(s: Session) {
    this.book = s
    this.shelf = shelfPanel(s)
    this.look = new LookEditor(s)
    this.rules = new RulePanel(s)
    this.roster = rosterPanel(s, this.rules)
    const phases = phasePanel(s)
    this.phases = phases.draw
    this.acts = actPanel(s, this.rules, phases.focus)
    this.matrix = new Matrix(s)
    this.placement = new PlacementUI(s)
    for (const label of document.querySelectorAll<HTMLElement>('[data-field]'))
      this.sync.push(message(label, label.dataset.field as Field, s))
    for (const label of document.querySelectorAll<HTMLElement>('[data-scale]'))
      this.numbers.push(numberBox(label, label.dataset.scale as Scale, s))
    for (const label of document.querySelectorAll<HTMLElement>('[data-choice]'))
      this.sync.push(selector(label, label.dataset.choice as Choice, s))
    for (const tab of document.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
      tab.onclick = () => {
        s.pane = tab.dataset.tab as Pane
        s.sample.plain = false
        s.history.split()
        s.refresh(true)
      }
    }
    select('lang').onchange = (e) => {
      const node = e.target as HTMLSelectElement
      s.edit((d) => {
        d.locale = node.value as Draft['locale']
      })
    }
    select('wave').onchange = () => {
      s.index = Number(select('wave').value)
      s.history.split()
      s.refresh(true)
    }
    button('chart-open').onclick = () => openChart(s)
    button('restore').onclick = () =>
      s.edit((d) => {
        // 重置八拍格不会抹掉另一个编辑器编写的时间轴。
        Object.assign(d.waves[s.index], preset(s.score.mode))
      })
    button('clear').onclick = () =>
      s.edit((d) => {
        d.waves[s.index].columns.fill('........')
      })
    button('remove').onclick = () => {
      if (s.draft.waves.length > 1)
        s.edit((d) => {
          changeWave(d, s.index)
        })
    }
    for (const key of ['add', 'copy']) {
      button(key).onclick = () => {
        if (s.draft.waves.length >= maxWaves) return
        const next =
          key === 'copy' ? s.score : preset(modes[(modes.indexOf(s.score.mode) + 1) % modes.length])
        s.index++
        s.edit((d) => {
          changeWave(d, s.index, next)
        })
      }
    }
    button('undo').onclick = () => s.undo()
    button('redo').onclick = () => s.undo(true)
    el<HTMLDetailsElement>('endings').ontoggle = () => {
      if (!el<HTMLDetailsElement>('endings').open && s.line !== 'hello') {
        s.line = 'hello'
        s.refresh(false)
      }
    }
    document.addEventListener('keydown', (e) => {
      if (
        e.isComposing ||
        !(e.ctrlKey || e.metaKey) ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        document.querySelector('dialog[open]')
      )
        return
      if (e.code === 'KeyZ' || e.code === 'KeyY') {
        e.preventDefault()
        s.undo(e.code === 'KeyY' || e.shiftKey)
      }
    })
  }

  draw(full: boolean) {
    const s = this.book,
      d = s.draft,
      t = s.tr
    const n = d.waves.length
    if (full) {
      el('look-issue').hidden = true
      document.documentElement.lang = d.locale
      document.title = t('maker') + ' · ProjectUltra'
      select('lang').value = d.locale
      for (const fn of this.sync) fn()
      translate(t)
      for (const b of document.querySelectorAll<HTMLElement>('[data-tab]')) {
        b.setAttribute('aria-pressed', String(b.dataset.tab === s.pane))
        el(b.dataset.tab!).hidden = b.dataset.tab !== s.pane
      }
      const wave = select('wave')
      options(
        wave,
        d.waves.map((_, i) => String(i)),
        (_, i) => t('pattern') + ' ' + (i + 1) + ' / ' + n,
      )
      wave.value = String(s.index)
      button('add').disabled = button('copy').disabled = n >= maxWaves
      this.rules.draw()
    } else if (s.pane === 'battle') this.rules.refreshOrder()
    this.roster()
    this.acts()
    this.phases()
    for (const fn of this.numbers) fn()
    if (s.pane === 'look') this.look.draw()
    if (s.pane === 'waves') {
      this.matrix.draw()
      waveSummary(s)
    }
    if (s.pane === 'map') this.placement.draw(full)
    const title = d.lines[d.locale].title
    setText(el('name'), title)
    el('name').title = title
    button('undo').disabled = !s.history.canUndo
    button('redo').disabled = !s.history.canRedo
    this.shelf()
    el('cache').parentElement!.classList.toggle('warning', !s.saved && !s.temporary)
    setText(el('cache'), t(s.temporary ? 'copy.temp' : s.saved ? 'saveOk' : 'noSave'))
  }
}
