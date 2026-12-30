/** @file 当前运行实例的事件因果链和诊断快照。只显示事件元数据，不导出存档或事件载荷。 */
import type { Diagnostics, EventRecord } from '../engine/index.ts'
import type { Player } from '../player/index.ts'
import { downloadJSON } from './files.ts'
import { signalTools } from './signals.ts'

const denseTypes = [
  'activity:input',
  'world:motion',
  'world:input',
  'world:step',
  'simulation:step',
  'battle:input',
  'battle:step',
  'arena:step',
  'bullet:before',
  'bullet:spawn',
  'bullet:remove',
  'bullet:tick',
  'bullet:overlap',
  'particle:tick',
  'particle:before',
  'particle:born',
  'particle:end',
  'sense:stay',
]
const description = (r: EventRecord) =>
  [
    '#' + r.id,
    r.time.toFixed(3),
    r.type,
    r.target,
    r.origin ? '@' + r.origin : '',
    r.cancelled ? '× ' + r.cancelled : '',
  ]
    .filter(Boolean)
    .join('  ')

export function feedbackTools(p: Player) {
  const current = () => (p.battle?.events ?? p.arena?.events ?? p.game.events).diagnostics
  const tr = p.i18n
  const get = (name: string) => document.getElementById('trace-' + name)!
  const box = document.getElementById('events') as HTMLDetailsElement
  const run = get('run') as HTMLInputElement
  const dense = get('dense') as HTMLInputElement
  const filter = get('filter') as HTMLInputElement
  const log = get('events') as HTMLSelectElement
  const errors = get('errors'),
    details = get('chain')
  let watched: Diagnostics | undefined,
    owned = false,
    at = 0,
    last = '',
    selected = 0
  function bind(force = false) {
    const source = current()
    if (source === watched && !force) return
    if (owned) watched?.trace(0)
    watched = source
    owned = run.checked && !source.tracing
    if (owned) source.trace(1024, dense.checked ? [] : denseTypes)
    dense.disabled = !run.checked
    at = 0
    last = ''
    selected = 0
  }

  function refresh() {
    const d = current()
    const needle = filter.value.trim().toLowerCase()
    const all = d.history().reverse()
    const issues = d.issues.slice().reverse()
    const empty = tr.t('trace.none')
    errors.toggleAttribute('data-empty', !issues.length)
    errors.textContent =
      issues
        .slice(0, 8)
        .map((e) =>
          [e.event ? '#' + e.event : '', e.owner, e.code, e.site, '×' + e.count, e.message]
            .filter(Boolean)
            .join(' · '),
        )
        .join('\n') || empty
    const key = [tr.version, needle, all[0]?.id, all.length].join('|')
    if (key !== last) {
      const pos = log.scrollTop
      const rows = all
        .filter((r) => !needle || description(r).toLowerCase().includes(needle))
        .slice(0, 100)
      log.replaceChildren(...rows.map((row) => new Option(description(row), String(row.id))))
      if (!rows.some((r) => r.id === selected)) selected = 0
      if (selected) {
        log.value = String(selected)
        log.scrollTop = pos
      } else if (rows.length) log.selectedIndex = 0
      last = key
    }
    const id = Number(log.value)
    reference.link(all.find((row) => row.id === id)?.type)
    details.textContent = id
      ? d
          .causes(id)
          .map((r, i) => (i ? '↳ ' : '') + description(r))
          .join('\n')
      : empty
  }
  function reset() {
    bind(true)
    refresh()
  }
  const reference = signalTools(tr, (name) => {
    const restart = !run.checked || (!dense.checked && denseTypes.includes(name))
    box.open = run.checked = true
    if (denseTypes.includes(name)) dense.checked = true
    filter.value = name
    if (restart) reset()
    else refresh()
    log.focus({ preventScroll: true })
    box.scrollIntoView({ block: 'nearest' })
  })
  run.onchange = dense.onchange = reset
  filter.oninput = refresh
  log.onchange = () => {
    selected = Number(log.value)
    refresh()
  }
  get('clear').onclick = () => {
    current().clear()
    last = ''
    refresh()
  }
  get('export').onclick = () => {
    const d = current()
    downloadJSON(
      'ultra-diagnostics',
      {
        project: p.project.id,
        mode: p.mode,
        locale: tr.locale,
        frame: p.frames,
        room: p.game.world.room.id,
        encounter: p.battle?.id,
        stage: p.battle?.stage,
        plugins: p.extensions.ids,
        issues: d.issues,
        events: d.history(),
      },
      true,
    )
  }
  return (now: number, visible: boolean) => {
    if (visible) reference.refresh()
    if (!visible && !run.checked) return
    bind()
    if (!visible || !box.open || now < at) return
    at = now + 220
    refresh()
  }
}
