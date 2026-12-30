/** @file 试玩存档只存在当前页面。撤销到原稿可继续试玩，切换草稿或改动地图自动隔离。 */
import type { CheckpointStore } from '../../engine/index.ts'
import type { Draft } from '../project/draft.ts'

/** @brief 弱引用跟随历史快照释放，不与导出游戏、自动缓存、其他剧本共用存储。 */
export class Trials {
  private readonly slots = new WeakMap<Draft, string>()

  has(draft: Draft) {
    return this.slots.has(draft)
  }

  store(draft: Draft): CheckpointStore {
    return {
      slots: 1,
      read: () => this.slots.get(draft) ?? null,
      write: (_slot, json) => {
        this.slots.set(draft, json)
      },
    }
  }
}
