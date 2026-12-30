/** @file 为单文件创作页留一份草稿。原稿无法读取或由别处改写时保留原文。 */
import type { Draft } from '../project/draft.ts'
import { importFile } from '../files.ts'
import { fresh } from '../defaults.ts'

export const cacheKey = 'ultra:maker:pier:1'
export type CacheIssue =
  | { kind: 'unavailable' | 'full' }
  | { kind: 'unreadable' | 'changed'; raw: string | null }

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>

/** @brief 同步存储的乐观并发检查。在普通编辑和手动替换前都重新核对原文，失败时保留可下载的两份内容。 */
export class DraftCache {
  issue?: CacheIssue
  private previous?: string | null
  private open: () => StoragePort

  constructor(open: () => StoragePort = () => localStorage) {
    this.open = open
  }
  initial() {
    let raw: string | null
    try {
      raw = this.open().getItem(cacheKey)
    } catch {
      this.previous = null
      this.issue = { kind: 'unavailable' }
      return fresh()
    }
    if (raw !== null) {
      try {
        const draft = importFile(raw)
        this.previous = raw
        return draft
      } catch {
        this.issue = { kind: 'unreadable', raw }
        return fresh()
      }
    }
    this.previous = null
    return fresh()
  }
  /** @brief 另一页保存时只更新提示，不换掉当前作品，不中断试玩。 */
  inspect() {
    try {
      const raw = this.open().getItem(cacheKey)
      if (raw !== this.previous) this.conflict(raw)
    } catch {
      this.issue = { kind: 'unavailable' }
    }
  }
  private conflict(raw: string | null) {
    if (this.issue && 'raw' in this.issue && this.issue.raw === raw) return
    this.issue = { kind: 'changed', raw }
  }
  /** @brief 手动确认只能替换刚才展示的版本。存储被清空也算变化，防止旧页悄悄复活已删除的内容。 */
  write(draft: Draft, confirmed?: CacheIssue) {
    try {
      const store = this.open()
      const raw = store.getItem(cacheKey)
      const exact = confirmed && 'raw' in confirmed && confirmed === this.issue && raw === confirmed.raw
      const text = JSON.stringify(draft)
      if (raw !== text) {
        if (!exact && raw !== this.previous) {
          this.conflict(raw)
          return
        }
        store.setItem(cacheKey, text)
      }
      this.previous = text
      this.issue = undefined
    } catch (error) {
      this.issue = {
        kind: error instanceof Error && error.name === 'QuotaExceededError' ? 'full' : 'unavailable',
      }
    }
  }
}
