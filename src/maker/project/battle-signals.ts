/** @file 把真实的战斗事件投给有关的美术位置。两个同名敌人有各自的输入、时间与待发标记。 */
import type { GameScope, Encounter } from '../../engine/index.ts'
import type { ArtBook } from '../../author/index.ts'
import { fireBattleArt, watchUnitCues, type SpriteDirector } from '../../player/index.ts'

const leaving = {
  spared: 'mateSpared',
  defeated: 'mateDefeated',
  pacified: 'matePacified',
  frozen: 'mateFrozen',
} as const

/** @brief 玩家一侧的组件可观察敌方信号，敌人专属的反应只到达给定角色。 */
export function battleSignals(scope: GameScope, b: Encounter, d: SpriteDirector, book: ArtBook) {
  const participants = Object.keys(book.bindings).filter(
    (key) => key.startsWith('party/') || key.startsWith('card/') || key.startsWith('trail/'),
  )
  const slots = (ids: readonly string[]) => participants.concat(ids.map((id) => 'enemy/' + id))
  const emit = (input: string, ids?: readonly string[]) => d.fire(input, ids && slots(ids))
  const performers = (sources: readonly number[]) =>
    b.combat.agents.filter((a) => a.active && sources.includes(a.index)).map((a) => a.id)
  const all = () => b.combat.agents.filter((a) => a.active).map((a) => a.id)
  scope.on('menu:open', ({ data }) => {
    if (data.battle === b) emit('menu', all())
  })
  scope.on('menu:target', ({ data: { battle, current, previous } }) => {
    if (battle !== b) return
    // 更新 HP 或状态时也会刷新读数。让光标真正移开才中断当前演出。
    if (
      current &&
      previous &&
      current.side === previous.side &&
      current.action === previous.action &&
      current.id === previous.id &&
      current.actor === previous.actor
    )
      return
    if (previous?.side === 'enemy') emit('targetExit', [previous.id])
    if (current?.side !== 'enemy') return
    switch (current.action) {
      case 'spare':
        emit('targetSpare', [current.id])
        break
      case 'attack':
        emit('targetAttack', [current.id])
        break
      case 'act':
        emit('targetAct', [current.id])
        break
    }
  })
  scope.on('action:cue', ({ data }) => {
    if (data.battle !== b || data.moment !== 'impact') return
    const { kind, target } = data.result.plan.command
    const enemy = ['act', 'attack', 'spare'].includes(kind)
    emit(kind, enemy ? performers([target]) : all())
  })
  scope.on('enemy:leave', ({ data }) => {
    if (data.battle !== b) return
    d.stop('enemy/' + data.agent.id)
    emit(leaving[data.reason], all())
  })
  scope.on('enemy:withdraw', ({ data }) => {
    if (data.battle === b) d.stop('enemy/' + data.agent.id)
  })
  scope.on('team:ready', ({ data }) => {
    if (data.battle === b) emit('ready', performers(data.accepted.map((i) => i.source)))
  })
  scope.on('wave:start', ({ data }) => {
    if (data.battle === b)
      emit('wave', performers(b.intents.filter((i) => i.wave !== undefined).map((i) => i.source)))
  })
  scope.on('arena:volley', ({ data }) => {
    if (data.arena === b.arena) emit('volley', performers([data.volley.source]))
  })
  scope.on('wave:contact', ({ data }) => {
    if (data.battle === b && data.contact.kind === 'graze')
      emit('graze', data.agent ? [data.agent.id] : all())
  })
  scope.on('battle:hurt', ({ data }) => {
    if (data.battle === b) emit('hit', data.source === undefined ? all() : performers([data.source]))
  })
  scope.on('battle:tp', ({ data }) => {
    if (data.battle === b && data.current.total >= 100 && (data.previous?.total ?? 0) < 100)
      emit('full', all())
  })
  scope.on('battle:round', ({ data }) => {
    if (data.battle === b) emit('round', all())
  })
  if (
    Object.values(book.bindings).some((binding) =>
      binding.routes?.some((route) =>
        [route.input, route.until].some((key) => key && /^(self|ally|opponent)\//.test(key)),
      ),
    )
  )
    watchUnitCues(
      b,
      ({ side, indices, kind }) => {
        fireBattleArt(d, b, side, indices, kind)
      },
      scope,
    )
  emit('start', all())
}
