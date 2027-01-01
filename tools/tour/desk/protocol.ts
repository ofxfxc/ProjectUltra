/** @file 录制页与其独立的玩家页之间只传递控制、画面状态和单帧截图。 */
import type { Button, Expect, Visible } from '../plan.ts'
import type { Segment } from '../take.ts'

export interface Frame {
  frame: number
  state: Visible
}
export type Request =
  | { op: 'start'; locale: string }
  | { op: 'step'; segment: Segment; until?: Expect }
  | { op: 'picture' }
  | { op: 'audio'; pause: boolean }

export type Reply =
  | { op: 'start'; result: Frame; allowed: Button[]; title: string }
  | { op: 'step'; result: Frame; allowed: Button[]; matched: boolean; changes: Frame[] }
  | { op: 'picture'; png: string }
  | { op: 'audio' }
  | { op: 'error'; reason: string }

export const connect = 'ultra.take/1'
