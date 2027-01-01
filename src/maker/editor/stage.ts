/** @file 所有预览都由 Player 绘制。静帧不运行 requestAnimationFrame，试玩不写剧情存档。 */
import { challenge } from '../project/lineups.ts'
import { Trials } from './trial.ts'
import { WaveRun, type WaveTape } from '../../engine/index.ts'
import { Player, unlock, pauseAudio, bindTouchChoice, bindTouchControls } from '../../player/index.ts'
import { createTheme } from '../../kit/index.ts'
import { floorScene } from './floor-scene.ts'
import { drawMap } from '../project/map.ts'
import { makeGame } from '../project/game.ts'
import { district, districts } from '../project/atlas.ts'
import { homeId } from '../project/route.ts'
import type { Target } from '../project/placement.ts'
import type { Board } from './board.ts'
import { drawBoard } from './handles.ts'
import { drawPaths } from './paths.ts'
import type { Draft } from '../project/draft.ts'
import { castSample, showAct } from './act-sample.ts'
import { LookSample } from './sample.ts'
import { motion } from '../../player/effects/motion.ts'
import { demonstration } from '../example.ts'

export type Pane = 'story' | 'map' | 'battle' | 'waves' | 'look'
export type Line = 'hello' | 'safe' | 'quiet'
export type Mode = Exclude<Pane, 'look'> | 'world' | 'demo' | 'record'
export type Shot = {
  draft: Draft
  index: number
  line: Line
  target: Target
  board: Board
  sample: LookSample
}
const theme = createTheme({ drawMap })
function skin(draft: Draft, mode: Mode, target?: Target, board?: Board) {
  if (mode !== 'map') return theme
  return createTheme({
    drawMap(c, g, t) {
      drawMap(c, g, t, board?.editing, !!board)
      if (board?.editing) drawBoard(c, g, draft, board, t)
      else if (board || !district(draft, g.world.room.id)?.lens)
        drawPaths(c, g.world, district(draft, g.world.room.id)?.map ?? draft.map, target)
    },
  })
}
const none = new Set<string>(),
  back = new Set(['back'])

// 独立试听时让巡逻员休息。保留布景、物件与开关的可见状态。
function project(draft: Draft, mode: Mode, room = homeId) {
  if (mode === 'story') {
    const [id, selected] = districts(draft).find(([, r]) => r.map.guide !== false) ?? [homeId, draft]
    const isolated = { ...selected.map, behavior: 'absent' as const, guide: true }
    const story = makeGame(
      id === homeId
        ? { ...draft, map: isolated }
        : {
            ...draft,
            rooms: draft.rooms?.map((page) => (page.id === id ? { ...page, map: isolated } : page)),
          },
      { arrival: false },
    )
    return firstRoom(story, id)
  }
  const game = makeGame(draft)
  return mode === 'map' ? firstRoom(game, room) : game
}

/** @brief 调整预览出发地图时不经过虚假的离场与旅行。原稿的首张地图不受影响。 */
function firstRoom(game: ReturnType<typeof makeGame>, id: string) {
  const selected = game.rooms.find((r) => r.id === id)
  if (!selected || selected === game.rooms[0]) return game
  return { ...game, rooms: [selected, ...game.rooms.filter((r) => r !== selected)] }
}

function dialogue(p: Player, line: Line, instant: boolean) {
  if (line !== 'hello') {
    const save = p.game.save()
    const guide = p.game.world.room.npcs?.find((n) => n.id === 'guide')
    const state = challenge(guide?.lines[0]?.choices?.[0]?.encounter)
    save.world.flags.push(state.set, line === 'safe' ? state.onSpare : state.onDefeat)
    p.game.restore(save)
  }
  const post = p.game.world.npcs.find((n) => n.id === 'guide')!
  if (p.game.world.nearby?.id !== 'guide') {
    const right = post.x < 390
    p.game.world.travel(
      p.game.world.room.id,
      { x: post.x + (right ? 52 : -52), y: post.y },
      right ? 'left' : 'right',
    )
  }
  // 定向触发，身边的拾取物、门与自动机关不抢对白。即使向导被临时封在墙内也可试听。
  p.game.world.interact('guide')
  if (instant) p.story.step(p.game, 1 / 60, back, back)
}

/** @brief 管理独立播放器实例，替换图样时移除旧监听器。 */
export class Stage {
  readonly trials = new Trials()
  private readonly canvas: HTMLCanvasElement
  private readonly update: (player: Player) => void
  private readonly controls: HTMLElement
  private live?: Player
  mode?: Mode

  constructor(canvas: HTMLCanvasElement, keys: HTMLElement, update: (p: Player) => void) {
    this.canvas = canvas
    this.controls = keys
    this.update = update
  }

  /** @brief 销毁旧试跑并清除暂停状态。 */
  stop() {
    if (this.live) {
      this.live.dispose()
      this.live = undefined
    }
    this.mode = undefined
    delete this.canvas.dataset.activity
    pauseAudio(true)
    this.canvas.style.cursor = ''
  }

  /** @brief 编辑视图按当前选择定位。弹幕预览推进至选定列进入战场。 */
  still(view: Shot, pane: Pane, col: number) {
    this.stop()
    const { index, line, sample } = view
    const draft =
      pane === 'battle' && sample.action ? castSample(view.draft, sample.battle, sample.who) : view.draft
    if (pane === 'battle' && sample.transition) {
      const focus = sample.transition
      const shot = new LookSample()
      shot.battle = sample.battle
      shot.who = sample.who
      shot.part = 'target'
      shot.phase = focus.phase
      shot.remaining = focus.hp
      shot.at.target = focus.mercy
      shot.at.gauge = draft.lineups?.find((row) => row.id === shot.battle)?.tp ?? draft.tuning?.tp ?? 0
      shot.draw(this.canvas, theme, draft)
      this.canvas.dataset.state = 'edit/battle/phase/' + focus.phase
      return
    }
    if (pane === 'look') {
      const pages = view.sample.draw(this.canvas, theme, draft)
      this.canvas.dataset.state =
        'edit/look/' +
        (view.sample.showAnchors && view.sample.blockingWave >= 0 ? 'wave' : view.sample.part)
      return pages
    }
    const p = new Player(
      this.canvas,
      project(draft, pane, view.board.room),
      skin(draft, pane, view.target, view.board),
      pane === 'battle' ? view.sample.battle : undefined,
    )
    if (pane === 'map') view.board.preview(p.game)
    p.pauseOverlay = false
    if (pane === 'story') dialogue(p, line, true)
    if (pane === 'battle') {
      p.mode = 'battle'
      if (sample.action) showAct(p.battle!, draft, sample.who, sample.action)
      motion(p.battle!, -1)
    }
    if (pane === 'waves') {
      const w = draft.waves[index]
      const run = new WaveRun(p.project, 'dusk', index)
      const at =
        w.chart && !w.chart.grid
          ? Math.min(w.chart.duration / 3000, 1.35)
          : 0.36 + (col * w.beat) / 1000 + (w.mode === 'guard' ? 21 : 32) / w.speed
      while (!run.done && run.arena.time < at) run.step(none)
      p.runWave(run, true)
    }
    const page = district(draft, view.board.room) ?? draft
    if (pane === 'map' && view.board.floor.editing && page.map.ground)
      floorScene(this.canvas, p.game, draft, view.board.floor, page)
    else p.draw()
    p.dispose()
    this.canvas.dataset.state = 'edit/' + pane
  }

  /** @brief 以同一份剧本从开场、当前对白、战斗或指定波次起跑。 */
  play({ draft, index, line, board, sample }: Shot, mode: Mode, resume = false, recording?: WaveTape) {
    this.stop()
    if (mode === 'record' && !recording) return false
    const fieldTest = mode === 'map' && (board.editing || board.floor.editing)
    const p = new Player(
      this.canvas,
      project(draft, mode, board.room),
      fieldTest ? theme : skin(draft, mode),
      mode === 'battle' ? sample.battle : undefined,
    )
    this.mode = mode
    this.live = p
    if (mode === 'world' || mode === 'map') {
      p.extensions.forStory((game, scope) => {
        game.checkpoints.connect(this.trials.store(draft), scope)
      })
      if (fieldTest && !resume) board.preview(p.game)
      if (resume && !p.restore(p.game.checkpoints.read(0))) {
        this.stop()
        return false
      }
    }
    unlock()
    p.pause(false)
    if (mode === 'story') dialogue(p, line, false)
    if (mode === 'battle') p.switchMode('battle')
    if (mode === 'waves' || mode === 'demo' || mode === 'record') {
      p.pauseOverlay = false
      const tape = mode === 'demo' ? demonstration(p.project, index, draft.waves[index]) : recording
      const run = tape ? WaveRun.replay(p.project, tape) : new WaveRun(p.project, 'dusk', index)
      p.runWave(run)
    }
    const pad = this.controls.querySelector<HTMLElement>('[data-move-pad]')!
    const choice = this.controls.querySelector('select')!
    const buttons = this.controls.querySelectorAll<HTMLElement>('[data-key]')
    for (const button of buttons)
      button.setAttribute('aria-label', p.i18n.t('pad.' + button.dataset.key))
    choice.setAttribute('aria-label', p.i18n.t('controls.touch'))
    for (const option of choice.options) option.text = p.i18n.t('controls.' + option.value)
    bindTouchChoice(p, choice, 'ultra:maker:touch')
    const touch = bindTouchControls(p, pad, buttons)
    this.canvas.focus({ preventScroll: true })
    const next = (player: Player) => {
      touch()
      const run = player.waveRun
      if (run?.done && !player.paused) player.pause(true)
      const state =
        player.mode +
        '/' +
        (player.battle?.stage ?? (player.game.world.dialogue ? 'dialogue' : player.mode)) +
        '/' +
        player.paused
      if (this.canvas.dataset.state !== state) this.canvas.dataset.state = state
      const activity = player.activity?.id ?? ''
      if (this.canvas.dataset.activity !== activity) this.canvas.dataset.activity = activity
      this.update(player)
    }
    p.draw()
    next(p)
    p.start(next)
    return true
  }

  pause() {
    const p = this.live
    if (!p || p.waveRun?.done) return
    p.pause(!p.paused)
    this.update(p)
    this.canvas.focus({ preventScroll: true })
  }

  /** @brief 将当前录制或示范重演到准确帧，保留后半段供反复检查。 */
  seek(frame: number) {
    const p = this.live,
      tape = p?.waveRun?.tape()
    if (!p || !tape) return
    p.runWave(WaveRun.replay(p.project, tape, Math.min(frame, tape.frames)), true)
    p.draw()
    this.update(p)
  }

  step() {
    const p = this.live
    if (!p || !p.waveRun || p.waveRun.done) return
    p.stepFrame()
    this.update(p)
  }

  take() {
    const p = this.live
    if (!p?.waveRun?.takeOver()) return
    this.mode = 'waves'
    this.canvas.focus({ preventScroll: true })
    p.pause(false)
    this.update(p)
  }
}
