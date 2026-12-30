/** @file 把地图、战斗、剧情和对象模板串起来的项目插件。没有战斗界面依赖。 */
import { watch, type Encounter, type GameScope, type Plugin, type World } from '../../engine/index.ts'
import { clickReceiver, ringPhone } from './receiver.ts'

/** @brief 调查值班簿会在仁慈子菜单中增加分机号，重选时从当前计划自动推导是否已占用。 */
function extension(battle: Encounter, scope: GameScope) {
  const target = battle.combat.agents.find((a) => a.id === 'reel')
  if (!target) return
  battle.commands.patch((entries, { path }) => {
    if (!path.includes('mercy') || !target.active || target.state.mercy >= 100) return entries
    return [
      ...entries,
      {
        key: 'extension',
        text: '@relay.dial317',
        hint: '@relay.dialHint',
        disabled: battle.combat.plans.some((p) => p.command.data === 'ext-317'),
        run() {
          battle.submit({ kind: 'act', target: target.index, index: 2, data: 'ext-317' })
        },
      },
    ]
  }, scope)
}

function stationRoom(w: World, scope: GameScope) {
  if (!w.has('relay.arrived'))
    scope.on(
      'world:step',
      () => {
        if (!w.dialogue && !w.has('relay.arrived')) w.interact('arrival')
      },
      { once: true },
    )
  // 物证可能稍后才出现，也可能从存档恢复。进入视野才触发，不能隔空读出战果。
  watch(
    w,
    { id: 'lost-mail', from: 'courier', to: (s) => !!s.npc?.tags?.includes('lost-mail'), radius: 69 },
    scope,
  )
  scope.on(
    'sense:enter',
    () => {
      if (!w.has('relay.seen')) {
        w.record({ set: 'relay.seen' })
        clickReceiver()
      }
    },
    { target: 'lost-mail' },
  )
  scope.on('npc:interact', (e) => {
    if (e.target === 'exchange' || e.target === 'ledger') clickReceiver()
  })
}

/** @brief 剧情模式的一条线路。独立试战、训练与编辑关卡不会改写故事存档。 */
export const nightline: Plugin = {
  id: 'nightline',
  api: 1,
  setup(api) {
    const w = api.game.world
    api.on('room:enter', ({ data: { room } }) => {
      if (room.id === 'relay') stationRoom(w, api.fork(w.scene))
      if (room.id === 'pier' && room.npcs?.some((n) => n.id === 'hotline')) {
        const shore = api.fork(w.scene)
        watch(w, { id: 'ring', from: '$hero', to: 'hotline', radius: 103 }, shore)
        shore.on(
          'sense:enter',
          () => {
            if (!w.has('relay.final')) ringPhone(2)
          },
          { target: 'ring', cooldown: 5 },
        )
      }
    })
    api.on(
      'dialogue:end',
      () => {
        if (!w.has('relay.ring')) return
        w.record({ clear: 'relay.ring' })
        clickReceiver()
        w.travel('relay')
      },
      { target: 'hotline' },
    )
    api.forBattles((battle, scope) => {
      if (!battle.story || battle.id !== 'relay' || w.room.id !== 'relay') return
      if (w.has('relay.read')) extension(battle, scope)
      scope.on('battle:result', ({ data }) => {
        if (data.battle !== battle || data.result === 'lost') return
        const state = battle.memory.space(api.owner)
        if (data.result === 'escaped') {
          state.set('left', true)
          return
        }
        const outcomes = battle.combat.agents.map((a) => a.state.outcome ?? 'defeated')
        const artifact = outcomes.includes('frozen')
          ? 'ice'
          : outcomes.includes('defeated')
            ? 'spring'
            : 'tape'
        state.set('route', artifact)
        state.set('operators', outcomes)
        w.place({ id: 'evidence', prefab: 'trace', x: 557, y: 304, data: artifact })
      })
    })
    api.on(
      'user:nightline/mail',
      () => {
        w.place({ room: 'pier', id: 'letter', prefab: 'delivery', x: 454, y: 291 })
      },
      { target: 'courier' },
    )
  },
}
