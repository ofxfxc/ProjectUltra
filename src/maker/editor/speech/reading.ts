/** @file 对白工作台的独立场景。按原有条件试读时仅代入战斗结算，所有行跳转和信号仍交给 World。 */
import { Game } from '../../../engine/index.ts'
import { makeGame } from '../../project/game.ts'
import type { Draft, Locale } from '../../project/draft.ts'
import type { Piece } from '../../project/pieces.ts'
import type { Speech } from '../../project/speech.ts'
import { gateName } from '../../project/ground-story.ts'
import { wire, type Channel } from '../../project/signals.ts'
import type { PatchKey } from '../../project/ground.ts'

export interface Reading {
  draft: Draft
  room: string
  id: string
  locale: Locale
  rows: Speech[]
  /** @brief 省略时从第一行按条件执行。否则只看这一行的排版，显示所有选项。 */
  index?: number
  answer?: number
  flags: readonly PatchKey[]
}
const idle = new Set<string>()
const tap = new Set(['ok'])

/** @brief 与选项面板分开的只读试样。所有动作、门锁和遭遇均剥离，避免看一眼即触发。 */
function sample(line: Speech, answer = -1): Speech {
  const { name, voice, speed, face, manner, text } = line
  const reply = line.answers?.[answer]?.reply
  return {
    name,
    voice,
    speed,
    face,
    manner,
    expression: line.expression,
    panel: line.panel,
    text: reply ?? text,
    ...(!reply && line.answers ? { answers: line.answers.map((a) => ({ text: a.text })) } : {}),
  }
}

function stage(s: Reading) {
  const preview = s.index !== undefined
  const attach = (p: Piece): Piece => {
    if (p.id !== s.id) return p
    return {
      ...p,
      act: 'talk',
      show: preview ? 'always' : p.show,
      ...(preview ? { write: 'none', tests: undefined, any: undefined } : {}),
      speech: s.index === undefined ? s.rows : [sample(s.rows[s.index], s.answer)],
    }
  }
  const project = makeGame(
    {
      ...s.draft,
      locale: s.locale,
      pieces: s.draft.pieces?.map(attach),
      rooms: s.draft.rooms?.map((r) => (r.id === s.room ? { ...r, pieces: r.pieces?.map(attach) } : r)),
    },
    { arrival: false },
  )
  const room = project.rooms.find((r) => r.id === s.room)
  if (!room) throw new RangeError('room')
  return { ...project, rooms: [room, ...project.rooms.filter((r) => r !== room)] }
}

/** @brief 每次试读重新创建隔离的实例，包括物件监听作用域。不会写入玩家存档。 */
export class Recital {
  readonly game: Game
  readonly started: boolean
  readonly preview: boolean
  constructor(s: Reading) {
    this.game = new Game(stage(s))
    this.preview = s.index !== undefined
    if (s.flags.length) {
      const save = this.game.save()
      for (const flag of s.flags) save.world.flags.push(gateName(flag))
      this.game.restore(save)
    }
    this.started = this.game.world.interact(s.id)
    if (this.preview && s.answer !== undefined && s.answer >= 0) this.game.world.selectChoice(s.answer)
  }
  get world() {
    return this.game.world
  }
  active(key: Channel) {
    return this.world.has(wire(key))
  }
  /** @brief 选择编号与正式游戏一样，按照过滤后玩家看见的按钮排序。 */
  next(index?: number) {
    if (this.preview || !this.world.dialogue) return false
    if (index !== undefined && !this.world.selectChoice(index)) return false
    this.world.step(1 / 60, idle, tap)
    return true
  }
  finish(result: 'safe' | 'quiet' | 'lost' | 'pacified' | 'frozen') {
    if (this.preview || !this.world.encounter) return false
    this.world.resume(result !== 'lost', result === 'safe' || result === 'pacified', {
      pacified: result === 'pacified',
      frozen: result === 'frozen',
    })
    return true
  }
  dispose() {
    this.game.dispose()
  }
}
