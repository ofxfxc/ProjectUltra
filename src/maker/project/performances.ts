/** @file 把一幕剧场的交互、开关与战斗事件交给通用演出层。输入来自真实逻辑事件，场景关闭即停。 */
import type { ArtBook } from '../../author/index.ts'
import type { Encounter, GameScope, Plugin, World } from '../../engine/index.ts'
import { SpriteDirector, sfx, type ArtSignal } from '../../player/index.ts'
import { stageSignal } from './circuit.ts'
import { effectOf, switchSignal } from './motion-events.ts'
import { send, wire, channels } from './signals.ts'

/** @brief 每个标记的输出都走一次可拦截的请求。未识别的名字不调用任何默认操作。 */
function receiver(scope: GameScope, world: World, battle?: Encounter) {
  return (message: Readonly<ArtSignal>) => {
    const request = { ...message, world, battle }
    scope.request(
      'user:pier.output',
      request,
      () => {
        const action = effectOf(request.signal)
        if (!action || scope.disposed) return
        if ('sound' in action) return sfx(action.sound)
        if (!battle) send(world, action.channel, action.write)
        else {
          const agent = battle.combat.agents[0]
          if (agent) stageSignal(agent, action.channel, action.write)
        }
      },
      message.slot,
    )
  }
}

/** @brief 外部模块可用相同的输入名控制场景与指定遭遇。可选 target 仅触发一个位置。 */
function extend(scope: GameScope, director: SpriteDirector, battle?: Encounter) {
  scope.on('user:pier.input', ({ data, target }) => {
    if (!data || typeof data !== 'object' || !('input' in data) || typeof data.input !== 'string') return
    if (('battle' in data ? data.battle : undefined) !== battle) return
    director.fire(data.input, typeof target === 'string' ? [target] : undefined)
  })
}

function scene(book: ArtBook, scope: GameScope, world: World) {
  const d = new SpriteDirector(scope, book, {
    id: 'pier/room',
    phases: ['world', 'dialogue', 'scene', 'inventory'],
    output: receiver(scope, world),
  })
  extend(scope, d)
  const last = new Map(channels.map((c) => [c, world.has(wire(c))]))
  scope.on('script:after', () => {
    for (const c of channels) {
      const active = world.has(wire(c))
      if (last.get(c) === active) continue
      last.set(c, active)
      d.fire(switchSignal(c, active ? 'on' : 'off'))
    }
  })
  scope.on('npc:interact', ({ data: { npc } }) => {
    const keys = ['npc/' + npc.id, 'portrait/' + npc.id, ...(npc.tags ?? []).map((k) => 'tag/' + k)]
    if (npc.prefab) keys.push('prefab/' + npc.prefab)
    d.fire('interact', keys)
  })
  scope.on('dialogue:line', () => d.fire('talkStart'))
  scope.on('dialogue:end', () => d.fire('talkEnd'))
  scope.on('pickup:result', ({ data }) => {
    if (data.result === 'taken') d.fire('pickup')
  })
  scope.on('battle:closed', ({ data }) => {
    if (data.battle.story && data.result === 'won') d.fire('win')
  })
  return d
}

function fight(book: ArtBook, scope: GameScope, world: World, b: Encounter) {
  const d = new SpriteDirector(scope, book, {
    id: 'pier/battle',
    output: receiver(scope, world, b),
    when: (view) => 'battle' in view && view.battle === b,
  })
  extend(scope, d, b)
  scope.on('battle:step', ({ data }) => {
    if (data.battle === b) d.step(data.dt)
  })
  scope.on('menu:open', ({ data }) => {
    if (data.battle === b) d.fire('menu')
  })
  scope.on('menu:target', ({ data: { battle, current, previous } }) => {
    if (battle !== b) return
    if (
      previous?.side === 'enemy' &&
      (!current ||
        previous.side !== current.side ||
        previous.id !== current.id ||
        previous.action !== current.action ||
        previous.actor !== current.actor)
    )
      d.fire('targetExit')
    if (!current || current.side !== 'enemy') return
    if (
      current.action === previous?.action &&
      current.id === previous.id &&
      current.actor === previous.actor
    )
      return
    switch (current.action) {
      case 'spare':
        d.fire('targetSpare')
        break
      case 'attack':
        d.fire('targetAttack')
        break
      case 'act':
        d.fire('targetAct')
        break
    }
  })
  scope.on('action:cue', ({ data }) => {
    if (data.battle === b && data.moment === 'impact') d.fire(data.result.plan.command.kind)
  })
  scope.on('team:ready', ({ data }) => {
    if (data.battle === b) d.fire('ready')
  })
  scope.on('wave:start', ({ data }) => {
    if (data.battle === b) d.fire('wave')
  })
  scope.on('wave:contact', ({ data }) => {
    if (data.battle === b && data.contact.kind === 'graze') d.fire('graze')
  })
  scope.on('battle:hurt', ({ data }) => {
    if (data.battle === b) d.fire('hit')
  })
  scope.on('battle:tp', ({ data }) => {
    if (data.battle === b && data.current.total >= 100 && (data.previous?.total ?? 0) < 100)
      d.fire('full')
  })
  scope.on('battle:round', ({ data }) => {
    if (data.battle === b) d.fire('round')
  })
  d.fire('start')
}

/** @brief 不含连接的旧稿无需安装任何监听器。重新读档不会重复播放入场消息。 */
export function performances(book: ArtBook, arrival = true): Plugin {
  return {
    id: 'pier/reels',
    api: 1,
    setup(api) {
      api.forRooms(({ world, reason }, scope) => {
        const d = scene(book, scope, world)
        if (arrival && (reason === 'start' || reason === 'travel')) d.fire('arrive')
      })
      api.forBattles((battle, scope) => fight(book, scope, api.game.world, battle))
    },
  }
}
