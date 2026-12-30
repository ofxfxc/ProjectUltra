/** @file 镜头指令及过渡进度事件。每个事件以相机自身的 ID 为目标。 */
import type { CameraInput, WorldCamera } from './world-camera.ts'
import type { World } from '../world.ts'
import type { Keyframe } from '../animation.ts'
import type { CameraPose, Point3 } from './projection.ts'
import type { CameraRig } from './rig.ts'

/** @brief 可以改写的镜头请求。未给出的属性沿用发起时的状态。 */
export interface CameraMove {
  camera: CameraRig
  id: string
  to: Partial<CameraPose>
  duration: number
  ease: NonNullable<Keyframe[2]>
}

/** @brief 镜头移动进度。progress 为线性时间比例，pose 为应用缓动后的基准位姿。 */
export interface CameraFrame {
  camera: CameraRig
  id: string
  pose: Readonly<CameraPose>
  progress: number
}

/** @brief 每台相机使用自己的事件目标，不受反复渲染或多视口数量影响。 */
export interface CameraEvents {
  /** @brief 当前房间已注册一台可访问的镜头。房间退出或镜头释放时撤销。 */
  'camera:bind': { world: World; view: WorldCamera }
  /** @brief 手动切换视角之前，可改写方向或取消。 */
  'camera:input': CameraInput
  /** @brief 跟随器取样前可改写目标的三维坐标，取消则这一次保持焦点。 */
  'camera:aim': { camera: CameraRig; subject: string; point: Point3 }
  /** @brief 转场开始前。可改写目标、时长或缓动，也可取消并保留已有过渡。 */
  'camera:before': CameraMove
  /** @brief 已接收一次新的相机动作。 */
  'camera:start': CameraFrame
  /** @brief 镜头经过一个实际模拟步。投影和屏幕拾取不会推进进度。 */
  'camera:step': CameraFrame
  /** @brief 镜头到位、被新请求接替或主动停止。reason 区分三种结果。 */
  'camera:end': CameraFrame & { reason: 'complete' | 'replaced' | 'cancelled' }
}
