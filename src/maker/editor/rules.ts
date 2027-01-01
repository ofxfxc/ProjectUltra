/** @file 选招页。编辑选中项与试战记录不进入剧本。 */
import { promptPicker } from './prompts.ts'
import { asSeries, seriesPanel } from './series-panel.ts'
import { usesWave } from '../project/series.ts'
import { members } from '../project/members.ts'
import {
  aim,
  checks,
  combine,
  linked,
  maxRules,
  maxTests,
  nextMenu,
  pages,
  nextRule,
  remarkLength,
  noticeLength,
  captions,
  seals,
  signalFact,
  type Fallback,
  type Outcome,
  type Rule,
} from '../project/tactics.ts'
import { pulses, channels } from '../project/pieces.ts'
import { button, el, options, select, setText } from './dom.ts'
import { ruleFields, type ChangeRule } from './rule-fields.ts'
import type { Session } from './state.ts'
import type { Label } from './labels.ts'

function result(v: string): Outcome {
  return v === 'rest' ? v : Number(v)
}

function choice<T extends string>(
  id: string,
  keys: readonly T[],
  label: (v: T) => Label,
  s: Session,
  change: (key: T) => void,
) {
  const list = select('rule-' + id)
  list.onchange = () => change(list.value as T)
  return (key: T) => {
    options(list, keys, (_, i) => s.tr(label(keys[i])))
    list.value = key
  }
}

/** @brief 展示稳定的招式编号。支持从弹幕页回查引用这波的规则。 */
export class RulePanel {
  private readonly book: Session
  private readonly repeat: ReturnType<typeof seriesPanel>
  private readonly base: ReturnType<typeof seriesPanel>
  private readonly paint: (r: Rule) => void
  private readonly speech = el<HTMLTextAreaElement>('rule-say')
  private readonly list = select('rule')
  private index = 0
  private opened = false

  constructor(s: Session) {
    this.book = s
    const edit: ChangeRule = (fn, group) => {
      if (s.role().tactics?.rules[this.index])
        s.edit((d) => fn(s.role(d).tactics!.rules[this.index]), group)
    }
    this.repeat = seriesPanel(s, 'order-rule', (op, group) =>
      edit((rule) => {
        if (typeof rule.wave === 'object') op(rule.wave)
      }, group),
    )
    this.base = seriesPanel(s, 'order-base', (op, group) =>
      s.edit((d) => {
        const order = s.role(d).tactics?.fallback
        if (typeof order === 'object') op(order)
      }, group),
    )
    const values = ruleFields(s, edit)
    const mode = choice(
      'mode',
      combine,
      (k) => `rule.${k}`,
      s,
      (v) =>
        edit((r) => {
          r.mode = v
        }),
    )
    const target = choice(
      'target',
      aim,
      (k) => `aim.${k}`,
      s,
      (v) =>
        edit((r) => {
          r.target = v
        }),
    )
    const lock = choice(
      'lock',
      seals,
      (k) => `seal.${k}`,
      s,
      (v) =>
        edit((r) => {
          r.lock = v
        }),
    )
    const menu = choice(
      'menu',
      nextMenu,
      (k) => (k === 'reverse' || k === 'inherit' ? `rule.${k}` : k),
      s,
      (v) =>
        edit((r) => {
          r.menu = v
        }),
    )
    const pageFields = (['targetPage', 'listPage'] as const).map((field) => {
      const draw = choice(
        field,
        ['inherit', ...pages] as const,
        (k) => `rule.${k}`,
        s,
        (v) =>
          edit((r) => {
            if (v === 'inherit') delete r[field]
            else r[field] = v
          }),
      )
      return (r: Rule) => draw(r[field] ?? 'inherit')
    })
    const output = select('rule-channel')
    output.onchange = () =>
      edit((r) => {
        if (r.send) r.send.channel = channels[output.selectedIndex]
      })
    const write = choice(
      'write',
      pulses,
      (v) => `send.${v}`,
      s,
      (v) =>
        edit((r) => {
          if (v === 'none') delete r.send
          else r.send = { write: v, channel: r.send?.channel ?? 'A' }
        }),
    )
    this.paint = (r) => {
      write(r.send?.write ?? 'none')
      options(output, channels, s.channel)
      output.value = r.send?.channel ?? 'A'
      el('rule-output').hidden = el('rule-signal-help').hidden = !r.send
      el('rule-binary').hidden = !r.tests.some((c) => !signalFact(c.fact) && checks[c.fact][1] === 1)
      el('rule-wires').hidden = !r.tests.some((c) => signalFact(c.fact))
      values(r)
      mode(r.mode)
      target(r.target)
      lock(r.lock)
      menu(r.menu)
      for (const show of pageFields) show(r)
    }
    button('rule-look').onclick = () => {
      const r = s.role().tactics?.rules[this.index]
      if (r) this.editLook(r.id)
    }
    button('look-back').onclick = () => {
      const at = s.role().tactics?.rules.findIndex((r) => r.id === s.sample.lookRule) ?? -1
      if (at < 0) return
      this.focus(s.foe, at)
      button('rule-look').focus()
    }
    button('rule-base').onclick = () => this.open(false)
    button('rule-tab').onclick = () => this.open(true)
    button('rule-link').onclick = () => {
      const match = members(s.draft).find(({ role }) => linked(role.tactics, s.index))
      if (match) s.focusFoe(match.key)
      const t = s.role().tactics
      const i = t?.rules.findIndex((r) => usesWave(r.wave, s.index)) ?? -1
      this.index = Math.max(0, i)
      this.open(true)
      const track = i < 0 ? t?.fallback : t?.rules[i]?.wave
      if (typeof track === 'object') {
        const k = track.steps.indexOf(s.index)
        if (k >= 0) select((i < 0 ? 'order-base' : 'order-rule') + '-step-' + k).focus()
      }
    }
    this.list.onchange = () => {
      this.index = this.list.selectedIndex
      this.open(true)
    }
    button('rule-add').onclick = () => this.add(false)
    button('rule-copy').onclick = () => this.add(true)
    button('rule-remove').onclick = () => {
      s.edit((d) => {
        s.role(d).tactics?.rules.splice(this.index, 1)
        const t = s.role(d).tactics
        if (!t?.rules.length && typeof t?.fallback !== 'object') delete s.role(d).tactics
      })
    }
    button('rule-test').onclick = () => {
      edit((r) => {
        if (r.tests.length < maxTests) r.tests.push({ fact: 'round', op: 'gte', value: 2 })
      })
      const i = s.role().tactics!.rules[this.index].tests.length - 1
      select('fact-' + i).focus({ preventScroll: true })
    }
    select('rule-wave').onchange = () =>
      edit((r) => {
        const key = select('rule-wave').value
        r.wave = key === 'series' ? asSeries(r.wave, s.draft.waves.length) : result(key)
      })
    select('rule-fallback').onchange = () =>
      s.edit((d) => {
        const key = select('rule-fallback').value
        const role = s.role(d)
        const t = (role.tactics ??= { rules: [], fallback: 'cycle' })
        if (key === 'series') t.fallback = asSeries(t.fallback, d.waves.length)
        else if (!t.rules.length) delete role.tactics
        else t.fallback = key === 'cycle' ? key : result(key)
      })
    for (const field of captions) {
      const input = el<HTMLInputElement>('rule-' + field)
      input.maxLength = field === 'notice' ? noticeLength : remarkLength
      input.oninput = () =>
        edit((r) => {
          const text = (r[field] ??= { 'zh-CN': '', en: '', ja: '' })
          text[s.draft.locale] = input.value
          if (!Object.values(text).some((v) => v)) delete r[field]
        }, 'rule-' + field)
      input.onblur = () => s.history.split()
    }
    this.speech.maxLength = remarkLength
    this.speech.oninput = () =>
      edit((r) => {
        r.say[s.draft.locale] = this.speech.value
      }, 'rule-say')
    this.speech.onblur = () => s.history.split()
  }

  /** @brief 从规则列表或实战追踪定位到同一份招式外观。 */
  editLook(id: number) {
    const s = this.book
    const r = s.role().tactics?.rules.find((item) => item.id === id)
    if (!r) return
    s.history.split()
    s.personal = false
    s.sample.lookRule = r.id
    s.sample.part =
      (['gauge', 'card', 'target', 'aim', 'list', 'strike', 'bubble'] as const).find(
        (p) => r.look?.[p],
      ) ?? 'gauge'
    s.sample.plain = false
    s.sample.at.bubble = 1
    s.pane = 'look'
    s.refresh(true)
    select('look-scope').focus()
  }

  focus(key: string, index = 0) {
    this.book.focusFoe(key)
    this.index = index
    this.open(true)
  }

  /** @brief 打开指定编队的基础设置，保留当前角色。 */
  showLineup(id: string) {
    this.book.battle = id
    this.open(false)
  }
  private open(value: boolean) {
    this.opened = value
    this.book.pane = 'battle'
    this.book.history.split()
    this.book.refresh(true)
  }

  private add(copy: boolean) {
    const s = this.book
    const all = s.role().tactics?.rules ?? []
    if (all.length >= maxRules) return
    const source = copy ? all[this.index] : undefined
    const rule = nextRule(all, s.index)
    this.index = all.length
    s.edit((d) => {
      const table = (s.role(d).tactics ??= { rules: [], fallback: 'cycle' })
      table.rules.push(source ? { ...structuredClone(source), id: rule.id } : rule)
    })
  }

  private waveList(id: string, wave: Fallback) {
    const { draft, tr } = this.book
    const node = select('rule-' + id)
    const keys: string[] =
      id === 'fallback' && !this.book.role().tactics?.rules.length
        ? []
        : [...draft.waves.map((_, i) => String(i)), 'rest']
    if (id === 'fallback') keys.push('cycle')
    keys.push('series')
    options(node, keys, (v, i) =>
      v === 'rest' || v === 'cycle' || v === 'series'
        ? tr(`rule.${v}`)
        : (draft.waves[i].names?.[draft.locale]?.trim() || tr('pattern')) +
          ' ' +
          (i + 1) +
          ' · ' +
          tr(draft.waves[i].mode),
    )
    node.value = typeof wave === 'object' ? 'series' : String(wave)
  }

  /** @brief 连续输入种子时预览立即刷新，保留其他规则输入框的光标。 */
  refreshOrder() {
    if (!this.opened) return
    const table = this.book.role().tactics
    const rule = table?.rules[this.index]
    if (rule) this.repeat(rule.wave, rule.id)
    this.base(table?.fallback ?? 'cycle')
  }

  draw() {
    const s = this.book
    const { tr, draft } = s
    const table = s.role().tactics
    const all = table?.rules ?? []
    this.index = Math.min(this.index, Math.max(0, all.length - 1))
    const rule = all[this.index]
    const bound = members(draft).some(({ role }) => linked(role.tactics, s.index))
    el('rule-link').hidden = !bound
    button('remove').disabled = draft.waves.length === 1 || bound
    if (s.pane !== 'battle') {
      this.opened = false
      return
    }
    el('enemy-sheet').hidden = this.opened
    el('rule-sheet').hidden = !this.opened
    button('rule-tab').setAttribute('aria-pressed', String(this.opened))
    button('rule-base').setAttribute('aria-pressed', String(!this.opened))
    setText(el('rule-count'), all.length ? String(all.length) : '')
    if (!this.opened) return
    el('rule-form').hidden = !rule
    el('rule-empty').hidden = !!rule || typeof table?.fallback === 'object'
    this.waveList('fallback', table?.fallback ?? 'cycle')
    this.refreshOrder()
    this.list.hidden = button('rule-copy').hidden = button('rule-remove').hidden = !rule
    button('rule-add').disabled = button('rule-copy').disabled = all.length >= maxRules
    if (!table || !rule) return
    options(
      this.list,
      all.map((r) => String(r.id)),
      (id) => tr('rule.title') + ' ' + id,
    )
    this.list.value = String(rule.id)
    this.paint(rule)
    setText(el('rule-look-count'), rule.look ? String(Object.keys(rule.look).length) : '')
    el('rule-always').hidden = !!rule.tests.length
    el('rule-tests').hidden = !rule.tests.length
    el('rule-opening').hidden = !rule.tests.some((c) =>
      ['hits', 'grazes', 'purifies', 'parries', 'struck', 'skimmed'].includes(c.fact),
    )
    button('rule-test').disabled = rule.tests.length >= maxTests
    this.waveList('wave', rule.wave)
    for (const field of captions) {
      const input = el<HTMLInputElement>('rule-' + field)
      const caption = rule[field]?.[draft.locale] ?? ''
      if (input.value !== caption) input.value = caption
      input.lang = draft.locale
      input.placeholder = tr(`rule.${field}Tip`)
    }
    promptPicker(select('menu-prompt-key'), el<HTMLInputElement>('rule-menuLine'), draft.locale, () =>
      s.history.split(),
    )
    el('rule-explain').hidden = rule.lock === 'none'
    const text = rule.say[draft.locale]
    if (this.speech.value !== text) this.speech.value = text
    this.speech.placeholder = tr('rule.sayTip')
    this.speech.lang = draft.locale
  }
}
