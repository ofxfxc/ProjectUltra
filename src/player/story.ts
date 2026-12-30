import { synchronous } from '../engine/events/diagnostics.ts'
import { styles } from './styles.ts'
import { layers } from './layers.ts'
import type { DialogueTheme } from './dialogue-layout.ts'
import { advanceTime, routeActivity, type Game, type Point, type Cutscene } from '../engine/index.ts'
import { DialogueBox, type Portrait } from './dialogue.ts'
import { Inventory } from './inventory.ts'
import { sfx, type MusicScene, type Score } from './audio.ts'
import type { Ink } from './paint.ts'
import type { Skin } from './battle.ts'

/** @brief 主界面传入可选的头像绘制器与场景音乐选择规则。 */
export type Theme = Skin & {
  portrait?: Portrait
  dialogue?: DialogueTheme
  scene?: (id: string, game: Game) => Cutscene<Ink> | undefined
  /** @brief 为房间、过场或战斗阶段选择音乐。返回 undefined 时沿用默认配乐，每步只读取已经加载的资源。 */
  score?: (game: Game, fallback: MusicScene, battle?: Game['battle']) => Score | undefined
  worldMusic?: (game: Game) => 'world' | 'quiet'
}

/** @brief 地图层输入路由。菜单、演出、行走、战斗按顺序独占输入。 */
export class StoryUI {
  readonly inventory = new Inventory()
  readonly box = new DialogueBox()
  private stride = 0
  private fade = 0
  private actorTime = 0
  private skin: Theme
  private c: Ink
  private pointer?: Point
  private scene?: Cutscene<Ink>
  private played = false
  private brokenFrame = false

  /** @brief 演出占用输入时，菜单与角色移动都暂停。 */
  get playing() {
    return !!this.scene
  }

  private prepare(game: Game) {
    const id = game.world.dialogue?.scene
    if (!id || this.played) return
    this.played = true
    if (game.events.emit('scene:start', { world: game.world, id }, id).cancelled) return
    try {
      this.brokenFrame = false
      const { create } = styles.scene.resolve(
        game.events,
        { create: this.skin.scene?.bind(this.skin) },
        { id, game },
      )
      this.scene = create?.(id, game)
      synchronous(this.scene)
      synchronous(this.scene?.update(0))
    } catch (error) {
      this.scene = undefined
      game.diagnostics.fault('scene', 'start', error, id)
    }
    if (!this.scene) game.events.emit('scene:end', { world: game.world, id, skipped: true }, id)
  }

  /** @brief 共享播放器的绘图上下文。 */
  constructor(c: Ink, skin: Theme) {
    this.c = c
    this.skin = skin
  }

  /** @brief 读档与重置后丢弃旧菜单、字素和过渡动画。 */
  reset() {
    this.scene = undefined
    this.played = false
    this.inventory.reset()
    this.box.reset()
    this.pointer = undefined
    this.stride = this.fade = 0
  }

  /** @brief 将一次触摸定位到菜单项或当前对白选项。 */
  touch(game: Game, p: Point) {
    if (this.scene) return false
    if (this.inventory.active || game.shop) {
      this.pointer = p
      return true
    }
    const d = game.world.dialogue
    if (!d) return game.world.tap(p)
    this.box.layout(this.c, d, this.skin.portrait, this.skin.dialogue, game)
    const target = this.box.pickTarget(p.x, p.y)
    // 点到选项外的空白只吞掉这次触摸。快进台词和键盘确认仍由输入层处理。
    if (target === undefined) return this.box.complete && d.choices.length > 0
    game.world.selectChoice(target.index)
    if (target.action !== 'choice') {
      sfx('move')
      return true
    }
    return false
  }

  /** @brief 推进剧情并从状态变化产生事件音。 */
  step(
    game: Game,
    dt: number,
    held: ReadonlySet<string>,
    pressed: ReadonlySet<string>,
    pointer?: Point,
  ) {
    if (routeActivity(game.events, dt, held, pressed, pointer)) return
    const w = game.world
    this.fade = Math.max(0, this.fade - dt)
    this.actorTime += dt
    this.prepare(game)
    if (this.scene) {
      const id = w.dialogue?.scene
      let skipped = this.brokenFrame || pressed.has('back') || pressed.has('ok')
      advanceTime(game.events, dt, 'scene')
      try {
        synchronous(skipped ? this.scene.skip() : this.scene.update(dt))
      } catch (error) {
        skipped = true
        game.diagnostics.fault('scene', 'step', error, id)
      }
      if (skipped || this.scene.done) {
        this.scene = undefined
        if (id) game.events.emit('scene:end', { world: w, id, skipped }, id)
      }
      return
    }
    const tap = this.pointer
    this.pointer = undefined
    if (this.inventory.handle(game, pressed, tap)) {
      advanceTime(game.events, dt, 'inventory')
      this.prepare(game)
      return
    }
    const serial = w.lineRevision
    const line = w.dialogue
    if (line) {
      this.box.layout(this.c, line, this.skin.portrait, this.skin.dialogue, game)
      if (this.box.advance(dt, pressed, held)) return advanceTime(game.events, dt, 'dialogue')
    }
    const room = w.room.id,
      battle = game.battle
    const gold = game.gold
    if (battle?.stage === 'lost' && !pressed.has('back')) {
      if (pressed.has('ok') || pressed.has('menu')) {
        advanceTime(game.events, dt, 'result')
        if (!game.retry(pressed.has('menu'))) sfx('error')
        else this.fade = 0.18
        return
      }
    }
    const action = battle?.stage === 'lost' && pressed.has('back') ? new Set(['ok']) : pressed
    game.step(dt, held, action, pointer)
    if (line && w.lineRevision !== serial) {
      this.played = false
      this.box.reset()
      if (pressed.has('ok')) sfx('ok')
    }
    if (!battle && game.battle) {
      this.fade = 0.35
      sfx('encounter')
    }
    if (battle && !game.battle) this.fade = 0.25
    if (room !== w.room.id) {
      this.fade = 0.25
      sfx('door')
    }
    if (line && w.dialogue && w.dialogue.selected !== line.selected) sfx('move')
    if (gold < game.gold) sfx('chest')
    if (!line && w.dialogue) sfx('ok')
    this.prepare(game)
    if (!game.battle && !w.dialogue && !game.shop && w.hero.walk >= 0) {
      this.stride -= dt
      if (this.stride <= 0) {
        sfx('step')
        this.stride = held.has('back') ? 0.17 : 0.27
      }
    } else this.stride = 0
  }

  /** @brief 叠加对话、背包和场景过渡。 */
  draw(g: Game) {
    const c = this.c
    const view = { c, game: g, time: this.actorTime }
    if (this.scene) {
      if (this.brokenFrame) return
      c.save()
      try {
        layers.scene.draw(g.events, view, () => synchronous(this.scene?.draw(c)))
      } catch (error) {
        this.brokenFrame = true
        g.diagnostics.fault('scene', 'draw', error, g.world.dialogue?.scene)
      } finally {
        c.restore()
      }
      return
    }
    if (!g.battle) {
      const line = g.world.dialogue
      if (line) {
        this.box.layout(c, line, this.skin.portrait, this.skin.dialogue, g)
        layers.dialogue.draw(g.events, { ...view, line }, () =>
          this.box.draw(c, line, this.actorTime, this.skin.portrait),
        )
      }
      if (this.inventory.active)
        layers.inventory.draw(g.events, view, () => this.inventory.draw(c, g, this.skin, this.actorTime))
    }
    if (this.fade > 0) {
      c.fillStyle = '#000'
      for (let y = 0; y < 432; y += 12) {
        const w = Math.floor(Math.min(1, this.fade * 4) * 768)
        c.fillRect(y % 24 ? 0 : 768 - w, y, w, 12)
      }
    }
  }
}
