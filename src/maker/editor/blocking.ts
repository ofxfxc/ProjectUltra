/** @file 立绘编排工具。拖动与键入沿用同一边界和撤销记录，试战时不接收指针。 */
import type { Session } from './state.ts'
import { button, el, input, options, select } from './dom.ts'
import { stroke } from './stroke.ts'
import { numeric } from './numeric.ts'
import { defaultBlocking, type Blocking } from '../project/members.ts'
import { blockingBounds } from '../project/limits.ts'

function dragActor(s: Session, patch: (change: Blocking, group: string) => void) {
  const canvas = el<HTMLCanvasElement>('game')
  function point(e: MouseEvent) {
    const r = canvas.getBoundingClientRect()
    return {
      x: Math.round(((e.clientX - r.left) * canvas.width) / r.width),
      y: Math.round(((e.clientY - r.top) * canvas.height) / r.height),
    }
  }
  const keys = () =>
    s.sample.blockingWave >= 0 ? (['waveX', 'waveY'] as const) : (['dx', 'dy'] as const)
  let snap: { id: string; x: number; y: number; key: object; wave: number } | undefined
  function move(e: MouseEvent) {
    if (
      !snap ||
      snap.wave !== s.sample.blockingWave ||
      s.history !== snap.key ||
      snap.id !== s.foe ||
      s.pane !== 'look' ||
      !s.sample.showAnchors ||
      document.body.hasAttribute('data-live')
    )
      return
    const p = point(e)
    const bound = (n: number, [lo, hi]: readonly [number, number]) => Math.max(lo, Math.min(hi, n))
    const [x, y] = keys()
    const dx = bound(p.x - snap.x, blockingBounds[x])
    const dy = bound(p.y - snap.y, blockingBounds[y])
    const prior = s.role().blocking
    if (dx !== (prior?.[x] ?? 0) || dy !== (prior?.[y] ?? 0))
      patch({ [x]: dx, [y]: dy }, 'blocking-move')
  }
  stroke(canvas, {
    begin(e) {
      if (
        s.pane !== 'look' ||
        !s.sample.showAnchors ||
        !canvas.dataset.state?.startsWith('edit/look/') ||
        document.body.hasAttribute('data-live')
      )
        return false
      const { x, y } = point(e)
      if (y >= 271) return false
      const anchor = s.sample.anchors
        .slice()
        .reverse()
        .find(
          (row) =>
            Math.abs(row.x - x) <= Math.max(26, 90 * row.scale) &&
            Math.abs(row.y - y) <= Math.max(26, 84 * row.scale),
        )
      if (!anchor) return false
      if (anchor.id !== s.foe) {
        s.focusFoe(anchor.id)
        s.refresh(true)
      }
      const prior = s.role().blocking
      const [a, b] = keys()
      snap = {
        id: s.foe,
        x: x - (prior?.[a] ?? 0),
        y: y - (prior?.[b] ?? 0),
        key: s.history,
        wave: s.sample.blockingWave,
      }
      s.history.split()
      canvas.focus({ preventScroll: true })
      return true
    },
    move,
    release: move,
    end() {
      snap = undefined
      s.history.split()
    },
  })
}

/** @brief 只在外观页预览当前角色单独出场。实际战斗始终用完整编队。 */
export function blockingPanel(s: Session) {
  const panel = el<HTMLDetailsElement>('blocking')
  const alone = input('look-alone')
  const view = select('block-scene')
  function patch(change: Blocking, group: string) {
    s.edit((d) => {
      const role = s.role(d)
      role.blocking = { ...role.blocking, ...change }
    }, group)
  }
  const keys = Object.keys(defaultBlocking) as (keyof Blocking)[]
  const fields = keys.map((k) => {
    const f = numeric(s, 'block-' + k, (value, g) => patch({ [k]: value }, g))
    el('block-' + k + '-row').append(f.node)
    return () => {
      el('block-' + k + '-row').hidden =
        s.sample.blockingWave >= 0 ? !k.startsWith('wave') : k.startsWith('wave')
      f.draw(s.role().blocking?.[k] ?? defaultBlocking[k], blockingBounds[k])
    }
  })
  dragActor(s, patch)
  panel.ontoggle = () => {
    if (!panel.open) {
      s.sample.alone = false
      s.sample.blockingWave = -1
    }
    s.sample.showAnchors = panel.open
    if (s.pane === 'look' && !document.body.hasAttribute('data-live')) s.refresh(false)
  }
  view.onchange = () => {
    s.sample.blockingWave = Number(view.value)
    s.history.split()
    s.refresh(false)
  }
  alone.onchange = () => {
    s.sample.alone = alone.checked
    s.refresh(false)
  }
  button('block-reset').onclick = () =>
    s.edit((d) => {
      delete s.role(d).blocking
    })
  return () => {
    const { sample, draft, tr } = s
    if (sample.blockingWave >= draft.waves.length) sample.blockingWave = -1
    const labels = [
      tr('block.menu'),
      ...draft.waves.map((v, i) => tr('block.wave') + ' ' + (i + 1) + ' · ' + tr(v.mode)),
    ]
    const current = JSON.stringify(labels)
    if (view.dataset.choices !== current) {
      options(
        view,
        labels.map((_, i) => String(i - 1)),
        (_, i) => labels[i],
      )
      view.dataset.choices = current
    }
    view.value = String(sample.blockingWave)
    for (const draw of fields) draw()
    el('look-alone-row').hidden = !s.draft.foes?.length
    alone.checked = s.sample.alone
    button('block-reset').disabled = !s.role().blocking
  }
}
