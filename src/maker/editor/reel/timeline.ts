/** @file 画面轨道与时间条。显示顺序和合成顺序一致，键盘切换时保留焦点。 */
import { slideBar } from './range.ts'
import { el, button, setText, hint, input } from '../dom.ts'
import type { Desk } from './desk.ts'
import type { Session } from '../state.ts'
import { motionSounds } from '../../project/motion-events.ts'
import type { Strip } from '../../project/reel.ts'
import type { Locale } from '../../project/schema.ts'
import { kinds } from '../../project/reel.ts'
import type { Monitor } from './monitor.ts'

type Sound = (typeof motionSounds)[number]
const timecode = (v: number) => (v / 1000).toFixed(3)
function makeRow() {
  const row = document.createElement('button')
  const name = document.createElement('span'),
    bar = document.createElement('span'),
    id = document.createElement('span')
  name.className = 'reel-name'
  bar.className = 'reel-meter'
  bar.append(document.createElement('span'))
  row.append(id, name, bar)
  return { row, name, id, bar }
}

export function timeline(
  s: Session,
  d: Desk,
  locale: () => Locale,
  select: (index: number, seek?: number) => void,
) {
  const t = s.tr
  const stage = el('reel-tracks')
  const sources = s.draft.art?.sources ?? []
  const rows: ReturnType<typeof makeRow>[] = []
  const scrub = input('reel-head'),
    clock = el('reel-time'),
    play = button('reel-play')
  function title(track: Strip) {
    if (track.kind === 'caption') return track.text[locale()].trim()
    if (track.kind === 'sprite')
      return (sources.find((s) => s.id === track.source)?.name ?? track.source) + ' · ' + track.clip
    if (track.kind === 'plate') return track.color ?? '#000000'
    return track.cue || (track.sound ? t(`sound.${track.sound as Sound}`) : '')
  }
  function render() {
    const duration = d.duration
    stage.hidden = !duration
    stage.setAttribute('aria-label', t('reel.track'))
    scrub.max = String(duration || 1)
    scrub.disabled = play.disabled = button('reel-start').disabled = !duration
    for (const kind of kinds) {
      const n = button('reel-add-' + kind)
      n.disabled = d.full || (kind === 'sprite' && !sources.length)
      if (kind === 'sprite') hint(n, t(sources.length ? 'reel.sprite' : 'reel.artTip'))
    }
    while (rows.length > d.tracks.length) rows.pop()?.row.remove()
    for (const [i, track] of d.tracks.entries()) {
      if (!rows[i]) {
        const nodes = makeRow()
        rows.push(nodes)
        stage.append(nodes.row)
        const moved = slideBar(
          nodes.bar,
          () => ({
            track: d.tracks[i],
            duration: d.duration,
            marks: [
              0,
              ...d.tracks.flatMap((item, index) =>
                index === i ? [] : [item.at, item.at + item.duration],
              ),
            ],
          }),
          (range) => {
            d.select(i)
            d.update((row) => Object.assign(row, range))
            select(i)
          },
        )
        nodes.row.onclick = (e) => {
          if (moved() && e.detail) return
          const rect = nodes.bar.getBoundingClientRect()
          const time =
            e.detail && e.clientX >= rect.left && e.clientX <= rect.right
              ? (d.duration * (e.clientX - rect.left)) / rect.width
              : undefined
          select(i, time)
        }
      }
      const { row, name, id, bar } = rows[i]
      row.dataset.kind = track.kind
      row.dataset.index = String(i)
      setText(id, String(i + 1).padStart(2, '0'))
      setText(name, title(track) || t(`reel.${track.kind}`))
      hint(
        row,
        [
          t(`reel.${track.kind}`),
          i + 1,
          name.textContent,
          timecode(track.at) + ' — ' + timecode(track.at + track.duration) + ' s',
        ].join(' · '),
      )
      row.setAttribute('aria-current', String(i === d.index))
      const active = bar.firstElementChild as HTMLElement
      active.style.left = (track.at * 100) / duration + '%'
      active.style.width = (track.duration * 100) / duration + '%'
    }
  }
  return {
    render,
    reveal() {
      rows[d.index]?.row.scrollIntoView({ block: 'nearest' })
    },
    tick(m: Monitor) {
      const duration = d.duration
      scrub.value = String(m.time)
      setText(clock, timecode(m.time) + ' / ' + timecode(duration))
      stage.style.setProperty('--playhead', (duration ? (m.time / duration) * 100 : 0) + '%')
      setText(play, t(m.running ? 'pause' : 'reel.play'))
    },
    clear() {
      stage.replaceChildren()
    },
  }
}
