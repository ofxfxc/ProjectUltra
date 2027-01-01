/** @file 各种浏览器外壳共用一块触控区。尺寸和主题交给宿主，游戏仅读取动作。 */
import { padDirection } from '../../engine/controls.ts'
import { bindClickFallback, type PadMapping } from '../../engine/touch.ts'
import type { Player } from '../index.ts'
import { touchLayout, type TouchLayout } from './settings.ts'

type Host = Pick<Player, 'input' | 'controls' | 'signal'>

/** @brief 十字键中间三分之一留空。手指沿角落滑过时允许斜向。 */
export function crossDirection(x: number, y: number) {
  return padDirection(Math.abs(x) < 1 / 3 ? 0 : x, Math.abs(y) < 1 / 3 ? 0 : y)
}

/**
 * @brief 以八个等宽扇区表示摇杆方向。径向回差减少手指在中心附近抖动时的误触。
 * @param x 相对中心的水平偏移，单位为摇杆底座半径。
 * @param y 相对中心的垂直偏移，正方向向下。
 * @param moving 前一次采样有移动时，回到更小的半径内才松开。
 */
export function stickDirection(x: number, y: number, moving = false) {
  if (Math.hypot(x, y) < (moving ? 0.14 : 0.22)) return {}
  const sector = Math.round((Math.atan2(y, x) * 4) / Math.PI)
  return {
    x: Math.abs(sector) <= 1 ? 'right' : Math.abs(sector) >= 3 ? 'left' : undefined,
    y: sector === 0 || Math.abs(sector) === 4 ? undefined : sector < 0 ? 'up' : 'down',
  }
}

/** @brief 一个摇杆始终只跟随第一根手指。其他手指可以继续操作独立按钮。 */
function joystick(pad: HTMLElement) {
  let finger: number | undefined
  let moving = false
  const read: PadMapping = (x, y, _box, event) => {
    if (finger === undefined && event.type === 'pointerdown') {
      finger = event.pointerId
      pad.setAttribute('data-dragging', '')
    }
    if (finger !== event.pointerId) return {}
    // 摇杆帽中心最多移动底座半径的 54%，即 CSS 盒宽的 27%。
    const scale = 27 / Math.max(0.54, Math.hypot(x, y))
    pad.style.setProperty('--stick-x', x * scale + '%')
    pad.style.setProperty('--stick-y', y * scale + '%')
    const axes = stickDirection(x, y, moving)
    moving = !!(axes.x || axes.y)
    return axes
  }
  function center(id: number) {
    if (finger !== id) return
    finger = undefined
    moving = false
    pad.removeAttribute('data-dragging')
    pad.style.removeProperty('--stick-x')
    pad.style.removeProperty('--stick-y')
  }
  return { read, center }
}

/**
 * @brief 安装十字键或摇杆及操作键。随玩家生命周期自动清理。
 * @param player 宿主的输入、玩家设置和卸载信号。
 * @param pad 标有 data-move-pad 的方向区。四个方向按钮须位于该区域内。
 * @param buttons 具有 data-key 的方向键及独立操作键。
 * @returns 在每帧更新后调用，刷新布局和按压反馈。仅在切换布局时重绑方向区。
 */
export function bindTouchControls(player: Host, pad: HTMLElement, buttons: Iterable<HTMLElement>) {
  const { input, controls, signal } = player
  const stick = joystick(pad)
  const keys = Array.from(buttons, (node) => {
    const action = node.dataset.key!
    if (!pad.contains(node)) input.bindButton(node, action)
    return { node, action }
  })
  bindClickFallback(pad, signal, (event) => {
    const target = event.target
    if (!(target instanceof Node) || target === pad) return
    const key = keys.find(({ node }) => node.contains(target))
    if (key) input.tap(key.action, 'touch')
  })
  let layout: TouchLayout | undefined
  let detach: (() => void) | undefined
  function sync() {
    if (signal.aborted) return
    if (controls.touch !== layout) {
      layout = controls.touch
      detach?.()
      pad.dataset.layout = layout
      detach =
        layout === 'joystick'
          ? input.bindPad(pad, stick.read, stick.center)
          : input.bindPad(pad, crossDirection)
    }
    for (const { node, action } of keys) {
      const down = input.held.has(action)
      if (down !== node.hasAttribute('data-held')) node.toggleAttribute('data-held', down)
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      detach?.()
      for (const { node } of keys) node.removeAttribute('data-held')
    },
    { once: true },
  )
  sync()
  return sync
}

/**
 * @brief 没有标题存档的浏览器宿主可以直接挂接原生选择器。隐私模式仍可在本局切换布局。
 * @param player 当前项目。带标题的成品使用 StoryProfile 管理偏好。
 * @param select 选项值为 dpad 和 joystick 的设置控件。
 * @param storageKey 可选的独立偏好键，编辑器试跑可跨草稿共享。
 */
export function bindTouchChoice(
  player: Host & Pick<Player, 'project'>,
  select: HTMLSelectElement,
  storageKey = 'ultra:' + player.project.id + ':touch',
) {
  const { controls, signal } = player
  const set = (choice: unknown) => {
    const touch = touchLayout(choice)
    if (controls.touch !== touch) controls.configure({ ...controls.scheme, touch })
    select.value = touch
  }
  let initial: string | null = null
  try {
    initial = localStorage.getItem(storageKey)
  } catch {
    /* 离线文件可禁用存储。 */
  }
  set(initial ?? controls.touch)
  select.addEventListener(
    'change',
    () => {
      player.input.useDevice('touch')
      set(select.value)
      try {
        localStorage.setItem(storageKey, controls.touch)
      } catch {
        /* 保留会话内设置。 */
      }
      select.blur()
    },
    { signal },
  )
}
