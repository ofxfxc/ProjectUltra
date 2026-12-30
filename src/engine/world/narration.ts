/** @file 负责将剧情游标变化映射为可观察、可拦截的语义事件。 */
import type { World } from '../world.ts'
import type { Reward } from '../campaign.ts'
import { synchronous } from '../events/diagnostics.ts'
import { Conversation } from './dialogue.ts'
import { Progress } from './progress.ts'
import type { NPC, Verdict } from './model.ts'

export class Narration {
  script?: Conversation
  serial = 0
  private busy = false
  private readonly world: World
  private readonly grant: (reward: Reward) => void
  constructor(world: World, grant: (reward: Reward) => void) {
    this.world = world
    this.grant = grant
  }

  progress(
    flags?: string[],
    variables?: Record<string, number>,
    memory = () => this.world.memory,
  ): Progress {
    const world = this.world,
      events = world.events
    const fail = (site: string, error: unknown) =>
      events.diagnostics.fault('story', site, error, this.script?.id, events.current)
    return new Progress(this.grant, flags, variables, {
      revision: () => memory().revision,
      read: (space, key) => memory().space(space).get(key),
      fault: (error) => fail('condition', error),
      submit: (event, verdict, commit) => {
        if (!events.wants('script:before')) return commit(event)
        const npc = this.script?.id
        events.request(
          'script:before',
          { world, npc, event: { ...event }, verdict },
          (action) => {
            if (action.event) commit(action.event)
          },
          npc,
        )
      },
      after: (event, verdict) => {
        const npc = this.script?.id
        const action = { world, npc, event, verdict }
        if (event.emit) events.emit(event.emit, event.data, npc)
        if (event.run) {
          try {
            synchronous(event.run(action))
          } catch (error) {
            fail('run', error)
          }
        }
        if (events.wants('script:after')) events.emit('script:after', action, npc)
      },
    })
  }

  private announce(script: Conversation) {
    const world = this.world,
      npc = script.id
    this.serial++
    const line = world.dialogue
    if (line) world.events.emit('dialogue:line', { world, npc, line }, npc)
    else if (script.shop) world.events.emit('shop:open', { world, id: script.shop }, script.shop)
    else if (!script.active) {
      this.script = undefined
      // 前一段脚本已经退出，结束回调可以安全地把发言权交给另一个对象。
      const busy = this.busy
      this.busy = false
      try {
        world.events.emit('dialogue:end', { world, npc }, npc)
      } finally {
        this.busy = busy
      }
    }
  }

  interact(npc: NPC, source: 'key' | 'contact' | 'script', progress: Progress) {
    if (this.busy || this.script?.active) return false
    const world = this.world
    this.busy = true
    try {
      const scene = world.scene
      return (
        world.events.request(
          'npc:before',
          { world, npc, source },
          () => {
            if (scene.disposed) return false
            const script = (this.script = new Conversation(npc, progress, true))
            const start = world.events.emit('npc:interact', { world, npc, source }, npc.id)
            world.events.causedBy(start.id, () => {
              script.begin()
              this.announce(script)
            })
            return true
          },
          npc.id,
        ) ?? false
      )
    } finally {
      this.busy = false
    }
  }

  focus(index: number) {
    const script = this.script
    if (!script) return false
    const before = script.dialogue?.selected
    if (!script.select(index)) return false
    if (before !== index)
      this.world.events.emit('dialogue:focus', { world: this.world, npc: script.id, index }, script.id)
    return true
  }

  step(pressed: ReadonlySet<string>) {
    const script = this.script,
      world = this.world
    if (!script?.active || this.busy) return
    const npc = script.id,
      before = script.current,
      from = script.dialogue?.selected
    this.busy = true
    try {
      if (script.prepare(pressed)) {
        const line = script.current!,
          index = script.dialogue!.selected,
          choice = script.selected
        const applied = world.events.request(
          'dialogue:before',
          { world, npc, line, index, choice },
          (request) => {
            if (this.script !== script || script.current !== line) return false
            if (line.choices?.length) {
              // 监听器可以改变可见条件。若原选项消失，不把相同序号的另一项当成玩家的决定。
              const visible = script.dialogue?.choices
              if (request.index === index && visible?.[index] !== choice) return false
              if (!script.select(request.index)) return false
            } else request.index = index
            const decision = { ...request, choice: script.selected }
            script.confirm()
            const accepted = world.events.emit('dialogue:commit', decision, npc)
            world.events.causedBy(accepted.id, () => this.announce(script))
            return true
          },
          npc,
        )
        if (applied) return
      }
      if (script.current !== before) this.announce(script)
      else {
        const index = script.dialogue?.selected
        if (index !== undefined && index !== from)
          world.events.emit('dialogue:focus', { world, npc, index }, npc)
      }
    } finally {
      this.busy = false
    }
  }

  resume(won: boolean, verdict: Verdict) {
    const script = this.script
    if (!script?.encounter) return
    script.resume(won, verdict)
    this.announce(script)
  }
  closeShop() {
    const script = this.script,
      id = script?.shop
    if (!id || !script.closeShop()) return false
    this.world.events.emit('shop:close', { world: this.world, id }, id)
    this.announce(script)
    return true
  }
}
