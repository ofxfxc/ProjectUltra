import {
  routeActivity,
  advanceTime,
  practiceCount,
  practiceTop,
  practiceName,
  type Arena,
  type Point,
  type Encounter,
  type WaveRun,
} from '../engine/index.ts'
import { drawInputs } from './arena/inputs.ts'
import { drawArena, type ArenaView } from './arena/view.ts'
import { soulHint } from './arena/abilities.ts'
import { grid, text, type Ink } from './paint.ts'
import { sfx } from './audio.ts'
import { synchronous } from '../engine/events/diagnostics.ts'

/** @brief 单独运行遭遇的每一种弹幕。不消耗剧情背包和队伍生命。 */
export class Practice {
  index = 0
  arena: Arena
  run?: WaveRun
  hits = 0
  private readonly example: () => Encounter
  private battle: Encounter
  private backTime?: number

  /** @brief 暂停或切模式时取消短按计时。 */
  cancelInput() {
    this.backTime = undefined
  }

  /** @brief 复用遭遇定义，首波立即开始。 */
  constructor(example: () => Encounter) {
    this.example = example
    this.battle = example()
    try {
      this.arena = this.create(this.battle, this.index)
    } catch (error) {
      this.battle.dispose()
      throw error
    }
  }

  /** @brief 释放训练使用的独立战斗和插件。 */
  dispose() {
    this.battle.dispose()
  }

  private create(battle: Encounter, index: number) {
    return battle.rehearse(index)
  }

  /** @brief 切换为显式录制或回放，使用该次试跑独立的战斗状态与时钟。 */
  attach(run: WaveRun) {
    if (!this.run) this.arena.scope.dispose()
    this.run = run
    this.index = run.wave
    this.hits = run.hits
    this.arena = run.arena
    this.cancelInput()
  }

  /** @brief 选择波次，支持前后循环。 */
  cycle(dir: number) {
    const n = practiceCount(this.battle.spec)
    if (!Number.isSafeInteger(dir)) throw RangeError('无效的练习波次')
    const next = this.example()
    const index = (this.index + n + (dir % n)) % n
    let arena: Arena
    try {
      arena = this.create(next, index)
    } catch (error) {
      if (next !== this.battle) next.dispose()
      throw error
    }
    if (!this.run) this.arena.scope.dispose()
    if (next !== this.battle) this.battle.dispose()
    this.cancelInput()
    this.run = undefined
    this.hits = 0
    this.battle = next
    this.index = index
    this.arena = arena
    sfx('ok')
  }

  /** @brief 普通训练可确认重试和换波。绑定录制时只允许宿主显式切换，避免丢失输入。 */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    if (
      !this.run &&
      routeActivity(
        this.battle.events,
        dt,
        held,
        pressed,
        pointer && { x: pointer.x, y: pointer.y + practiceTop },
      )
    )
      return
    if (!this.run && (pressed.has('next') || pressed.has('previous'))) {
      this.cycle(pressed.has('previous') ? -1 : 1)
      return
    }
    if (!this.run && pressed.has('back')) this.backTime = 0
    if (this.backTime !== undefined) {
      if (held.has('back')) this.backTime += dt
      else {
        const tap = this.backTime < 0.21
        this.backTime = undefined
        if (tap) {
          this.cycle(1)
          return
        }
      }
    }
    if (this.run?.done || !this.arena.remaining) {
      if (!this.run && pressed.has('ok')) this.cycle(0)
      return
    }
    this.hits += practiceFrame(this.arena, () => {
      if (this.run) this.run.step(held, pointer)
      else {
        advanceTime(this.battle.events, dt, 'practice')
        this.arena.update(dt, held, pointer)
      }
    })
  }

  /** @brief 渲染训练 HUD 和结束提示。 */
  draw(c: Ink, t: number, options?: ArenaView) {
    const tr = this.battle.i18n
    grid(c, this.run ? this.run.frames / 60 : t, 432)
    if (this.run) drawInputs(c, this.run, tr)
    c.save()
    c.translate(0, practiceTop)
    drawArena(c, this.arena, options)
    c.restore()
    text(
      c,
      (this.run ? '' : '◀     ') +
        tr.t('practice.wave') +
        ' ' +
        (this.index + 1) +
        ' / ' +
        practiceCount(this.battle.spec) +
        (this.run ? '' : '     ▶'),
      384,
      51,
      22,
      '#ffd366',
    )
    text(
      c,
      tr.t('practice.result', { hits: this.hits, grazes: this.arena.graze.count, tp: this.arena.tp }),
      384,
      337,
      18,
    )
    const name = practiceName(this.battle.spec, this.index)
    if (name) text(c, tr.resolve(name), 384, 21, 16, '#ead9ff', 'center', this.run ? 345 : 510)
    const hint = tr.t(soulHint(this.arena))
    text(
      c,
      (this.arena.remaining && !this.run?.done ? hint : this.run ? '' : tr.t('practice.retry')) +
        (this.run ? '' : '      ' + tr.t('practice.next')),
      384,
      388,
      17,
      '#c5bcdd',
      'center',
      724,
    )
  }
}

/**
 * @brief 在一次真实的训练步进前后取样动作和接触，播放标准音效。重绘和静默定位不调用。
 * @return 本步受击次数，不含前面各帧。
 */
export function practiceFrame(arena: Arena, step: () => void) {
  const { emitted, jumps } = arena
  const activations = arena.soul.powers.activations
  let hits = 0
  synchronous(step())
  if (arena.emitted !== emitted) sfx('shoot')
  if (arena.jumps !== jumps) sfx('jump')
  if (arena.soul.powers.activations !== activations)
    sfx(arena.mode === 'dash' ? 'attack' : arena.mode === 'shot' ? 'shoot' : 'pulse')
  for (const event of arena.contacts) {
    if (event.kind === 'bounce') sfx('jump')
    if (event.kind === 'graze') sfx('graze')
    if (event.kind === 'heal') sfx('heal')
    if (event.kind === 'perfect' || event.kind === 'parry') sfx('critical')
    if (event.kind === 'guard') sfx('defend')
    if (event.kind === 'pickup' || event.kind === 'break' || event.kind === 'purify') sfx('pulse')
    if (event.kind === 'hit') {
      hits++
      sfx('hit')
    }
  }
  return hits
}
