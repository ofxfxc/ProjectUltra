/** @file 触发来源、弹体属性、战斗框与标记。所有枚举和数值范围从同一导入格式取得。 */
import {
  causes,
  controls,
  shapes,
  rules,
  paints,
  anchors,
  aims,
  pulls,
  soundKeys,
  fireKeys,
  heartKeys,
  frameKeys,
  conditionKeys,
  timeKeys,
  type Cue,
  type Fire,
  type Frame,
  type Heart,
  type Mark,
} from '../../project/chart/model.ts'
import { channels, writes } from '../../project/signals.ts'
import type { Session } from '../state.ts'
import { button, el, input, setText } from '../dom.ts'
import type { ChartBook } from './book.ts'
import { imageForm } from './images.ts'
import { cause } from './sketch.ts'
import { choose, fields, info, toggle } from './fields.ts'
import { title, type ChartUI, type Tab } from './ui.ts'

function timing(root: HTMLElement, s: Session, b: ChartBook, ui: ChartUI, c: Cue) {
  const { tr } = ui
  const parents = b.parents
  const src = c.when
  choose(
    root,
    'source',
    tr('trigger'),
    src?.from ?? '',
    ['', ...parents.map((p) => p.id)],
    (key, i) => (key ? '↳ ' + title(tr, parents[i - 1]) : tr('clock')),
    (key) => ui.change(b.listen(key ? (src ? { ...src, from: key } : cause(key)) : undefined), true),
    true,
  )
  const f = fields(root, b, ui, (c) => c)
  f.number('at', [0, b.chart.duration - 1], src ? 'delay' : 'at')
  f.number('chance', timeKeys.chance, 'chance')
  if (src) {
    const w = fields(root, b, ui, (c) => c.when!)
    w.choice('on', causes, 'cause', (v) => (v === 'age' ? tr(v) : s.tr(`contact.${v}`)), true)
    if (src.on === 'age') w.number('age', conditionKeys.age, 'ageField')
    w.number('limit', conditionKeys.limit, 'limit')
    w.check('consume', 'consume', true)
    info(root, tr('explain'))
  }
}

function emitter(root: HTMLElement, b: ChartBook, ui: ChartUI, c: Fire, tab: Tab) {
  const { tr } = ui
  const f = fields(root, b, ui, (c) => c as Fire)
  if (tab === 'motion') {
    f.number('speed', fireKeys.speed, 'velocity')
    f.numbers(fireKeys, 'turn', 'ax', 'ay', 'face', 'spin')
    toggle(
      root,
      'end',
      tr('end'),
      !!c.end,
      (value) =>
        ui.change(
          b.update((row) => {
            if (row.kind !== 'fire') return
            if (value) row.end = { x: row.x < 50 ? 100 : 0, y: row.y }
            else delete row.end
          }),
          true,
        ),
      true,
    )
    if (c.end) {
      const m = fields(root, b, ui, (c) => (c as Fire).end!, 'end-')
      m.number('x', fireKeys.x, 'endX')
      m.number('y', fireKeys.y, 'endY')
    }
    return
  }
  if (tab === 'body') {
    f.choice('shape', shapes, 'shape', tr)
    f.choice('paint', paints, 'paint', tr)
    f.number('size', fireKeys.size, 'size')
    if (c.shape !== 'ball') f.number('length', fireKeys.length, 'length')
    f.choice('rule', rules, 'rule', tr, c.shape === 'ball')
    f.number('damage', fireKeys.damage, 'power')
    f.numbers(fireKeys, 'life', 'warning')
    f.check('persistent', 'persistent')
    f.check('outside', 'outside')
    f.check('graze', 'graze')
    info(root, tr('bodyInfo'))
    return
  }
  f.choice('anchor', c.when ? anchors : anchors.slice(0, -1), 'anchor', tr)
  f.choice('aim', c.when ? aims : aims.slice(0, -1), 'aim', tr)
  f.numbers(fireKeys, 'x', 'y', 'angle', 'spread', 'repeat', 'interval', 'count', 'step')
  info(root, tr('fireInfo'))
}

function effect(root: HTMLElement, s: Session, b: ChartBook, ui: ChartUI, c: Exclude<Cue, Fire>) {
  const { tr } = ui
  if (c.kind === 'frame') {
    const f = fields(root, b, ui, (c) => c as Frame)
    f.numbers(frameKeys, 'cx', 'cy', 'w', 'h', 'rotation')
    f.number('sides', frameKeys.sides, 'sides', (v) => v === 0 || (v >= 3 && v <= frameKeys.sides[1]))
    f.number('duration', frameKeys.duration, 'tween')
    info(root, tr('frameInfo'))
    return
  }
  if (c.kind === 'heart') {
    const f = fields(root, b, ui, (c) => c as Heart)
    f.choice('mode', controls, 'mode', s.tr, true)
    if (c.mode === 'gravity') {
      f.choice('pull', pulls, 'pull', tr)
      f.number('impulse', heartKeys.impulse, 'impulse')
    }
    return
  }
  fields(root, b, ui, (c) => c as Mark).choice(
    'sound',
    soundKeys,
    'sound',
    (v) => (v === 'none' ? tr(v) : s.tr(`logic.sound.${v}`)),
    true,
  )
  choose(
    root,
    'channel',
    tr('channel'),
    c.send?.channel ?? '',
    ['', ...channels] as const,
    (v) => (v ? s.channel(v) : tr('none')),
    (v) =>
      ui.change(
        b.update((row) => {
          if (row.kind !== 'mark') return
          if (v) row.send = { channel: v, write: row.send?.write ?? 'on' }
          else delete row.send
        }),
        true,
      ),
    true,
  )
  if (c.send)
    fields(root, b, ui, (c) => (c as Mark).send!).choice(
      'write',
      writes,
      'write',
      (v) => s.tr(`send.${v}`),
      true,
    )
  info(root, tr('markInfo'))
}

/** @brief 常驻工具条和属性区分开。连续按方向键、输入法组字和范围选择时不替换输入节点。 */
export function inspect(s: Session, b: ChartBook, ui: ChartUI, tab: Tab) {
  const c = b.row
  const { tr } = ui
  el('chart-detail').hidden = !c
  el('chart-idle').hidden = !!c
  const root = el('chart-fields')
  root.replaceChildren()
  if (!c) return
  const name = input('chart-name')
  name.value = c.title
  name.placeholder = title(tr, { ...c, title: '' })
  name.oninput = () =>
    ui.change(
      b.update((c) => {
        c.title = name.value
      }, 'title'),
      false,
      true,
    )
  name.onblur = () => b.split()
  const enabled = input('chart-enabled')
  enabled.checked = c.enabled
  enabled.onchange = () =>
    ui.change(
      b.update((c) => {
        c.enabled = enabled.checked
      }),
    )
  setText(el('chart-id'), tr(c.kind) + '  /  ' + c.id)
  el('chart-detail').dataset.kind = c.kind
  button('chart-before').disabled = !b.index
  button('chart-after').disabled = b.index >= b.chart.cues.length - 1
  button('chart-copy').disabled = b.full
  button('chart-chain').hidden = c.kind !== 'fire'
  button('chart-chain').disabled = b.full
  const tabs: Tab[] =
    c.kind === 'fire' ? ['fire', 'motion', 'body', 'image', 'timing'] : ['effects', 'timing']
  for (const item of el('chart-tabs').querySelectorAll<HTMLButtonElement>('button')) {
    const key = item.dataset.ctab as Tab
    item.hidden = !tabs.includes(key)
    item.setAttribute('aria-pressed', String(tab === key))
    item.onclick = () => ui.tab(key)
  }
  if (tab === 'timing') timing(root, s, b, ui, c)
  else if (c.kind === 'fire' && tab === 'image') imageForm(root, s, b, ui, c)
  else if (c.kind === 'fire') emitter(root, b, ui, c, tab)
  else effect(root, s, b, ui, c)
}
