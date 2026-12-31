/** @file 房间事件预演，条件列表与俯视图共享同一次采样。 */
import { seatCount } from '../../project/crew/model.ts'
import type { Point } from '../../../engine/index.ts'
import { condition, matches } from '../../project/logic/facts.ts'
import { actors, missing } from '../../project/logic/references.ts'
import { drawMap } from '../../project/map.ts'
import { facings } from '../../project/route.ts'
import type { Session } from '../state.ts'
import { rehearsal } from '../rehearsal.ts'
import { stroke } from '../stroke.ts'
import { cursor, drawZone, whole } from '../lens/geometry.ts'
import { button, el, options, select, setText } from '../dom.ts'
import { layer } from './map.ts'
import { actorName } from '../actor-name.ts'
import type { RuleBook } from './book.ts'
import type { Refresh } from './rows.ts'
import { Sample } from './sample.ts'
import { reactionPreview } from './reaction.ts'
import { destination } from './destination.ts'
import { simulate } from './simulate.ts'

/** @brief 独立背景仅在进度被修改时重绘。玩家位置和条件标记始终以地图坐标计算。 */
export function preview(s: Session, b: RuleBook, ui: Refresh, signal: AbortSignal) {
  const { tr, page } = s
  const game = rehearsal(s)
  signal.addEventListener('abort', () => game.dispose(), { once: true })
  const probe = new Sample(game)
  const dest = destination(s, b)
  const canvas = el<HTMLCanvasElement>('logic-map')
  const reaction = reactionPreview(s, b, game, canvas, signal, () => refresh())
  const background = document.createElement('canvas')
  background.width = canvas.width
  background.height = canvas.height
  const stand = button('logic-stand'),
    draw = button('logic-draw'),
    target = select('logic-target'),
    face = select('logic-facing')
  let i = 0,
    drawing = true
  const test = () => b.rule?.tests[i]
  options(target, actors(page, false, seatCount(s.draft)), (id) => actorName(s, id))
  options(face, facings, (_, n) => tr(`door.${facings[n]}`))
  function refresh(scene = false) {
    reaction.clear()
    if (scene) {
      const c = background.getContext('2d')!
      c.save()
      try {
        c.imageSmoothingEnabled = false
        drawMap(c, game, 0.6, true, true)
      } finally {
        c.restore()
      }
    }
    if (!test()) i = 0
    const item = test()
    draw.disabled = item?.type !== 'area'
    const goal = dest.point()
    const edit = !goal && drawing && !draw.disabled
    draw.setAttribute('aria-pressed', String(edit))
    stand.setAttribute('aria-pressed', String(!goal && !edit))
    canvas.dataset.mode = goal ? 'goal' : edit ? 'area' : 'actor'
    const frame = probe.read(b.rule?.tests, ui.assumed)
    const actor = frame.actors.get(target.value)
    face.disabled = !actor
    face.value = actor?.dir ?? ''
    const pos = goal ?? (edit && item?.type === 'area' ? item.box : actor)
    setText(
      el('logic-pos'),
      pos
        ? `${Math.round(pos.x)}, ${Math.round(pos.y)}` + ('w' in pos ? ` · ${pos.w} × ${pos.h}` : '')
        : tr('logic.empty'),
    )
    const c = canvas.getContext('2d')!
    layer(c, background, frame, goal ? undefined : item, target.value, edit)
    const open = dest.draw(c, frame)
    if (open === undefined) delete canvas.dataset.route
    else canvas.dataset.route = open ? 'open' : 'blocked'
    setText(
      el('logic-note'),
      tr(
        goal
          ? open
            ? 'logic.routeNote'
            : 'logic.noRoute'
          : edit
            ? 'logic.drawNote'
            : 'logic.standNote',
      ),
    )
    const result = el('logic-result')
    const r = b.rule
    result.hidden = !r
    if (!r) return
    const lost = missing(page, r, seatCount(s.draft))
    const notice = el('logic-lost')
    notice.hidden = !lost.length
    setText(
      notice,
      [tr('logic.missing'), ...lost.map((k) => (k === 'ground' ? tr('logic.ground') : k))].join(' · '),
    )
    for (const [n, row] of r.actions.entries())
      if (row.type === 'depart' || row.type === 'go') {
        document
          .getElementById('logic-action-' + n + '-place')
          ?.setAttribute('aria-pressed', String(dest.pressed(n)))
      }
    const pass = matches(r, frame) && !lost.length
    result.dataset.pass = String(pass)
    setText(result, tr(!r.enabled || lost.length ? 'logic.off' : pass ? 'logic.true' : 'logic.false'))
    for (const [n, row] of r.tests.entries()) {
      const status = el(`logic-test-${n}-result`)
      if (row.type === 'quantity') {
        // 重新排序和换类型会先切换地图选区，再挂载新表单。
        const count = document.querySelector<HTMLInputElement>(`#logic-test-${n}-count`)
        if (count?.disabled) count.value = String(frame.quantity(row))
      }
      const on = condition(row, frame)
      status.dataset.pass = String(on)
      setText(status, (on ? '✓ ' : '· ') + tr(on ? 'logic.true' : 'logic.false'))
      button(`logic-test-${n}-inspect`).setAttribute('aria-pressed', String(!goal && n === i))
      el(`logic-test-${n}`).dataset.inspect = String(!goal && n === i)
    }
  }
  function inspect(n: number, box?: boolean) {
    dest.select()
    const changed = i !== n
    i = n
    const row = test()
    if (
      row &&
      'actor' in row &&
      actors(page, false, seatCount(s.draft)).includes(row.actor) &&
      (changed || box !== undefined)
    )
      target.value = row.actor
    drawing = box ?? (changed ? row?.type === 'area' : drawing)
  }
  function reset() {
    dest.select()
    probe.reset()
    if (ui.assumed.size) ui.form()
    target.value = '$hero'
    simulate(s, probe, refresh)
    refresh(true)
  }
  button('logic-reset').onclick = reset
  target.onchange = stand.onclick = () => {
    drawing = false
    dest.select()
    refresh()
  }
  draw.onclick = () => {
    drawing = true
    dest.select()
    refresh()
  }
  face.onchange = () => {
    probe.place(target.value, { dir: facings[face.selectedIndex] })
    refresh()
  }
  let from: Point
  function update(e: MouseEvent) {
    const point = cursor(canvas, e)
    if (dest.move(point)) return ui.preview()
    if (drawing && test()?.type === 'area') {
      const box = drawZone(from, point, e.shiftKey ? 1 : 24)
      b.edit((r) => Object.assign(r.tests[i], { box }), 'zone')
    } else probe.place(target.value, point)
    ui.preview()
  }
  stroke(
    canvas,
    {
      begin(e) {
        b.split()
        canvas.focus({ preventScroll: true })
        from = cursor(canvas, e)
        update(e)
        return true
      },
      move: update,
      release: update,
      end() {
        b.split()
        if (!signal.aborted && (dest.point() || (drawing && test()?.type === 'area'))) ui.form()
      },
    },
    signal,
  )
  canvas.onkeydown = (e) => {
    const x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const y = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!x && !y) return
    e.preventDefault()
    const n = e.shiftKey ? 8 : 1
    const pin = dest.point()
    if (pin) {
      dest.move({ x: pin.x + x * n, y: pin.y + y * n })
      ui.form()
      return
    }
    const row = test()
    if (drawing && row?.type === 'area') {
      const { box } = row
      b.edit(
        (r) =>
          Object.assign(r.tests[i], {
            box: {
              ...box,
              x: whole(box.x + x * n, [0, 768 - box.w]),
              y: whole(box.y + y * n, [0, 432 - box.h]),
            },
          }),
        'zone',
      )
      ui.form()
    } else {
      const p = probe.read().actors.get(target.value)
      if (p) probe.place(target.value, { x: p.x + x * n, y: p.y + y * n })
      refresh()
    }
  }
  canvas.onkeyup = canvas.onblur = () => b.split()
  simulate(s, probe, refresh)
  function mark(n: number) {
    drawing = false
    dest.select(n)
    const a = dest.point()
    if (a) target.value = a.type === 'go' ? a.actor : '$ally' + (a.ally ?? 1)
    b.split()
    refresh()
    canvas.focus()
  }
  return { refresh, inspect, mark, perform: reaction.show }
}
