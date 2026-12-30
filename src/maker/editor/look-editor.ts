/** @file 只为正在编辑的组件挂载字段。对照、示例数值和当前取景点不写入剧本。 */
import { lookFields, type LookPart } from '../../player/index.ts'
import { button, el, input, options, select, setText } from './dom.ts'
import { phaseLimits, stageAwareness } from './phase-sample.ts'
import { listPanel } from './list-panel.ts'
import { blockingPanel } from './blocking.ts'
import { lookField } from './look-field.ts'
import type { Session } from './state.ts'

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function legible(fg: string, bg: string) {
  const a = luminance(fg),
    b = luminance(bg)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5
}

/** @brief 运行完整试战之前，可以在同一画布上调整开销、目标、攻击位置和对白页。 */
export class LookEditor {
  private readonly session: Session
  private readonly list: ReturnType<typeof listPanel>
  private readonly blocking: () => void
  private part?: LookPart
  private controls: ReturnType<typeof lookField>[] = []
  private readonly tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-look]'))

  constructor(s: Session) {
    this.session = s
    this.list = listPanel(s)
    this.blocking = blockingPanel(s)
    for (const tab of this.tabs)
      tab.onclick = () => {
        s.sample.part = tab.dataset.look as LookPart
        s.history.split()
        s.refresh(false)
      }
    select('look-source').onchange = () => {
      s.sample.speakerRule = Number(select('look-source').value)
      s.sample.at.bubble = 1
      s.refresh(false)
    }
    select('look-scope').onchange = () => {
      s.history.split()
      s.personal = select('look-scope').value === 'personal'
      s.refresh(false)
    }
    button('look-clear').onclick = () => {
      s.edit((d) => {
        const look = s.look(d)
        if (look) delete look[s.sample.part]
      })
    }
    input('look-at').oninput = (e) => {
      s.sample.at[s.sample.part] = (e.target as HTMLInputElement).valueAsNumber
      s.refresh(false)
    }
    input('gauge-price').oninput = () => {
      s.sample.gauge.cost = input('gauge-price').valueAsNumber
      s.refresh(false)
    }
    select('gauge-plan').onchange = () => {
      s.sample.gauge.order = select('gauge-plan').value as typeof s.sample.gauge.order
      s.refresh(false)
    }
    select('gauge-light').onchange = () => {
      s.sample.gauge.light = select('gauge-light').value as typeof s.sample.gauge.light
      s.refresh(false)
    }
    select('look-phase').onchange = () => {
      s.sample.phase = Number(select('look-phase').value)
      s.refresh(false)
    }
    input('look-note').oninput = () => {
      s.sample.captionPage = input('look-note').valueAsNumber
      s.refresh(false)
    }
    input('look-health').oninput = () => {
      s.sample.remaining = input('look-health').valueAsNumber
      s.refresh(false)
    }
    input('look-sealed').onchange = () => {
      s.sample.sealed = input('look-sealed').checked
      s.refresh(false)
    }
    input('look-tired').onchange = () => {
      s.sample.tired = input('look-tired').checked
      s.refresh(false)
    }
    button('look-compare').onclick = () => {
      s.sample.plain = !s.sample.plain
      s.refresh(false)
    }
  }

  draw() {
    // 控件同步更新，页数和文本测量在下一帧的绘制结束后就绪。
    el('look-preview').setAttribute('aria-busy', 'true')
    this.blocking()
    this.list.draw()
    const { draft, sample, tr } = this.session
    const role = this.session.role()
    const { part } = sample
    const s = this.session,
      edited = s.look()
    const personal = s.individual()
    el('look-scope-row').hidden = part !== 'target' && part !== 'bubble' && part !== 'list'
    el('look-local-info').hidden = !personal
    const name = role.lines[draft.locale].moth || s.foe
    setText(el('look-one'), tr('scope.one') + ' · ' + name)
    select('look-scope').value = personal ? 'personal' : 'all'
    el('gauge-preview').hidden = part !== 'gauge'
    if (part === 'gauge') {
      const { gauge } = sample
      input('gauge-price').value = String(gauge.cost)
      setText(el('gauge-price-text'), gauge.cost + ' TP')
      select('gauge-plan').value = gauge.order
      select('gauge-light').value = gauge.light
    }
    el('target-preview').hidden = part !== 'target'
    if (part === 'target') {
      const { floor, count, stage, locked } = phaseLimits(role, sample.phase)
      el('look-phase-box').hidden = !count
      if (count) {
        const selector = select('look-phase')
        options(
          selector,
          Array.from({ length: count + 1 }, (_, i) => String(i)),
          (v) => Number(v) + 1 + ' / ' + (count + 1),
        )
        selector.value = String(stage)
      }
      const hp = Math.max(floor, sample.health(role.hp))
      const range = input('look-health')
      range.min = String(floor)
      range.max = String(role.hp)
      range.value = String(hp)
      const caption = hp + ' / ' + role.hp
      setText(el('health-text'), caption)
      range.setAttribute('aria-valuetext', caption)
      input('look-sealed').checked = sample.sealed
      const tired = input('look-tired')
      const override = stageAwareness(role, s.foe, stage)
      const low = hp <= (role.hp * (role.tiredAt ?? 50)) / 100
      tired.disabled = locked || !!override || low
      tired.checked = !locked && (override ? override === 'tired' : low || sample.tired)
      el('look-condition').title = tr(
        locked ? 'gate.help' : override ? 'actBook.pauseNote' : 'preview.fatigue',
      )
      setText(
        el('tired-text'),
        tr(
          locked
            ? 'gate.locked'
            : override === 'awake'
              ? 'preview.awake'
              : override === 'tired'
                ? 'preview.tired'
                : low
                  ? 'preview.low'
                  : 'preview.tired',
        ),
      )
    }
    const speaker = el('look-speaker')
    const rules = role.tactics?.rules ?? []
    const speaking = part === 'bubble'
    speaker.hidden = !(speaking ? rules.length : part === 'target' && rules.some((r) => r.notice))
    if (!speaker.hidden) {
      const field = select('look-source')
      setText(el('look-speaker-label'), tr(speaking ? 'rule.preview' : 'rule.showNotice'))
      const ids = ['0', ...rules.map((r) => String(r.id))]
      if (!ids.includes(String(sample.speakerRule))) sample.speakerRule = 0
      if (field.dataset.keys !== part + draft.locale + ids.join(',')) {
        options(field, ids, (id) =>
          id === '0' ? tr(speaking ? 'taunt' : 'rule.noNotice') : tr('rule.title') + ' ' + id,
        )
        field.dataset.keys = part + draft.locale + ids.join(',')
      }
      field.value = String(sample.speakerRule)
    }
    if (part !== this.part) {
      this.part = part
      this.controls = Object.entries(lookFields[part]).map(([key, field]) =>
        lookField(this.session, part, key, field),
      )
      el('look-fields').replaceChildren(...this.controls.map((c) => c.box))
    }
    for (const field of this.controls) field.draw()
    for (const tab of this.tabs) {
      const id = tab.dataset.look as LookPart
      tab.setAttribute('aria-pressed', String(id === part))
      tab.toggleAttribute('data-edited', !!s.look(draft, id)?.[id])
    }
    button('look-clear').disabled = !edited?.[part]
    button('look-export').disabled = button('look-plugin').disabled = !edited
    const compare = button('look-compare')
    compare.disabled = !draft.look && !draft.localLook && !draft.foes?.some((f) => f.localLook)
    compare.setAttribute('aria-pressed', String(sample.plain))
    setText(compare, tr(sample.plain ? 'lookEdited' : 'lookDefault'))
    const { color, background } = lookFields.bubble
    const style = { ...draft.look?.bubble, ...role.localLook?.bubble }
    el('look-alert').hidden =
      part !== 'bubble' ||
      legible(style?.color ?? color.initial, style?.background ?? background.initial)
  }

  preview(pages: number) {
    this.list.preview()
    const { sample, tr } = this.session
    const { part } = sample
    const showNotes = part === 'target' && pages > 1
    el('look-note-box').hidden = !showNotes
    if (showNotes) {
      const note = input('look-note')
      note.max = String(pages)
      note.value = String(sample.captionPage)
      const info = sample.captionPage + ' / ' + pages
      setText(el('look-note-text'), info)
      note.setAttribute('aria-valuetext', info)
    }
    const range = input('look-at')
    const cap = part === 'target' ? phaseLimits(this.session.role(), sample.phase).cap : 100
    const reading = part === 'target' ? Math.min(cap, sample.at[part]) : sample.at[part]
    const speech = part === 'bubble'
    range.min = speech ? '1' : '0'
    range.max = speech ? String(pages) : String(cap)
    range.value = String(reading)
    range.disabled = speech && pages === 1
    const number = speech ? reading + ' / ' + pages : reading + '%'
    range.setAttribute('aria-valuetext', number)
    setText(el('at-caption'), tr(`preview.${part}`))
    setText(el('at-result'), number)
    if (part === 'gauge') {
      const { available, cost } = sample.gauge
      const reading = '→ ' + available + ' TP'
      const total = el('gauge-total')
      setText(total, reading)
      total.setAttribute('aria-label', tr('preview.available') + ' ' + available)
      total.classList.toggle('shortfall', cost > available)
    }
    el('look-preview').setAttribute('aria-busy', 'false')
  }
}
