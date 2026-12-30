/** @file 设置一次动作使用的时间、衔接和脚本标记。预览中的往返段映射回原始帧。 */
import type { Clip, SpriteFrame } from '../../../engine/index.ts'
import { retime, type Timing } from '../../art/timing.ts'
import { button, el, input, select, setText } from '../dom.ts'
import { translator } from '../labels.ts'
import { track, type Monitor } from './monitor.ts'
import type { Change } from './fields.ts'
import type { Workspace } from './workspace.ts'

const choices = ['linear', 'smooth', 'in', 'out', 'hold'] as const
const ms = (duration: number) => String(Number((duration * 1000).toFixed(6)))

/** @brief 逐帧字段只操作当前已解析的标签。播放时保持可编辑，手动选帧或暂停后同步选择。 */
export function keyEditor(monitor: Monitor, change: Change) {
  const panel = el<HTMLDetailsElement>('art-keys')
  const index = select('art-key-index'),
    duration = input('art-ms'),
    cue = input('art-cue'),
    ease = select('art-ease'),
    repeat = input('art-cycles'),
    next = select('art-follow'),
    ping = input('art-key-ping')
  let name = '',
    clip: Clip<SpriteFrame> | undefined

  function point(i: number) {
    const key = clip?.frames[i]
    if (!key) return
    index.value = String(i + 1)
    duration.value = ms(key.duration)
    cue.value = key.cue ?? ''
    ease.value = key.ease ?? ''
  }
  monitor.onSeek = point
  panel.ontoggle = () => {
    if (panel.open) monitor.pauseIfPlaying()
  }
  // 快速切换详情、键盘跳转和移动端软键盘都可以让输入先于 toggle 到达。
  panel.addEventListener('focusin', ({ target }) => {
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement)
      monitor.pauseIfPlaying()
  })
  button('art-now').onclick = () => monitor.pause()
  index.onchange = () => monitor.seek(Number(index.value) - 1)
  function edit(timing: Timing) {
    const i = Number(index.value) - 1
    if (!clip?.frames[i]) return
    change(
      (w) =>
        w.change((_, r) => {
          r.asset = retime(r.asset, name, i, timing)
        }),
      'art.saved',
    )
    monitor.seek(i)
  }
  duration.onchange = () => edit({ ms: duration.valueAsNumber })
  cue.onchange = () => edit({ cue: cue.value })
  ease.onchange = () => edit({ ease: ease.value as Timing['ease'] })
  repeat.onchange = () => edit({ repeat: repeat.valueAsNumber })
  next.onchange = () => edit({ next: next.value })
  ping.onchange = () => edit({ pingPong: ping.checked })

  return (w?: Workspace) => {
    clip = undefined
    const match = w?.current
    if (!w || !match || match.inherited) return
    const timeline = track(w.model)
    const tr = translator(w.original.locale)
    name = timeline.name
    const clips = match.row.asset.clips
    clip = clips[name]
    const count = clip.frames.length
    if (index.length !== count)
      index.replaceChildren(
        ...Array.from({ length: count }, (_, i) => new Option(`${i + 1} / ${count}`, String(i + 1))),
      )
    setText(el('art-key-title'), name)
    ease.replaceChildren(
      new Option(tr('art.auto'), ''),
      ...choices.map((k) => new Option(tr(`art.${k}`), k)),
    )
    next.replaceChildren(
      new Option(tr('art.stop'), ''),
      ...Object.keys(clips).map((k) => new Option(k, k)),
    )
    repeat.value = String(clip.repeat === 'loop' ? 0 : (clip.repeat ?? 1))
    next.value = clip.next ?? ''
    ping.checked = !!clip.pingPong
    setText(el('art-period'), ms(timeline.duration) + ' ms')
    point(monitor.keyIndex)
  }
}
