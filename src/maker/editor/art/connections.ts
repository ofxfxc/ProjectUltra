/** @file 把输入名与标签、帧标记与输出分开选择。保持从插件导入的未知名字。 */
import { routeLimits, type ArtBinding, type ArtRoute, type SpriteAsset } from '../../../author/index.ts'
import { channelTitle } from '../../project/channel-names.ts'
import { channels, writes } from '../../project/signals.ts'
import {
  mapTriggers,
  battleTriggers,
  commonActions,
  enemyActions,
  partyActions,
  motionSounds,
  switchSignal,
  soundSignal,
} from '../../project/motion-events.ts'
import { translator } from '../labels.ts'
import { button, input, select, el, setText, hint } from '../dom.ts'
import type { Change } from './fields.ts'
import type { Workspace } from './workspace.ts'

type Translate = ReturnType<typeof translator>

function inputs(w: Workspace, tr: Translate) {
  const kind = w.target.place
  const map = !['trail', 'party', 'enemy', 'card'].includes(kind)
  const labels = new Map<string, string>()
  const list = map ? mapTriggers : battleTriggers
  for (const name of list) {
    if (name === 'interact' && kind !== 'npc' && kind !== 'portrait') continue
    labels.set(name, tr(`fire.${name}`))
  }
  if (!map) {
    for (const relation of ['self', 'ally', 'opponent'] as const) {
      const same = relation !== 'opponent'
      const actions = (kind === 'enemy') === same ? enemyActions : partyActions
      for (const name of [...commonActions, ...actions]) {
        labels.set(relation + '/' + name, tr(`subject.${relation}`) + ' · ' + tr(`action.${name}`))
      }
    }
  }
  if (map)
    for (const c of channels) {
      for (const value of ['on', 'off'] as const)
        labels.set(
          switchSignal(c, value),
          channelTitle(w.history.draft, c) + ' · ' + tr(`send.${value}`),
        )
    }
  const routes = w.current?.binding.routes ?? []
  for (const { input } of routes) labels.set(input, '◆ ' + (labels.get(input) ?? input))
  if (w.input && !labels.has(w.input)) labels.set(w.input, w.input)
  return labels
}

/** @brief 沿 next 遍历实际能到达的标签。循环边只算一次，未定义的输出标记单独提示。 */
export function collectCues(asset: SpriteAsset, route: ArtRoute) {
  const seen = new Set<string>(),
    cues = new Set<string>()
  let name: string | undefined = route.clip,
    loop = false
  while (name) {
    if (seen.has(name)) {
      loop = true
      break
    }
    seen.add(name)
    const clip: SpriteAsset['clips'][string] = asset.clips[name]
    for (const f of clip.frames) if (f.cue) cues.add(f.cue)
    if (!route.follow) break
    if (clip.repeat === 'loop') {
      loop = true
      break
    }
    name = clip.next
  }
  return { cues, loop }
}

function signalList(w: Workspace, node: HTMLSelectElement, value: string, tr: Translate) {
  const group = (s: string) => {
    const part = document.createElement('optgroup')
    part.label = s
    node.append(part)
    return part
  }
  const sounds = group(tr('art.sound'))
  for (const cue of motionSounds) sounds.append(new Option('♪ ' + tr(`sound.${cue}`), soundSignal(cue)))
  for (const c of channels) {
    const part = group(tr('art.switch') + ' ' + channelTitle(w.history.draft, c))
    for (const write of writes)
      part.append(new Option(c + ' · ' + tr(`send.${write}`), switchSignal(c, write)))
  }
  if (value && !Array.from(node.options).some((o) => o.value === value))
    node.append(new Option(value, value))
  node.value = value
}
function drawOutputs(w: Workspace, route: ArtRoute, cues: Set<string>, tr: Translate, change: Change) {
  const list = el('art-output-list')
  list.replaceChildren()
  const outputs = route.outputs ?? []
  function row(i: number) {
    const item = outputs[i]
    const entry = document.createElement('div')
    const cue = document.createElement('select'),
      out = document.createElement('select')
    cue.id = 'art-marker-' + i
    out.id = 'art-output-' + i
    hint(cue, tr('art.cueName'))
    hint(out, tr('art.signal'))
    for (const name of cues) cue.append(new Option(name, name))
    if (item && !cues.has(item.cue)) {
      cue.append(new Option('! ' + item.cue, item.cue))
      cue.dataset.missing = ''
    }
    if (item) cue.value = item.cue
    else out.append(new Option('+ ' + tr('art.addLink'), ''))
    signalList(w, out, item?.signal ?? '', tr)
    entry.append(cue, out)
    const update = () => {
      if (!out.value || !cue.value) return
      change((w) =>
        w.editRoute((next) => {
          const records = (next.outputs ??= [])
          records[i] = { cue: cue.value, signal: out.value }
        }),
      )
    }
    if (item) {
      cue.onchange = update
      const remove = document.createElement('button')
      hint(remove, tr('art.unlink'))
      remove.textContent = '×'
      remove.onclick = () => change((w) => w.editRoute((r) => r.outputs?.splice(i, 1)))
      entry.append(remove)
    }
    out.onchange = update
    list.append(entry)
  }
  for (let i = 0; i < outputs.length; i++) row(i)
  if (cues.size && outputs.length < routeLimits.outputs) row(outputs.length)
}

/** @brief 常规姿势和事件模式共享动作预览与同一套工作稿。 */
export function connections(change: Change) {
  const auto = button('art-auto-mode'),
    event = button('art-event-mode')
  const edit = button('art-edit-marker'),
    chain = input('art-chain')
  auto.onclick = () =>
    change((w) => {
      w.input = ''
    })
  event.onclick = () =>
    change((w) => {
      w.input =
        w.input ||
        w.current?.binding.routes?.[0]?.input ||
        inputs(w, translator(w.original.locale)).keys().next().value ||
        ''
    })
  edit.onclick = () => {
    el<HTMLDetailsElement>('art-keys').open = true
    input('art-cue').focus()
    input('art-cue').select()
  }
  const stance = select('art-stance')
  stance.onchange = () =>
    change((w) =>
      w.editRoute((r) => {
        if (!stance.value) delete r.stance
        else r.stance = stance.value === 'reset' ? null : stance.value.slice(1)
      }),
    )
  const until = select('art-until')
  until.onchange = () =>
    change((w) =>
      w.editRoute((r) => {
        if (until.value) r.until = until.value
        else delete r.until
      }),
    )
  chain.onchange = () =>
    change((w) =>
      w.editRoute((r) => {
        if (chain.checked) r.follow = true
        else delete r.follow
      }),
    )
  return (w: Workspace, tr: Translate, binding?: ArtBinding) => {
    const match = w.current,
      route = w.route
    const options = inputs(w, tr)
    const count = binding?.routes?.length ?? 0
    setText(event, tr('art.reactive') + (count ? ' · ' + count : ''))
    setText(el('art-action-title'), tr(w.input ? 'art.trigger' : 'art.action'))
    auto.setAttribute('aria-pressed', String(!w.input))
    event.setAttribute('aria-pressed', String(!!w.input))
    el('art-modes').hidden = !match || match.inherited
    el('art-routing').hidden = !w.input
    el('art-keys').hidden = !!w.input && !route
    el('art-cut').hidden = !!w.input && !route
    if (!w.input || !match) return
    const trigger = select('art-action')
    trigger.replaceChildren(...[...options].map(([key, name]) => new Option(name, key)))
    trigger.value = w.input
    trigger.title = w.input
    const tip = el('art-event-tip')
    edit.hidden =
      stance.parentElement!.hidden =
      chain.parentElement!.hidden =
      until.parentElement!.hidden =
        !route
    if (!route) {
      el('art-output-list').replaceChildren()
      setText(tip, tr('art.chooseTag'))
      return
    }
    if (route.until && !options.has(route.until)) options.set(route.until, route.until)
    until.replaceChildren(
      new Option(tr('art.never'), ''),
      ...[...options].map(([key, label]) => new Option(label, key)),
    )
    until.value = route.until ?? ''
    stance.replaceChildren(
      new Option(tr('art.keep'), ''),
      new Option(tr('art.resetPose'), 'reset'),
      ...Object.keys(match.row.asset.clips).map((tag) => new Option(tag, '/' + tag)),
    )
    stance.value = route.stance === null ? 'reset' : route.stance ? '/' + route.stance : ''
    chain.checked = !!route.follow
    const { cues, loop } = collectCues(match.row.asset, route)
    const orphan = route.outputs?.some((o) => !cues.has(o.cue))
    setText(
      tip,
      tr(
        orphan
          ? 'art.disconnected'
          : loop
            ? 'art.loopNotice'
            : !cues.size
              ? 'art.noneYet'
              : 'art.onceTip',
      ),
    )
    tip.toggleAttribute('data-missing', !!orphan)
    drawOutputs(w, route, cues, tr, change)
  }
}
