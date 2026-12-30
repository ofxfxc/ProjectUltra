/** @file 观察真实试玩会话里的进度、交互和结算。观察器只读取事件，最多保留最近六条。 */
import { districts, scenery, nameOfRoom } from '../project/atlas.ts'
import { cols, groundLayer, type Plate } from '../project/ground.ts'
import type { Player } from '../../player/index.ts'
import { channels } from '../project/pieces.ts'
import { wire, prize } from '../project/fixtures.ts'
import { el, setText } from './dom.ts'
import type { Session } from './state.ts'
import type { Draft } from '../project/draft.ts'
import type { Label } from './labels.ts'
import { iconName } from './piece-fields.ts'

const names = channels.map(wire)

/** @brief 只观察剧本试跑，不在静帧、独立战斗和练习场注册监听。 */
export class FieldLog {
  private readonly root = el('field-report')
  private readonly rows = el('field-history')
  private source?: Draft
  private lastMask = -1
  private gold = -1
  private tea = -1

  reset(next?: Draft) {
    if (next && next === this.source) return
    this.source = undefined
    this.root.hidden = true
    this.rows.replaceChildren()
    this.lastMask = this.gold = this.tea = -1
  }

  private start(s: Session, player: Player) {
    const { tr, draft } = s
    this.source = draft
    this.root.hidden = false
    const labels = new Map<string, string>()
    for (const [id, page] of districts(draft))
      for (const [index, p] of (page.pieces ?? []).entries()) {
        const label =
          (draft.rooms ? nameOfRoom(draft, id) + ' · ' : '') +
          '#' +
          (index + 1) +
          ' ' +
          (p.label?.[s.draft.locale].trim() || iconName(s, p.icon))
        labels.set(p.id, label)
        labels.set(prize(p.id), label + ' · ' + tr('trace.drop'))
      }
    const record = (id: string, key: Label, signal: string, result?: string, description?: string) => {
      const name = description ?? labels.get(id)
      if (!name) return
      const li = document.createElement('li')
      li.dataset.signal = signal
      li.dataset.object = id
      if (result) li.dataset.result = result
      const msg = document.createElement('span')
      msg.textContent = tr(key)
      li.title = signal + ' · ' + (result ? result + ' · ' : '') + id
      li.append(name, msg)
      if (this.rows.childElementCount >= 6) this.rows.firstElementChild!.remove()
      this.rows.append(li)
    }
    player.extensions.forStory((game, scope) => {
      scope.on('room:enter', ({ data, type }) => {
        if (draft.rooms)
          record(data.room.id, 'trace.room', type, data.reason, nameOfRoom(draft, data.room.id))
      })
      const pads = new Map<string, Map<number, Plate>>()
      const edges = new Set<Plate['edge']>()
      for (const [id, page] of districts(draft)) {
        const ground = page.map.ground
        if (!ground) continue
        pads.set(id, new Map(ground.plates.map((p) => [p.cell, p])))
        for (const pad of ground.plates) edges.add(pad.edge)
      }
      if (pads.size) {
        // 试玩只有一张活动地图。所有房间共享索引与监听，以免同一变更按房间数重复显示。
        for (const edge of edges) {
          scope.on(
            edge === 'enter' ? 'tile:enter' : 'tile:leave',
            ({ data: { cell }, type }) => {
              const index = cell.row * cols + cell.col
              const pad = pads.get(game.world.room.id)?.get(index)
              if (pad?.edge !== edge) return
              record(
                'plate-' + index,
                edge === 'enter' ? 'floor.enter' : 'floor.leave',
                type,
                pad.write,
                cell.col +
                  ', ' +
                  cell.row +
                  ' → ' +
                  s.channel(pad.channel) +
                  ' ' +
                  tr(`send.${pad.write}`),
              )
            },
            { priority: 100, target: groundLayer },
          )
        }
        scope.on('tile:change', ({ data: { changes }, type }) => {
          const count = changes.filter((c) => c.layer === groundLayer).length
          if (count)
            record('ground', 'floor.trace', type, String(count), tr('floor.tab') + ' × ' + count)
        })
      }
      scope.on(
        'npc:interact',
        ({ data: { npc, source }, type }) => {
          record(npc.id, `trace.${source}`, type)
        },
        { priority: 100 },
      )
      scope.on('pickup:result', ({ data: { npc, result }, type }) =>
        record(npc.id, `trace.${result}`, type, result),
      )
      scope.on('drop:result', ({ data: { id, result }, type }) =>
        record(id, `trace.${result}`, type, result),
      )
      scope.on('checkpoint:result', ({ data: { point, result }, type }) =>
        record(point, `trace.${result}`, type, result),
      )
    })
  }

  update(s: Session, player: Player) {
    if (!s.draft.rooms?.length && !scenery(s.draft).length && !s.draft.map.ground) return
    if (this.source !== s.draft) this.start(s, player)
    const g = player.game
    let mask = 0
    for (let i = 0; i < names.length; i++) if (g.world.has(names[i])) mask |= 1 << i
    if (mask !== this.lastMask) {
      this.lastMask = mask
      setText(
        el('field-channels'),
        channels
          .filter((_, i) => mask & (1 << i))
          .map(s.channel)
          .join(' · ') || '—',
      )
    }
    const tea = g.bag[0]?.count ?? 0
    if (this.gold !== g.gold || this.tea !== tea) {
      this.gold = g.gold
      this.tea = tea
      setText(el('field-assets'), g.gold + ' G · ' + g.i18n.t('tea') + ' × ' + tea)
    }
  }
}
