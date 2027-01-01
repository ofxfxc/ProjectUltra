/** @file 跨设备的纯 JSON 存档。没有文件系统、DOM、网络请求或隐式槽位写入。 */
import { parseCheckpoint } from './archive.ts'
import type { Game } from './game.ts'
import { Exclusive } from './events/exclusive.ts'

/** @brief 单份交换文件最大 UTF-8 字节数。读文件前可以先检查 File.size。 */
export const saveFileLimit = 4 * 1024 * 1024
/** @brief 仅供确认界面使用。旧修订的场景 ID 可能还没有迁移。 */
export interface SaveFileInfo {
  readonly room: string
  readonly hp: readonly number[]
  readonly gold: number
  readonly revision: number
}
/** @brief 读取成功只代表可展示摘要。load 会重新执行正常的迁移与全量校验。 */
export type SaveFilePreview =
  | { state: 'invalid' | 'project' | 'version' | 'size' | 'stale' }
  | {
      state: 'ready'
      info: SaveFileInfo
      load: (player?: { readonly game: Game; restore: (data: unknown) => boolean }) => SaveFileResult
    }
/** @brief 导入只恢复内存。宿主可在玩家下一次主动保存时选择档位。 */
export type SaveFileResult = 'loaded' | 'invalid' | 'stale' | 'cancelled' | 'busy'
/** @brief 输出使用 Game.save 的文件格式。没有浏览器偏好、作者草稿或其他档位。 */
export type SaveFileOutput =
  | { state: 'ready'; json: string }
  | { state: 'invalid' | 'size' | 'stale' | 'cancelled' | 'busy' | 'unavailable' }

const locks = new WeakMap<Game, Exclusive>()
function guard(game: Game) {
  let lock = locks.get(game)
  if (!lock) locks.set(game, (lock = new Exclusive()))
  return lock
}
const fits = (text: string) =>
  text.length <= saveFileLimit && new TextEncoder().encode(text).length <= saveFileLimit

/**
 * @brief 导出当前可恢复进度，或明确指定的已有槽位。未接入本地存储也能导出当前进度。
 * @param slot 传入槽位后绝不使用当前进度替代空档或坏档。战斗中的即时快照对应战前检查点。
 */
export function writeSaveFile(game: Game, slot?: number): SaveFileOutput {
  if (game.scope.disposed) return { state: 'stale' }
  return guard(game).run<SaveFileOutput>(game.events, 'writeSaveFile', { state: 'busy' }, () => {
    const scene = game.world.scene
    const e = game.events.emit('checkpoint:transfer', { game, action: 'export', slot }, 'export')
    if (e.cancelled) return { state: 'cancelled' }
    if (scene.disposed || game.scope.disposed) return { state: 'stale' }
    try {
      const data = slot === undefined ? game.save() : game.checkpoints.read(slot)
      if (!data) return { state: 'unavailable' }
      const json = JSON.stringify(data)
      if (scene.disposed || game.scope.disposed) return { state: 'stale' }
      return fits(json) ? { state: 'ready', json } : { state: 'size' }
    } catch (error) {
      game.diagnostics.fault('checkpoint', 'export', error, game.project.id, game.events.current)
      return { state: 'invalid' }
    }
  })
}

/**
 * @brief 预检一份玩家选择的 JSON。只读一次，展示的摘要与确认载入的数据隔离。
 * @details 确认时传入播放器以重置交互状态。逻辑层程序可直接调用 load()。换场或已经读档后须重新预检。
 */
export function readSaveFile(game: Game, text: string): SaveFilePreview {
  if (game.scope.disposed) return { state: 'stale' }
  if (typeof text !== 'string') return { state: 'invalid' }
  if (!fits(text)) return { state: 'size' }
  const save = parseCheckpoint(game, text.replace(/^\uFEFF/, ''))
  if (typeof save === 'string') return { state: save }
  const scene = game.world.scene
  let used = false
  const info = Object.freeze({
    room: save.world.room,
    hp: Object.freeze(save.hp.slice()),
    gold: save.campaign?.gold ?? 0,
    revision: save.revision ?? 0,
  })
  return {
    state: 'ready',
    info,
    load(player) {
      const stale = () =>
        used || game.scope.disposed || scene.disposed || (!!player && player.game !== game)
      if (stale()) return 'stale'
      if (game.events.current !== undefined || game.events.clock.advancing) return 'busy'
      return guard(game).run<SaveFileResult>(game.events, 'readSaveFile', 'busy', () => {
        if (game.events.emit('checkpoint:transfer', { game, action: 'import' }, 'import').cancelled)
          return 'cancelled'
        if (stale()) return 'stale'
        const ok = player ? player.restore(save) : game.restore(save)
        if (!ok) return 'invalid'
        used = true
        return 'loaded'
      })
    },
  }
}
