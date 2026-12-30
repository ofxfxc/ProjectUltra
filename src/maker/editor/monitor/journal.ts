/** @file 单次试玩有界记录。用户显式开启后采样事件，不写入成品或存档。 */
import type { Game, GameScope, Signal } from '../../../engine/index.ts'
import { channels, wire } from '../../project/signals.ts'
import { observeNotes, limit, type Note, type BreakOn, type RecordRow } from './notes.ts'

/** @brief 暂停回调只提交帧末断点，不重入游戏。每条记录保存当时的因果链，后续事件不会冲掉它。 */
export class Journal {
  private readonly rows: RecordRow[] = []
  version = 0
  watch: BreakOn = ''
  stopped?: RecordRow
  clear() {
    this.rows.length = 0
    this.stopped = undefined
    this.version++
  }
  get recent(): readonly RecordRow[] {
    return this.rows
  }
  attach(g: Game | undefined, scope: GameScope, frames: () => number, pause: () => void) {
    const diag = scope.diagnostics
    if (!diag.tracing) {
      diag.trace(128, [
        'simulation:step',
        'camera:step',
        'camera:aim',
        'world:input',
        'world:step',
        'follower:motion',
        'arena:step',
        'battle:step',
      ])
      scope.own(() => diag.trace(0))
    }
    const record = (e: Signal<unknown>, note: Note) => {
      const frame = frames()
      const chain = diag
        .causes(e.id)
        .slice(-10)
        .map((a) => a.type.slice(0, 80) + (a.target ? ' [' + a.target.slice(0, 50) + ']' : ''))
      if (!chain.length) chain.push(e.type)
      const row = { frame, room: g?.world.room.id ?? '', id: e.id, chain, ...note }
      if (this.rows.length >= limit) this.rows.shift()
      this.rows.push(row)
      this.version++
      if (
        (note.kind === 'heard' && this.watch === 'heard') ||
        (note.kind === 'look' && note.result !== 'request' && this.watch === 'look') ||
        (note.kind === 'cue' && note.effect === 'mark' && this.watch === 'mark') ||
        ((note.kind === 'map' || note.kind === 'stage') &&
          note.before !== note.after &&
          (this.watch === '*' || this.watch === note.channel))
      ) {
        if (this.stopped?.frame !== frame) {
          this.stopped = row
          pause()
        }
      }
    }
    if (g) {
      const capture = () => channels.map((c) => g.world.has(wire(c)))
      let flags = capture()
      scope.on('game:restore', () => {
        flags = capture()
      })
      // 同一逻辑帧内的两次翻转必须都出现。尽早取样，避免嵌套的动画或结算把它们抵消。
      scope.on(
        'script:after',
        (e) => {
          for (const [i, channel] of channels.entries()) {
            const before = flags[i],
              after = g.world.has(wire(channel))
            if (before === after) continue
            flags[i] = after
            record(e, { kind: 'map', channel, before, after, by: e.data.npc })
          }
        },
        { priority: 1000 },
      )
    }
    observeNotes(scope, record)
  }
}
