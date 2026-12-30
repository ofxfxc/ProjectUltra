/** @file 两个短篇的演出参数。与敌人策略、角色画笔和图集采样共享，不牵动弹幕脚本。 */
import type { CastTiming } from '../engine/index.ts'

/** @brief 同一台交换机上，铃锤需要摆回，线轴则短促回弹。钟楼邮差送信动作较慢，退件戳轻起重落。 */
export const gestures = {
  cloche: { prepare: 0.48, release: 0.12, recover: 0.28 },
  reel: { prepare: 0.18, release: 0.08, recover: 0.13 },
  tock: { prepare: 0.42, release: 0.17, recover: 0.22 },
  stamp: { prepare: 0.23, release: 0.08, recover: 0.27 },
} as const satisfies Record<string, CastTiming>
