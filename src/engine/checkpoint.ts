/** @file 存档格式和增量迁移。格式版本与单个游戏的内容修订号分别管理。 */
import type { DelayedSignal } from './events/delayed.ts'
import type { MemorySave } from './events/memory.ts'
import type { CampaignSave } from './campaign.ts'
import type { WorldSave } from './world.ts'

/** @brief 完整进度。对话和战斗只写入可恢复的剧情检查点。 */
export interface GameSave {
  version: 1
  project: string
  /** @brief 已经执行的迁移步数。早期存档没有此字段，视为零。 */
  revision: number
  world: WorldSave
  campaign: CampaignSave
  hp: number[]
  items: number[]
  memory?: MemorySave
  seed?: number
  timers?: DelayedSignal[]
}

/** @brief 在副本上调整旧进度，按声明顺序逐步升级。数据可能受损，无法升级时抛错。 */
export type Migration = (save: GameSave) => void

/** @brief 读取进度头并隔离迁移过程。禁止把不同项目、未知版本和更高修订的存档交给脚本。 */
export function upgrade(
  data: unknown,
  id: string,
  initial: CampaignSave,
  steps: readonly Migration[] = [],
): GameSave | undefined {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return
  const s = structuredClone(data) as GameSave
  if (s.version !== 1 || s.project !== id) return
  if (s.revision === undefined) s.revision = 0
  if (!Number.isSafeInteger(s.revision) || s.revision < 0 || s.revision > steps.length) return
  if (s.campaign === undefined) s.campaign = initial
  for (let i = s.revision; i < steps.length; i++) {
    steps[i](s)
    if (s.project !== id || s.version !== 1) return
    s.revision = i + 1
  }
  return s
}
