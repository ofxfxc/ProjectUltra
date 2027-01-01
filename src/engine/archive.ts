/** @file 宿主提供同步存储。文件内容沿用 Game.save，地图机关、菜单和浏览器共用同一个入口。 */
import type { Game } from './game.ts'
import type { GameSave } from './checkpoint.ts'
import type { Lifetime } from './events/lifetime.ts'
import { synchronous } from './events/diagnostics.ts'
import { Exclusive } from './events/exclusive.ts'

/** @brief 槽位从零开始。write 须原子替换一份 JSON，写失败应抛错并保留旧内容。 */
export interface CheckpointStore {
  readonly slots: number
  selected?: () => number
  read: (slot: number) => string | null
  write: (slot: number, json: string) => void
}

/** @brief 游戏外壳和存档点展示的只读摘要。读取摘要不会迁移或切换当前进度。 */
export type CheckpointInfo =
  | { slot: number; state: 'empty' | 'invalid' | 'unavailable' }
  | { slot: number; state: 'ready'; room: string; hp: readonly number[]; gold: number; revision: number }

/** @brief 允许改槽或取消。overwrite 只允许覆盖同作品、同版本或较低修订的存档。 */
export interface CheckpointRequest {
  readonly game: Game
  readonly point: string
  slot: number
  overwrite: boolean
}

/** @brief 只有 saved 代表宿主完成写入。 */
export type CheckpointResult =
  | 'saved'
  | 'busy'
  | 'cancelled'
  | 'unavailable'
  | 'invalid'
  | 'occupied'
  | 'failed'

/** @brief 写入事件以存档点的 ID 为目标，也可用于自动保存或外部菜单。 */
export interface CheckpointEvents {
  /** @brief 建立快照之前可修改槽位或取消。 */
  'checkpoint:before': CheckpointRequest
  /** @brief 按 export 或 import 取消存档文件操作。导入在确认后派发，事件不携带文件内容。 */
  'checkpoint:transfer': {
    readonly game: Game
    readonly action: 'export' | 'import'
    readonly slot?: number
  }
  /** @brief 一次写入的结果。记录结果时不附带整份玩家进度。 */
  'checkpoint:result': { game: Game; point: string; slot: number; result: CheckpointResult }
}

function valid(store: CheckpointStore, slot: number) {
  return Number.isSafeInteger(slot) && slot >= 0 && slot < store.slots
}

/** @internal 槽位摘要和存档文件共用同一头部校验。数值字段可安全显示为纯文本。 */
export function parseCheckpoint(game: Game, json: string): GameSave | 'invalid' | 'project' | 'version' {
  try {
    const data: GameSave = JSON.parse(json)
    if (
      !data ||
      typeof data !== 'object' ||
      typeof data.project !== 'string' ||
      !Number.isSafeInteger(data.version)
    )
      return 'invalid'
    if (data.project !== game.project.id) return 'project'
    const version = data.revision === undefined ? 0 : data.revision
    if (!Number.isSafeInteger(version) || version < 0) return 'invalid'
    if (data.version !== 1 || version > (game.project.migrations?.length ?? 0)) return 'version'
    if (
      typeof data.world?.room !== 'string' ||
      !Array.isArray(data.hp) ||
      !data.hp.every(Number.isFinite) ||
      (data.campaign?.gold !== undefined && !Number.isFinite(data.campaign.gold))
    )
      return 'invalid'
    return data
  } catch {
    return 'invalid'
  }
}

function decode(game: Game, json: string) {
  const value = parseCheckpoint(game, json)
  return typeof value === 'string' ? undefined : value
}

/** @brief 由 game.checkpoints 访问。无宿主时保持离线，不会把内存副本误报为持久化成功。 */
export class Checkpoints {
  private readonly game: Game
  private readonly writing = new Exclusive()
  private readonly connections: CheckpointStore[] = []
  /** @internal */
  constructor(game: Game) {
    this.game = game
  }

  /** @brief 在作用域内连接宿主。最近绑定的存储优先，释放后恢复上一个。 */
  connect(store: CheckpointStore, owner: Lifetime = this.game.scope) {
    if (
      !store ||
      !Number.isSafeInteger(store.slots) ||
      store.slots < 1 ||
      typeof store.read !== 'function' ||
      typeof store.write !== 'function'
    )
      throw TypeError('存档适配器需要有效的槽位数、读取和写入函数')
    const binding: CheckpointStore = {
      slots: store.slots,
      read: store.read.bind(store),
      write: store.write.bind(store),
      selected: store.selected?.bind(store),
    }
    this.connections.push(binding)
    return owner.own(() => this.connections.splice(this.connections.indexOf(binding), 1))
  }
  private get store() {
    return this.game.scope.disposed ? undefined : this.connections.at(-1)
  }
  /** @brief 当前宿主提供的槽位数，未连接为 0。 */
  get count() {
    return this.store?.slots ?? 0
  }
  /** @brief 宿主选中的槽位。未指定默认为 0，选择器出错或越界时返回 -1。 */
  get selected() {
    try {
      const store = this.store
      const slot = store?.selected?.() ?? 0
      return !store || valid(store, slot) ? slot : -1
    } catch (error) {
      this.report('selected', error)
      return -1
    }
  }

  private report(site: string, error: unknown) {
    this.game.diagnostics.fault(
      'checkpoint',
      site,
      error,
      this.game.project.id,
      this.game.events.current,
    )
  }
  private fetch(
    slot: number,
  ): { state: 'empty' | 'invalid' | 'unavailable' } | { state: 'ready'; save: GameSave } {
    const store = this.store
    if (!store) return { state: 'unavailable' }
    if (!valid(store, slot)) return { state: 'invalid' }
    try {
      const raw = store.read(slot)
      synchronous(raw)
      if (raw === null) return { state: 'empty' }
      const save = decode(this.game, raw)
      return save ? { state: 'ready', save } : { state: 'invalid' }
    } catch (error) {
      this.report('read', error)
      return { state: 'unavailable' }
    }
  }

  /** @brief 检查头部和基本摘要。完整有效性仍由 Game.restore 验证。 */
  inspect(slot = this.selected): CheckpointInfo {
    const f = this.fetch(slot)
    if (f.state !== 'ready') return { slot, state: f.state }
    const { world, hp, campaign, revision } = f.save
    return {
      slot,
      state: 'ready',
      room: world.room,
      hp,
      gold: campaign?.gold ?? 0,
      revision: revision ?? 0,
    }
  }

  /** @brief 独立读取，可交给 Player.restore 以同步播放器页面。 */
  read(slot = this.selected) {
    const f = this.fetch(slot)
    return f.state === 'ready' ? f.save : undefined
  }
  /** @brief 在两个模拟步之间载入。失败不会替换当前游戏。 */
  load(slot = this.selected) {
    const save = this.read(slot)
    return !!save && this.game.restore(save)
  }
  /** @brief 捕获当下的可恢复进度并写入。默认只写空位，战斗中写入战前检查点。 */
  save(point: string, slot = this.selected, overwrite = false): CheckpointResult {
    const game = this.game,
      events = game.events
    if (game.scope.disposed) return 'unavailable'
    return this.writing.run<CheckpointResult>(events, 'Checkpoints.save', 'busy', () => {
      const request: CheckpointRequest = { game, point, slot, overwrite }
      const store = this.store,
        scene = game.world.scene
      const before = events.emit('checkpoint:before', request, point)
      return events.causedBy(before.id, () => {
        let result: CheckpointResult = 'cancelled'
        if (!before.cancelled && !scene.disposed) {
          if (!store || this.store !== store) result = 'unavailable'
          else if (!point || typeof point !== 'string' || !valid(store, request.slot)) result = 'invalid'
          else result = this.commit(store, request.slot, request.overwrite === true)
        }
        events.emit('checkpoint:result', { game, point, slot: request.slot, result }, point)
        return result
      })
    })
  }

  private commit(store: CheckpointStore, slot: number, overwrite: boolean): CheckpointResult {
    try {
      const old = store.read(slot)
      synchronous(old)
      if (old !== null) {
        if (!overwrite) return 'occupied'
        if (!decode(this.game, old)) return 'invalid'
      }
      const json = JSON.stringify(this.game.save())
      if (this.store !== store) return 'unavailable'
      synchronous(store.write(slot, json))
      return 'saved'
    } catch (error) {
      this.report('write', error)
      return 'failed'
    }
  }
}
