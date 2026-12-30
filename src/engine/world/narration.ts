/** @file 负责将剧情游标变化映射为可观察、可拦截的语义事件。 */
import type { World } from '../world.ts'
import type { Reward } from '../campaign.ts'
import { synchronous } from '../events/diagnostics.ts'
import { Conversation } from './dialogue.ts'
import type { DialogueDecision } from './events.ts'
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
      before: (event, verdict) => {
        if (!events.wants('script:before')) return event
        const npc = this.script?.id
        const result = events.emit('script:before', { world, npc, event: { ...event }, verdict }, npc)
        return result.cancelled ? undefined : result.data.event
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
      const event = world.events.emit('npc:before', { world, npc, source }, npc.id)
      if (event.cancelled || scene.disposed) return false
      const script = (this.script = new Conversation(npc, progress, true))
      world.events.emit('npc:interact', { world, npc, source }, npc.id)
      script.begin()
      this.announce(script)
      return true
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
    let decision: DialogueDecision | undefined
    this.busy = true
    try {
      script.step(pressed, () => {
        const line = script.current!,
          index = script.dialogue!.selected
        const event = world.events.emit(
          'dialogue:before',
          { world, npc, line, index, choice: script.selected },
          npc,
        )
        if (!line.choices?.length) event.data.index = index
        if (event.cancelled || (event.data.index !== index && !script.select(event.data.index)))
          return false
        decision = { ...event.data, choice: script.selected }
        return true
      })
      if (decision) world.events.emit('dialogue:commit', decision, npc)
      if (decision || script.current !== before) this.announce(script)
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
