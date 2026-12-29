/** @file Canvas 运行器。页面控件与示例数据由调用方传入。 */
import { Game, Input, type Project, type Point, type Encounter } from '../engine/index.ts'
import { sfx, unlock, toggleAudio } from './audio.ts'
import { drawBattle, type Skin } from './battle.ts'
import { slots } from './commands.ts'
import { Practice } from './practice.ts'
import { text, type Ink } from './paint.ts'
export { Frames, type FramesOptions, type FrameSource } from './frames.ts'
export { drawBattle, type Skin } from './battle.ts'
export { drawArena } from './paint.ts'

/** @brief story 和独立测试的状态互不覆盖。 */
export type Mode = 'world' | 'battle' | 'practice'

/** @brief 实例化后调用 start 启动；组件卸载时调用 dispose。 */
export class Player {
  readonly input = new Input(unlock)
  readonly canvas: HTMLCanvasElement
  readonly skin: Skin
  readonly project: Project
  readonly encounterId: string
  game: Game
  mode: Mode = 'world'
  paused = false
  sound = true
  private ink: Ink
  private test: Encounter
  private practice: Practice
  private pointer?: Point
  private clock = 0
  private last = 0
  private lag = 0
  private request = 0
  private listeners = new AbortController()

  /**
   * @brief 创建单页运行器，默认进入地图。
   * @param canvas 画布由运行器设置为 768 × 432。
   * @param project 项目数据。
   * @param skin 自定义绘图钩子。
   * @param encounterId 可选，指定测试战斗与训练波次。
   */
  constructor(
    canvas: HTMLCanvasElement,
    project: Project,
    skin: Skin,
    encounterId = Object.keys(project.encounters)[0],
  ) {
    this.canvas = canvas
    this.skin = skin
    this.project = project
    this.encounterId = encounterId
    canvas.width = 768
    canvas.height = 432
    this.ink = canvas.getContext('2d')!
    this.ink.imageSmoothingEnabled = false
    this.game = new Game(project, sfx)
    this.test = this.game.encounter(encounterId)
    this.practice = new Practice(this.game.encounter(encounterId))
    this.bind()
  }

  /** @brief 获取当前展示的战斗，非战斗画面返回 undefined。 */
  get battle() {
    return this.mode === 'battle' ? this.test : this.mode === 'world' ? this.game.battle : undefined
  }

  /** @brief 训练波次索引，首波为零。 */
  get waveIndex() {
    return this.practice.index
  }

  /** @brief 切换模式，后台的场景暂停推进。 */
  switchMode(mode: Mode) {
    this.mode = mode
    this.pause(false)
    sfx('move')
  }

  /** @brief 仅重开当前模式，不清除本地存档。 */
  reset() {
    this.pause(false)
    if (this.mode === 'world') this.game = new Game(this.project, sfx)
    if (this.mode === 'battle') this.test = new Game(this.project, sfx).encounter(this.encounterId)
    if (this.mode === 'practice') this.practice.cycle(0)
  }

  /** @brief 设置暂停并清空尚未消费的按键。 */
  pause(value: boolean) {
    this.input.clear()
    this.pointer = undefined
    this.paused = value
  }

  private bind() {
    const { signal } = this.listeners
    const c = this.canvas
    const pos = (e: PointerEvent) => {
      const rect = c.getBoundingClientRect()
      return {
        x: ((e.clientX - rect.x) * 768) / rect.width,
        y: ((e.clientY - rect.y) * 432) / rect.height,
      }
    }
    c.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
    c.addEventListener(
      'pointerdown',
      (e) => {
        unlock()
        if (this.paused) {
          this.pause(false)
          return
        }
        if (e.button === 2) {
          this.input.tap('back')
          return
        }
        const p = pos(e)
        const b = this.battle
        if (this.mode === 'practice' && p.y < 85) {
          this.practice.cycle(p.x < 384 ? -1 : 1)
          return
        }
        if (b && b.options.length) {
          const slot = slots(b).find(
            (r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h,
          )
          if (slot) b.choose(slot.index)
          else if (p.y >= 389 || p.x < 80) this.input.tap('back')
          return
        }
        c.setPointerCapture(e.pointerId)
        this.pointer = p
        this.input.tap('ok')
      },
      { signal },
    )
    c.addEventListener(
      'pointermove',
      (e) => {
        if (c.hasPointerCapture(e.pointerId)) this.pointer = pos(e)
        else if (e.pointerType === 'mouse' && this.battle && !this.paused) {
          const p = pos(e)
          const slot = slots(this.battle).find(
            (r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h,
          )
          if (slot) {
            this.battle.cursor = slot.index
            this.battle.message = ''
          }
          c.style.cursor = slot ? 'pointer' : 'default'
        }
      },
      { signal },
    )
    c.addEventListener(
      'lostpointercapture',
      () => {
        this.pointer = undefined
      },
      { signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.pause(true)
      },
      { signal },
    )
  }

  private step(dt: number) {
    const { held, pressed } = this.input
    if (pressed.has('mute')) this.sound = toggleAudio()
    if (pressed.has('pause') || (this.paused && pressed.has('ok'))) this.pause(!this.paused)
    if (!this.paused) {
      this.clock += dt
      // 快速点按也能触发一次重力跳跃。
      const active = pressed.has('ok') || pressed.has('up') ? new Set([...held, ...pressed]) : held
      if (this.mode === 'world') this.game.step(dt, active, pressed, this.pointer)
      else if (this.mode === 'practice') {
        const p = this.pointer
        this.practice.step(dt, active, pressed, p ? { x: p.x, y: p.y - 58 } : undefined)
      } else if ((this.test.stage === 'won' || this.test.stage === 'lost') && pressed.has('ok'))
        this.reset()
      else this.test.step(dt, active, pressed, this.pointer)
    }
    this.input.endStep()
  }

  private draw() {
    const c = this.ink
    const b = this.battle
    c.save()
    if (b) drawBattle(c, b, this.clock, this.skin, this.mode === 'world')
    else if (this.mode === 'practice') this.practice.draw(c, this.clock)
    else this.skin.drawMap(c, this.game, this.clock)
    c.restore()
    if (this.paused) {
      c.fillStyle = '#060313dc'
      c.fillRect(0, 0, 768, 432)
      text(c, '已暂停', 384, 192, 30, '#ffc44a')
      text(c, '点击画面或按 P 继续', 384, 243, 17)
    }
  }

  /** @brief 使用固定逻辑步长运行；切换标签页后不追赶长时间积压的帧。 */
  start(afterDraw?: (p: Player) => void) {
    if (this.request) return
    const loop = (now: number) => {
      this.lag += Math.min(0.1, (now - (this.last || now)) * 0.001)
      this.last = now
      while (this.lag >= 1 / 60) {
        this.step(1 / 60)
        this.lag -= 1 / 60
      }
      this.draw()
      afterDraw?.(this)
      this.request = requestAnimationFrame(loop)
    }
    this.request = requestAnimationFrame(loop)
  }

  /** @brief 停止更新并移除指针和键盘监听器。 */
  dispose() {
    cancelAnimationFrame(this.request)
    this.listeners.abort()
    this.input.dispose()
  }
}
