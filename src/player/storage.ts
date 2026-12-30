/** @file 浏览器的存档键兼容早期单槽版本。仅在实际读写时请求访问存储。 */
import type { CheckpointStore } from '../engine/index.ts'

/** @brief 为一个作品接入本地 JSON 存储。默认三个槽位，编号从零开始。 */
export function localSlots(project: string, slots = 3, selected?: () => number): CheckpointStore {
  const key = (slot: number) => 'ultra:' + project + (slot === 0 ? '' : ':' + slot)
  return {
    slots,
    selected,
    read: (slot) => localStorage.getItem(key(slot)),
    write: (slot, json) => localStorage.setItem(key(slot), json),
  }
}
