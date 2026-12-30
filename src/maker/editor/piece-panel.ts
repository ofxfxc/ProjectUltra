/** @file 管理地图物件的新增、选择、撤销回显与八个信号的取景。 */
import { castRules, members } from '../project/members.ts'
import { pinLimits } from '../project/pin.ts'
import type { Point } from '../../engine/index.ts'
import { districts, scenery, nameOfRoom } from '../project/atlas.ts'
import { acts, channels, clearStart, maxPieces, type Operation, type Piece } from '../project/pieces.ts'
import { button, el, options, select, setText } from './dom.ts'
import { endings, link, watches, makePiece, sends } from './board.ts'
import { pieceArt } from '../art/library.ts'
import { iconName, pieceFields, type PieceEdit } from './piece-fields.ts'
import type { Session } from './state.ts'

export class PiecePanel {
  private readonly book: Session
  private readonly template = select('piece-template')
  private readonly ending = select('piece-ending')
  private readonly list = select('piece-list')
  private readonly fields: (p: Piece) => void
  private readonly switches: HTMLButtonElement[] = []
  private locale = ''

  constructor(s: Session) {
    this.book = s
    button('route-tab').onclick = () => this.choose()
    button('objects-tab').onclick = () => this.choose(s.board.id ?? '')
    button('piece-add').onclick = () => this.add()
    button('piece-copy').onclick = () => this.add(s.board.selected(s.page))
    button('piece-delete').onclick = () => this.remove()
    this.list.onchange = () => this.choose(this.list.value)
    this.ending.onchange = () => {
      s.board.ending = endings[this.ending.selectedIndex]
      s.refresh(false)
    }
    for (const channel of channels) {
      const b = document.createElement('button')
      b.textContent = channel
      b.dataset.wire = channel
      b.onclick = () => {
        const on = s.board.on
        if (!on.delete(channel)) on.add(channel)
        s.refresh(false)
      }
      el('piece-switches').append(b)
      this.switches.push(b)
    }
    this.fields = pieceFields(s, (patch, group) => this.change(patch, group))
  }

  /** @brief 选择不进入撤销栈。按稳定 id 定位，删除时只改变相邻编号。 */
  choose(id?: string) {
    const s = this.book
    s.board.floor.editing = false
    s.board.id = id
    s.history.split()
    s.refresh(false)
  }
  private add(source?: Piece) {
    const s = this.book
    if ((s.page.pieces?.length ?? 0) >= maxPieces) return
    const p = makePiece(s.page, this.template.value as Operation, source, s.board.followers, s.draft)
    s.board.id = p.id
    s.editPage((d, root) => {
      ;(d.pieces ??= []).push(p)
      if (source) pieceArt(root, source.id, p.id)
    })
  }

  private remove() {
    const s = this.book,
      list = s.page.pieces
    if (!list) return
    const at = list.findIndex((p) => p.id === s.board.id)
    if (at < 0) return
    s.board.id = (list[at + 1] ?? list[at - 1])?.id ?? ''
    s.editPage((d, root) => {
      pieceArt(root, list[at].id)
      for (const other of scenery(root)) {
        if (other.route?.anchor === list[at].id) delete other.route.anchor
        if (other.pin?.to === list[at].id) delete other.pin
      }
      d.pieces!.splice(at, 1)
      if (!d.pieces!.length) delete d.pieces
    })
  }

  private change(patch: PieceEdit, group?: string) {
    const s = this.book,
      p = s.board.selected(s.page)
    if (!p) return false
    if (patch.act && patch.act !== 'idle' && p.pin) patch.pin = undefined
    const valid = clearStart(s.page.map, { ...p, ...patch })
    el('piece-blocked').hidden = valid
    if (!valid) return false
    const i = s.page.pieces!.indexOf(p)
    s.editPage((d) => Object.assign(d.pieces![i], patch), group)
    return true
  }
  move({ x, y }: Point, group: string) {
    const s = this.book
    const p = s.board.selected(s.page),
      pin = p?.pin
    if (pin) {
      const host = s.board.roots.get(pin.to)
      if (!host) return false
      function fit(v: number, bounds: readonly [number, number]) {
        return Math.round(Math.max(bounds[0], Math.min(bounds[1], v)))
      }
      return this.change(
        {
          pin: {
            ...pin,
            dx: fit((x - host.x) * (pin.turn && host.left ? -1 : 1), pinLimits.dx),
            dy: fit(y - host.y, pinLimits.dy),
          },
        },
        group,
      )
    }
    return this.change({ x, y }, group)
  }

  private preview(p: Piece, pieces: readonly Piece[]) {
    const { tr } = this.book
    const routes = pieces.flatMap((q, i) => (link(p, q) || link(q, p) ? [i + 1] : []))
    const links = el('piece-links')
    links.hidden = !routes.length
    if (routes.length) setText(links, tr('piece.outputs') + ' · ' + routes.join(', '))
    const d = this.book.draft
    const rules = castRules(d)
    const related = rules.filter(
      (r) =>
        (r.send && watches(p, r.send.channel)) ||
        channels.some((c) => sends(p, c) && r.tests.some((t) => t.fact === 'wire' + c)),
    )
    const uses = el('piece-rules')
    uses.hidden = !related.length
    if (related.length)
      setText(
        uses,
        tr('rule.links') +
          ' · ' +
          related
            .map((r) => {
              if (!d.foes?.length) return r.id
              const row = members(d).find((a) => a.role.tactics?.rules.includes(r))
              return (row?.role.lines[d.locale].moth || '—') + ' #' + r.id
            })
            .join(', '),
      )
    const missing = channels.filter(
      (c) =>
        watches(p, c) &&
        !scenery(this.book.draft).some((q) => sends(q, c)) &&
        !rules.some((r) => r.send?.channel === c) &&
        !districts(this.book.draft).some(([, page]) =>
          page.map.ground?.plates.some((pad) => pad.channel === c),
        ),
    )
    const warning = el('piece-unwired')
    warning.hidden = !missing.length
    if (missing.length) setText(warning, missing.join(', ') + ' · ' + tr('piece.noWire'))
  }
  private state(pieces: readonly Piece[]) {
    const { board, draft } = this.book,
      ground = this.book.page.map.ground,
      rules = castRules(draft)
    this.ending.value = board.ending
    for (const [i, b] of this.switches.entries()) {
      const key = channels[i]
      b.setAttribute('aria-pressed', String(board.on.has(key)))
      b.toggleAttribute(
        'data-used',
        !!ground?.layers[key] ||
          !!ground?.plates.some((pad) => pad.channel === key) ||
          pieces.some((q) => sends(q, key) || watches(q, key)) ||
          rules.some((r) => r.send?.channel === key || r.tests.some((t) => t.fact === 'wire' + key)),
      )
    }
  }

  draw() {
    const s = this.book,
      { tr, board, draft } = s,
      pieces = s.page.pieces ?? []
    const open = board.editing
    el('route-sheet').hidden = open || board.floor.editing
    el('object-sheet').hidden = !open
    setText(el('piece-count'), pieces.length ? String(pieces.length) : '')
    button('route-tab').setAttribute('aria-pressed', String(!open && !board.floor.editing))
    button('objects-tab').setAttribute('aria-pressed', String(open))
    if (!open) return
    if (this.locale !== draft.locale) {
      const before = this.template.value
      options(this.template, acts, (_, i) => tr(`seed.${acts[i]}`))
      this.template.value = before || 'save'
      options(this.ending, endings, (_, i) =>
        tr(
          endings[i] === 'start' ? 'spawn.before' : endings[i] === 'safe' ? 'spawn.safe' : 'spawn.quiet',
        ),
      )
      this.locale = draft.locale
    }
    const chosen = board.selected(s.page)
    board.id = chosen?.id ?? ''
    el('piece-blocked').hidden = true
    el('piece-fields').hidden = !chosen
    el('piece-empty').hidden = !!chosen
    button('piece-add').disabled =
      button('piece-copy').disabled =
      this.template.disabled =
        pieces.length >= maxPieces
    setText(button('piece-add'), tr('piece.add') + ' ' + pieces.length + '/' + maxPieces)
    el('piece-preview').hidden = !chosen && !s.page.map.ground
    this.state(pieces)
    if (!chosen) return
    const names = pieces.map(
      (p, i) =>
        i +
        1 +
        ' · ' +
        (p.label?.[s.draft.locale].trim() ||
          (p.act === 'door' && p.route ? '→ ' + nameOfRoom(s.draft, p.route.to) : iconName(s, p.icon))),
    )
    const list = this.list.options
    if (
      list.length !== pieces.length ||
      pieces.some((p, i) => list[i].value !== p.id || list[i].text !== names[i])
    ) {
      options(
        this.list,
        pieces.map((p) => p.id),
        (_, i) => names[i],
      )
    }
    this.list.value = chosen.id
    this.fields(chosen)
    this.preview(chosen, pieces)
  }
}
