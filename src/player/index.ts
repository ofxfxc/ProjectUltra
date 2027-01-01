/** @file Canvas 运行器。页面控件与示例数据由调用方传入。 */
import { PlayerControls } from './controls/legend.ts'
export { controlEvents, type ControlChange } from './controls/panels.ts'
export { bindTouchControls, bindTouchChoice, crossDirection, stickDirection } from './controls/touch.ts'
export { paintFaceButtons } from './controls/plate.ts'
export { PlayerControls, buttonLabel, faceLabels, keyLabel } from './controls/legend.ts'
export {
  assignKey,
  assignButton,
  controlScheme,
  controlBindings,
  keyActions,
  buttonActions,
  type KeyAction,
  type ButtonAction,
  type ControlScheme,
  type FaceLabels,
  type TouchLayout,
  touchLayout,
} from './controls/settings.ts'
import { Suspensions } from './suspension.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import { drawActivity, coversScene } from './activity.ts'
export { present, drawActivity, coversScene, type ActivityView } from './activity.ts'
import { styles } from './styles.ts'
import { Extensions } from './extensions.ts'
export { targetGuide, openTargetGuide, type GuideOptions } from './guide/inspect.ts'
export { guideLayout, guideHit, type GuideLayout, type GuideRow } from './guide/plan.ts'
export { paintGuide, type GuideView } from './guide/paint.ts'
export { targetGuideCard, type GuideEntry, type GuideCard } from './guide/contents.ts'
export { storefront, shopkeepers } from './store/front.ts'
export { paintStore } from './store/view.ts'
export { nightCounter } from './store/counter.ts'
export { storeLayout, storeHit } from './store/layout.ts'
export { storeRows } from './store/pages.ts'
export type {
  StoreRules,
  StoreTopic,
  StoreRecipe,
  StoreRow,
  StoreActions,
  StorefrontOptions,
  StoreView,
  StoreLayout,
} from './store/model.ts'
export { storageBox, type StorageOptions } from './storage/box.ts'
export {
  storageLayout,
  storageHit,
  type StorageColumn,
  type StorageRow,
  type StorageTrack,
  type StorageLayout,
  type StoragePage,
} from './storage/layout.ts'
export { type StorageRules } from './storage/contents.ts'
export { paintStorage } from './storage/view.ts'
export { savePoint, type SavePointOptions } from './save/point.ts'
export { saveLayout, saveHit, type SavePage, type SaveLayout } from './save/layout.ts'
export { paintSavePoint } from './save/view.ts'
export {
  visualEffects,
  useVisuals,
  visualModes,
  type VisualArea,
  type VisualMode,
  type VisualEffects,
  type VisualPreferences,
} from './visuals.ts'
export { StoryProfile, type ProfileOptions, type SoundLevels } from './title/profile.ts'
export { localSlots } from './storage.ts'
export {
  HostedSession,
  type HostedClient,
  type PlayDecision,
  type SessionStatus,
  type SessionHost,
} from './hosted.ts'
export { Extensions } from './extensions.ts'
import { menuHit } from './battle/hit.ts'
export { menuHit, type MenuHit } from './battle/hit.ts'
import { layers } from './layers.ts'
import { prepareSpeech, invalidateBubble } from './bubbles.ts'
export {
  balloon,
  prepareSpeech,
  invalidateBubble,
  layoutBubble,
  foeAnchor,
  type BubbleView,
  type BubbleTheme,
  type BubbleStyle,
  type BubbleLayout,
  type BubblePainter,
} from './bubbles.ts'
import { playerMessages } from './locales/index.ts'
export { fitPixels } from './pixels.ts'
export { populateLanguages } from './languages.ts'
export { playerMessages } from './locales/index.ts'
import {
  type Game,
  topActivity,
  practiceTop,
  practiceCount,
  I18n,
  Input,
  type Project,
  type Point,
  type Encounter,
  type Incident,
  type WaveRun,
} from '../engine/index.ts'
import { sfx, unlock, toggleAudio, music, pauseAudio } from './audio.ts'
import { StoryUI, type Theme } from './story.ts'
export { sceneLoop, tempo } from './sound/music.ts'
export { type Theme } from './story.ts'
export {
  sfx,
  playEffect,
  composeLoop,
  arrangeLoop,
  type SynthScore,
  type LoopOptions,
  type WriteTone,
  type Tone,
  unlock,
  music,
  setMix,
  voiceBank,
  pauseAudio,
  toggleAudio,
  disposeAudio,
  type Cue,
  type MusicScene,
  type Score,
  type AudioTrack,
  type AudioEffect,
  decodeAudio,
  setEffect,
} from './audio.ts'
import { retryAction } from './battle/retry.ts'
import { drawBattle } from './battle.ts'
import { Practice } from './practice.ts'
import { text, type Ink } from './paint.ts'
export { VoiceBank, voices, voicePCM, type Voice, type RecordedVoice } from './sound/voice.ts'
export { SpriteCache } from './cache.ts'
export { Frames, type FramesOptions, type FrameSource } from './frames.ts'
export {
  paintTarget,
  paintTargetStat,
  type TargetRow,
  type TargetView,
  type TargetStyle,
  type TargetMeter,
  type TargetStatView,
} from './battle/targets.ts'
export {
  createStoryboard,
  scenePose,
  paintSceneTrack,
  type SceneMotion,
  type SceneTrack,
  type SceneTrackView,
  type Storyboard,
  type StoryboardHost,
} from './storyboard.ts'
export {
  paintEntry,
  paintHelper,
  type ListStyle,
  type ListView,
  type HelperView,
  type ListRow,
} from './battle/entries.ts'
export { paintDescription, type DescriptionView } from './battle/description.ts'
export { paintTargetCaption, captionSpace, type TargetCaptionView } from './battle/target-caption.ts'
export {
  aimLayout,
  paintAim,
  type AimContext,
  type AimStyle,
  type AimLayout,
  type AimView,
} from './battle/aim.ts'
export { targetLayout, type TargetColumn } from './battle/target-geometry.ts'
export { paintTargetBadge, type TargetBadge, type TargetBadgeView } from './battle/badges.ts'
export { traceBoundary } from './arena/border.ts'
export { partyCards, paintPartyCard } from './battle/hud.ts'
export {
  partyCardLayout,
  type PartyCardView,
  type PartyCardStyle,
  type PartyCardContext,
  type PartyCardBand,
  type PartyCardLayout,
} from './battle/cards.ts'
export { lifeText, paintPartyLife } from './battle/life.ts'
export {
  enemyPlacement,
  enemySlots,
  partyAnchor,
  partyPlacement,
  type PartyPlacement,
  type PartyFormationContext,
  type EnemyPlacement,
  type FormationContext,
} from './battle/formation.ts'
export { paintStrike, type StrikeStyle, type StrikeContext, type StrikeView } from './battle/timing.ts'
export { BattleLookStack } from './looks/stack.ts'
export { applyBattleLook, type LookOptions, type LookContext } from './looks/bind.ts'
export { lookFields, readBattleLook, type BattleLook, type LookPart } from './looks/model.ts'
export { paintHealthNumber, type HealthNumberView } from './battle/numbers.ts'
export {
  tensionLevel,
  tensionLayout,
  tensionPoint,
  tensionRange,
  type TensionLayout,
  type TensionFlow,
} from './battle/gauge-geometry.ts'
export {
  tensionMarks,
  tensionMarkLayout,
  paintTensionMark,
  type TensionMark,
  type TensionMarkView,
} from './battle/gauge-marks.ts'
export { paintTensionLabel } from './battle/gauge-label.ts'
export {
  paintTension,
  paintTensionFill,
  type TensionPart,
  type TensionView,
  type TensionStyle,
} from './battle/gauge.ts'
export {
  drawBackdrop,
  repeats as backdropRepeats,
  blends as backdropBlends,
  type BackdropStyle,
  type BackdropView,
} from './battle/backdrop.ts'
export { drawBattle, type Skin, type PartyPose } from './battle.ts'
export { wrapProjectile, type ProjectileView } from './arena/brushes.ts'
export { practiceFrame } from './practice.ts'
export { soulHint } from './arena/abilities.ts'
export { drawArena, type ArenaView } from './arena/view.ts'

/** @brief story 和独立测试的状态互不覆盖。 */
export type Mode = 'world' | 'battle' | 'practice'

/** @brief 实例化后调用 start 启动；组件卸载时调用 dispose。 */
export class Player {
  readonly extensions = new Extensions()
  readonly input = new Input(unlock)
  readonly canvas: HTMLCanvasElement
  readonly skin: Theme
  private narrative: StoryUI
  private original?: { game: Game; story: StoryUI; time: number }
  /** @brief 当前剧情的对话、物品栏和演出控制器。 */
  get story() {
    return this.narrative
  }
  readonly i18n: I18n
  /** @brief 共享于各模式的玩家键位及界面提示，重开剧情不重置。 */
  readonly controls: PlayerControls
  readonly project: Project
  private trialId: string
  game: Game
  mode: Mode = 'world'
  private manualPause = false
  private restoreInput?: () => void
  private readonly holds = new Suspensions((held) => {
    this.lag = this.last = 0
    if (held) this.restoreInput = this.input.lock()
    else {
      this.restoreInput?.()
      this.restoreInput = undefined
    }
    this.forgetInput()
    if (!this.signal.aborted) pauseAudio(this.paused)
  })
  /** @brief 手动暂停、后台暂停与宿主占用合并后的状态。直接赋值等同于调用 pause。 */
  get paused() {
    return this.manualPause || this.holds.active
  }
  set paused(value: boolean) {
    this.pause(value)
  }

  /** @brief 当前由宿主占用时，输入、单步与恢复按钮均不能推进剧情。 */
  get suspended() {
    return this.holds.active
  }
  /** @brief 按请求顺序列出占用来源。同名来源分别归还。 */
  get suspensions(): readonly string[] {
    return this.holds.owners
  }
  /**
   * @brief 外部窗口、平台或扩展可独立暂停播放器。已开始的逻辑帧执行完毕，后续帧不补跑。
   * @param owner 供调试的来源名，不写入存档。勿使用账号等个人数据。
   * @param until 可选的取消信号。例如关闭弹窗的 AbortController.signal。
   * @return 归还此次占用的函数。可交给插件的 scope.own 自动归还。
   */
  suspend(owner: string, until?: AbortSignal): () => void {
    return this.holds.acquire(owner, until)
  }
  /** @brief 暂停时是否盖住画面。逐帧检查时可设为 false。 */
  pauseOverlay = true
  private rate = 1
  private ticks = 0
  private stopAfterTick = false
  /** @brief 已执行的逻辑帧总数，不包括暂停帧。 */
  get frames() {
    return this.ticks
  }
  /** @brief 调整每秒运行的逻辑帧数，不改变单帧碰撞步长。 */
  get speed() {
    return this.rate
  }
  set speed(value: number) {
    if (!Number.isFinite(value) || value < 0.125 || value > 4)
      throw new RangeError('播放速度须在 1/8 到 4 倍之间')
    this.rate = value
    this.lag = 0
  }
  sound = true
  private ink: Ink
  private test: Encounter
  private practice: Practice
  private pointer?: Point
  private pendingPoint?: Point
  private pointerId?: number
  private clocks: Record<Mode, number> = { world: 0, battle: 0, practice: 0 }
  /** @brief 当前显示实例的临时活动。回放使用单独的确定性输入。 */
  get activity() {
    return topActivity(this.battle?.events ?? this.arena?.events ?? this.game.events)
  }
  /** @brief 当前接收输入的界面。临时活动优先于战斗，分镜优先于对白。读取时不会生成选项。 */
  get stage() {
    if (this.activity) return 'activity'
    return (
      this.battle?.stage ??
      (this.mode === 'practice'
        ? 'practice'
        : this.story.playing
          ? 'scene'
          : (this.story.inventory.active ?? (this.game.world.speaking ? 'dialogue' : 'map')))
    )
  }
  private get clock() {
    return this.clocks[this.mode]
  }
  private last = 0
  private lag = 0
  private request?: number
  private halted?: Readonly<Incident>
  /** @brief 当前运行循环暂停的异常。恢复播放或单步调试会重试，历史记录仍留在相应实例的诊断中。 */
  get failure() {
    return this.halted
  }
  private listeners = new AbortController()
  /** @brief 播放器卸载时通知工作台和宿主释放各自拥有的内容。 */
  get signal(): AbortSignal {
    return this.listeners.signal
  }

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
    skin: Theme,
    encounterId = Object.keys(project.encounters)[0],
  ) {
    this.canvas = canvas
    this.skin = skin
    this.project = project
    this.trialId = encounterId
    canvas.width = 768
    canvas.height = 432
    this.ink = canvas.getContext('2d')!
    this.ink.imageSmoothingEnabled = false
    this.narrative = new StoryUI(this.ink, skin)
    if (typeof document !== 'undefined')
      document.fonts?.addEventListener(
        'loadingdone',
        () => {
          invalidateBubble(this.ink)
          this.story.box.invalidate()
          this.original?.story.box.invalidate()
        },
        { signal: this.listeners.signal },
      )
    this.i18n = new I18n(project.locale, playerMessages, project.locales)
    this.controls = new PlayerControls(this.input, this.i18n)
    this.game = this.extensions.create(project, sfx, this.i18n, 'story')
    this.test = this.trial(encounterId)
    this.practice = new Practice(() => this.trial(encounterId, true))
    this.bind()
  }

  private trial(id: string, practice = false) {
    const sandbox = this.extensions.create(this.project, sfx, this.i18n, practice ? 'practice' : 'trial')
    try {
      const battle = sandbox.encounter(id)
      battle.scope.own(() => sandbox.dispose())
      return battle
    } catch (error) {
      sandbox.dispose()
      throw error
    }
  }

  /** @brief 当前用于战斗测试的遭遇。 */
  get encounterId() {
    return this.trialId
  }

  /** @brief 以新遭遇替换独立战斗和练习，保留剧情存档。 */
  selectEncounter(id: string) {
    const b = this.trial(id)
    let practice: Practice
    try {
      practice = new Practice(() => this.trial(id, true))
    } catch (error) {
      b.dispose()
      throw error
    }
    this.practice.dispose()
    this.test.dispose()
    this.test = b
    this.practice = practice
    this.trialId = id
    this.pause(false)
    sfx('encounter')
  }

  /** @brief 清除瞬态 UI 后恢复进度，读档失败不会重置。 */
  restore(data: unknown) {
    if (!this.game.restore(data)) return false
    this.story.reset()
    this.pause(false)
    sfx('save')
    return true
  }

  /** @brief 获取当前展示的战斗，非战斗画面返回 undefined。 */
  get battle() {
    return this.mode === 'battle' ? this.test : this.mode === 'world' ? this.game.battle : undefined
  }

  /** @brief 训练波次索引，首波为零。 */
  get waveIndex() {
    return this.practice.index
  }

  /** @brief 当前的独立训练录制或回放。切换至普通波次时清除。 */
  get waveRun() {
    return this.practice.run
  }

  /**
   * @brief 运行独立的波次录制或回放，不改写剧情进度与存档。同一遭遇可在不重置战斗的情况下反复定位。
   * @param paused 进入时是否停在给定的帧。在练习中拖动进度条时不会播放切换声。
   */
  runWave(run: WaveRun, paused = false) {
    if (run.project !== this.project) throw new RangeError('录制与游戏项目不一致')
    if (this.encounterId !== run.encounter) this.selectEncounter(run.encounter)
    this.practice.attach(run)
    this.mode = 'practice'
    this.pause(paused)
  }

  /** @brief 当前正在显示的战场。练习模式结束后保留最后一帧。 */
  get arena() {
    return this.mode === 'practice' ? this.practice.arena : this.battle?.arena
  }

  /** @brief 精确打开独立练习中的指定波次。编号从 0 开始，不推进剧情。 */
  selectWave(index: number) {
    if (
      !Number.isSafeInteger(index) ||
      index < 0 ||
      index >= practiceCount(this.project.encounters[this.trialId])
    )
      throw new RangeError('无效的训练波次')
    this.practice.cycle(index - this.waveIndex)
    this.switchMode('practice')
  }

  /** @brief 暂停并推进一帧，可选按键仅参与这一帧。 */
  stepFrame(keys: readonly string[] = []) {
    if (this.suspended || this.signal.aborted) return
    if (!this.paused) this.pause(true)
    for (const key of keys) if (!['pause', 'mute'].includes(key)) this.input.tap(key)
    this.halted = undefined
    this.guard('step', () => this.step(1 / 60, true))
    if (!this.paused) this.pause(true)
    this.guard('draw', () => this.draw())
  }

  /** @brief 正在地图试跑时，宿主应禁用覆盖正式存档的操作。 */
  get testing() {
    return !!this.original
  }

  /**
   * @brief 按当前剧情资源创建临时副本，进入指定房间的出生点。重复跳转沿用试跑进度。
   * @details 正式剧情的战斗、对话光标和动画都留在原对象，不从存档重建。
   */
  playtest(id: string) {
    const room = this.project.rooms.find((r) => r.id === id)
    if (!room) return false
    const data = this.game.save()
    const g = this.extensions.create(this.project, sfx, this.i18n, 'playtest')
    data.world = { ...g.world.save(), flags: data.world.flags, variables: data.world.variables }
    if (!g.restore(data) || !g.world.travel(id)) {
      g.dispose()
      return false
    }
    if (this.original) this.game.dispose()
    this.original ??= { game: this.game, story: this.story, time: this.clocks.world }
    this.narrative = new StoryUI(this.ink, this.skin)
    this.game = g
    this.clocks.world = 0
    this.switchMode('world')
    return true
  }

  /** @brief 丢弃试跑副本并继续原剧情。没有试跑时不影响当前模式。 */
  endPlaytest() {
    if (!this.original) return false
    this.game.dispose()
    this.game = this.original.game
    this.narrative = this.original.story
    this.clocks.world = this.original.time
    this.original = undefined
    this.switchMode('world')
    return true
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
    if (this.mode === 'world') {
      this.game.dispose()
      this.game = this.extensions.create(
        this.project,
        sfx,
        this.i18n,
        this.testing ? 'playtest' : 'story',
      )
      this.story.reset()
    }
    if (this.mode === 'battle') {
      this.test.dispose()
      this.test = this.trial(this.encounterId)
    }
    if (this.mode === 'practice') this.practice.cycle(0)
  }

  /** @brief 在事件回调中请求断点。完整处理本逻辑帧的输入和结算后、下一帧开始前暂停。 */
  pauseAfterFrame() {
    if (!this.paused) this.stopAfterTick = true
  }
  private forgetInput() {
    this.input.clear()
    const id = this.pointerId
    if (id !== undefined && this.canvas.hasPointerCapture?.(id)) this.canvas.releasePointerCapture(id)
    this.pointer = undefined
    this.pointerId = undefined
    this.pendingPoint = undefined
    this.practice.cancelInput()
  }

  /** @brief 设置手动暂停并清空按键。显式恢复撤销未到达的断点，保留其他宿主持有的暂停。 */
  pause(value: boolean) {
    this.stopAfterTick = false
    this.forgetInput()
    this.manualPause = value
    if (!value) this.halted = undefined
    pauseAudio(this.paused)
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
        if (this.suspended) return
        if (e.pointerType === 'touch' || e.pointerType === 'pen') this.input.useDevice('touch')
        unlock()
        if (this.paused) {
          if (this.pauseOverlay || this.halted) this.pause(false)
          return
        }
        if (e.button === 2) {
          this.input.tap('back')
          return
        }
        const p = pos(e)
        const b = this.battle
        if (this.activity) {
          if (this.pointerId !== undefined) return
          c.setPointerCapture(e.pointerId)
          this.pointerId = e.pointerId
          this.pointer = this.pendingPoint = p
          this.input.set('canvas', 'ok')
          return
        }
        if (this.mode === 'world' && !b && this.story.touch(this.game, p)) return
        if (this.mode === 'practice' && p.y < 85 && !this.practice.run) {
          this.practice.cycle(p.x < 384 ? -1 : 1)
          return
        }
        if (this.mode === 'world' && b?.stage === 'lost') {
          const action = retryAction(b, p)
          if (action) this.input.tap(action)
          return
        }
        if (b && b.options.length) {
          const slot = menuHit(b, p)
          if (typeof slot === 'number') b.choose(slot)
          else if (slot === 'back' || slot === 'menu') this.input.tap(slot)
          else if (slot) b.turnPage(slot === 'previous' ? -1 : 1)
          return
        }
        if (b?.stage === 'wave' || this.mode === 'practice') {
          if (this.pointerId !== undefined) return
          c.setPointerCapture(e.pointerId)
          this.pointerId = e.pointerId
          this.pointer = p
          this.input.set('canvas', 'ok')
        } else this.input.tap('ok')
      },
      { signal },
    )
    c.addEventListener(
      'pointermove',
      (e) => {
        if (this.suspended) return
        if (this.pointerId === e.pointerId && c.hasPointerCapture(e.pointerId)) this.pointer = pos(e)
        else if (e.pointerType === 'mouse' && this.battle && !this.paused && !this.activity) {
          const p = pos(e)
          const slot = menuHit(this.battle, p)
          if (typeof slot === 'number') {
            this.battle.focus(slot)
            this.battle.message = ''
          }
          c.style.cursor = slot !== undefined ? 'pointer' : 'default'
        }
      },
      { signal },
    )
    c.addEventListener(
      'lostpointercapture',
      (e) => {
        if (this.pointerId !== e.pointerId) return
        this.pointer = undefined
        this.pointerId = undefined
        this.input.set('canvas')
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

  private step(dt: number, once = false) {
    const stage = this.battle?.stage
    const navigating =
      stage === 'command' ||
      stage === 'detail' ||
      stage === 'branch' ||
      stage === 'target' ||
      (this.mode === 'world' &&
        !stage &&
        !!(this.story.inventory.active || this.game.shop || this.game.world.dialogue?.choices.length))
    this.input.poll(dt, navigating && !this.paused)
    this.controls.refresh()
    const { held, pressed } = this.input
    if (pressed.has('mute')) this.sound = toggleAudio()
    if (
      !once &&
      (pressed.has('pause') || (this.paused && (this.pauseOverlay || this.halted) && pressed.has('ok')))
    )
      this.pause(!this.paused)
    if (!this.paused || once) {
      this.ticks++
      this.clocks[this.mode] += dt
      // 两帧之间的方向轻点也要传给向左、向右、向上翻转的重力。
      const active =
        pressed.size &&
        (pressed.has('ok') ||
          pressed.has('up') ||
          pressed.has('left') ||
          pressed.has('right') ||
          pressed.has('down'))
          ? new Set([...held, ...pressed])
          : held
      const pointer = this.pointer ?? this.pendingPoint
      this.pendingPoint = undefined
      const speech = this.battle
      if (speech?.stage === 'speech') prepareSpeech(this.ink, speech, this.skin.bubbles)
      if (this.mode === 'world') this.story.step(this.game, dt, active, pressed, pointer)
      else if (this.mode === 'practice') {
        const p = pointer
        this.practice.step(dt, active, pressed, p ? { x: p.x, y: p.y - practiceTop } : undefined)
      } else if (!this.activity && this.test.finished && pressed.has('ok')) this.reset()
      else this.test.step(dt, active, pressed, pointer)
    }
    this.input.endStep()
    if (this.stopAfterTick) this.pause(true)
    if (this.paused) return
    const b = this.battle
    const score = b
      ? b.finished
        ? 'quiet'
        : b.spec.boss
          ? 'boss'
          : 'battle'
      : this.mode === 'practice'
        ? 'battle'
        : this.game.shop
          ? 'quiet'
          : 'world'
    try {
      const track = score === 'world' ? (this.skin.worldMusic?.(this.game) ?? score) : score
      synchronous(track)
      const selected = this.skin.score?.(this.game, track, b) ?? track
      synchronous(selected)
      music(
        styles.score.resolve(this.bus, { track: selected }, { game: this.game, battle: b, scene: score })
          .track,
      )
    } catch (error) {
      this.bus.diagnostics.fault('audio', 'score', error, b?.id ?? this.game.world.room.id)
      music(score)
    }
  }

  private get bus() {
    return this.battle?.events ?? this.arena?.events ?? this.game.events
  }

  /** @brief 宿主帧的最后一道边界。不推测坏脚本已改过哪些字段，保留现场以供检查。 */
  private guard(site: 'step' | 'draw' | 'afterDraw', work: () => void) {
    try {
      synchronous(work())
    } catch (error) {
      if (this.listeners.signal.aborted) return
      const bus = this.bus
      this.halted = bus.diagnostics.fault('frame', site, error, this.mode, bus.current)
      this.pause(true)
      this.lag = 0
      if (site !== 'step') {
        // 清理第三方代码遗留的裁剪区、变换矩阵或没有配对的 save()。
        this.canvas.width = 768
        this.ink.imageSmoothingEnabled = false
      }
    }
  }

  /** @brief 立即重绘当前状态，不推进逻辑帧、不读取按键。可在调用 start 前绘制静态预览。 */
  draw() {
    this.controls.refresh()
    const c = this.ink
    if (this.halted) {
      c.fillStyle = '#090817'
      c.fillRect(0, 0, 768, 432)
      text(c, this.i18n.t('pause.fault'), 384, 145, 28, '#ffca65')
      text(c, this.halted.owner + ' / ' + this.halted.site, 384, 192, 17, '#bfaeff')
      text(c, this.halted.message.split('\n')[0], 384, 224, 18, '#fbf5ff', 'center', 670)
      text(c, this.i18n.t('pause.retry'), 384, 297, 17)
      return
    }
    const b = this.battle
    const covered = coversScene(this.bus)
    c.save()
    try {
      if (covered) {
        c.fillStyle = '#05040a'
        c.fillRect(0, 0, 768, 432)
      } else if (b) drawBattle(c, b, this.clock, this.skin, this.mode === 'world')
      else if (this.mode === 'practice') this.practice.draw(c, this.clock, this.skin.arena)
      else {
        const game = this.game,
          time = this.clock
        const view = { c, game, time }
        layers.world.draw(game.events, view, () => {
          layers.map.draw(game.events, view, () => this.skin.drawMap(c, game, time))
          this.story.draw(game)
        })
      }
      if (!covered && b && this.mode === 'world') this.story.draw(this.game)
    } finally {
      c.restore()
    }
    drawActivity(c, this.bus)
    if (this.paused && this.pauseOverlay) {
      c.fillStyle = '#060313dc'
      c.fillRect(0, 0, 768, 432)
      text(c, this.i18n.t('pause.title'), 384, 192, 30, '#ffc44a')
      text(c, this.i18n.t(this.suspended ? 'pause.held' : 'pause.help'), 384, 243, 17)
    }
  }

  /** @brief 使用固定逻辑步长运行；切换标签页后不追赶长时间积压的帧。 */
  start(afterDraw?: (p: Player) => void) {
    if (this.request !== undefined || this.listeners.signal.aborted) return
    const step = () => this.step(1 / 60)
    const draw = () => this.draw()
    const inspect = () => afterDraw?.(this)
    const loop = (now: number) => {
      this.lag += Math.min(0.1, (now - (this.last || now)) * 0.001) * (this.paused ? 1 : this.rate)
      this.last = now
      if (this.suspended) this.lag = 0
      while (this.lag >= 1 / 60 && !this.suspended) {
        this.lag -= 1 / 60
        this.guard('step', step)
      }
      if (!this.listeners.signal.aborted) this.guard('draw', draw)
      if (afterDraw && !this.listeners.signal.aborted && this.halted?.site !== 'afterDraw')
        this.guard('afterDraw', inspect)
      // 宿主可以在 afterDraw 中卸载页面或切换到另一份预览。
      if (!this.listeners.signal.aborted) this.request = requestAnimationFrame(loop)
    }
    this.request = requestAnimationFrame(loop)
  }

  /** @brief 停止更新并移除指针和键盘监听器。 */
  dispose() {
    if (this.listeners.signal.aborted) return
    if (this.request !== undefined) cancelAnimationFrame(this.request)
    this.listeners.abort()
    this.holds.dispose()
    this.controls.dispose()
    this.input.dispose()
    this.game.dispose()
    this.original?.game.dispose()
    this.test.dispose()
    this.practice.dispose()
    this.extensions.dispose()
    music('off')
    pauseAudio(false)
  }
}
export {
  actorMarkBox,
  paintActorMark,
  actorIcons,
  type ActorMark,
  type ActorIcon,
  type ActorMarkView,
} from './effects/marks.ts'
export { localMatrix, actorBounds, type LocalPose, type FieldEffects } from './effects/local-pose.ts'
export { styles, StyleLayer, type DepthStyle, type DepthContext, type WalkerContext } from './styles.ts'
export { drawFieldGeometry, drawMenuGeometry } from './geometry.ts'
export { PixelFrames } from './space/frames.ts'
export { PixelModel, type PixelGeometry, type ModelGeometry, type ModelOptions } from './space/model.ts'
export {
  viewSwitch,
  drawViewSwitch,
  paintViewSwitch,
  switchHit,
  type ViewSwitchPanel,
  type ViewSwitchContext,
  type ViewSwitchStyle,
  type ViewSwitch,
} from './space/switch.ts'
export type { BoxSkin, FaceMaterial } from './space/material.ts'
export { PixelStage, type PixelHit, type FaceColors } from './space/stage.ts'
export type { Surface, SurfaceStyle } from './space/surface.ts'
export { pixelTexture, bakePixels, type PixelTexture, type BillboardOptions } from './space/billboard.ts'
export { drawTiles } from './tiles.ts'
export { drawSprite, loadSprite, type SpriteOptions } from './sheet.ts'
export { heartShield, type SoulPainter } from './arena/heart.ts'
export type { ContactPainter } from './arena/contacts.ts'
export { fallbackFonts, fitLabel, label, type Typeface } from './typography.ts'

export { DialogueBox, type Portrait } from './dialogue.ts'
export {
  layoutDialogue,
  type DialogueLayout,
  type DialogueStyle,
  type DialogueTheme,
  type DialoguePanel,
  type ChoiceArea,
} from './dialogue-layout.ts'
export {
  PaintLayer,
  layers,
  type Painter,
  type BattleView,
  type BoardView,
  type WorldView,
  type ProjectedView,
  type ReliefView,
  type SpriteView,
} from './layers.ts'
export { actionPose, type ActionPose } from './effects/windup.ts'
export { drawParticles, type ParticlePainter } from './effects/particles.ts'
export { pluginKit, readPlugin, type PluginKit, type PluginModule } from './plugin-file.ts'
export { pluginTag, readPluginSource, startPacked, type PluginSource } from './plugin-pack.ts'

export {
  inventoryCards,
  paintInventoryCard,
  type InventoryCard,
  type InventoryCardStyle,
  type InventoryCardContext,
  type InventoryCardView,
} from './inventory-cards.ts'
export {
  prepareSprite,
  sampleSprite,
  sampleSpriteFrame,
  spriteBounds,
  spriteCues,
  drawAsset,
  drawAssetRegion,
  type AssetStyle,
  type SpriteRequest,
  type SpriteSample,
} from './sprite-art.ts'
export { spriteInkBounds } from './sprite-bounds.ts'
export { costumeFrame, walkingPoses, enemyPoses, spriteCostume, type Costume } from './costume.ts'
export {
  artStyle,
  applyArt,
  costumeBounds,
  npcCostume,
  lookupArt,
  type ArtMatch,
  type CostumeView,
  type CostumeOptions,
} from './wardrobe.ts'
export { watchUnitCues, type UnitCue, type UnitAction } from './battle/unit-cues.ts'
export { battleSlots, fireBattleArt, type BattleRelation } from './battle/relations.ts'
export { SpriteDirector, type DirectorOptions, type ArtSignal } from './director.ts'
export { bindSpriteTrack, type SpriteTrackOptions, type SpriteAxis } from './sprite-track.ts'

export {
  bindAttachment,
  type Attachment,
  type AttachmentLayer,
  type AttachmentPose,
  type AttachmentView,
} from './attachment.ts'
export { titlePages } from './title/pages.ts'
export {
  titleLayout,
  titleHit,
  titleSides,
  titleRows,
  titleCapacity,
  type TitleStyle,
  type TitleContext,
  type TitleLayout,
  type TitleView,
  type TitleRow,
  type TitleRowView,
} from './title/layout.ts'
export { titleScreen, titlePanel, titlePreview, type TitleOptions } from './title/screen.ts'
export { paintTitle } from './title/view.ts'
export { titleSky } from './title/sky.ts'
