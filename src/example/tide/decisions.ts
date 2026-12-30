/** @file 零点和退件戳独立选招。按上次回合的具体表现、同伴是否还在以及同伴离开的原因决定。 */
import { gestures } from '../gestures.ts'
import { speakerVoice } from '../voices.ts'
import {
  UtilityAI,
  type EnemyLife,
  type EnemyAgent,
  type EnemyTurn,
  type EnemyStrategy,
  type Speech,
} from '../../engine/index.ts'
type Delivery = 'sort' | 'dial' | 'fold'
const choices = new WeakMap<EnemyAgent, UtilityAI<EnemyTurn, Delivery>>()
const talk = (text: string, stamp = false): Speech[] => [
  {
    text,
    bubble: stamp ? 'seal' : 'post',
    voice: stamp ? speakerVoice.stamp : speakerVoice.tock,
    speed: stamp ? 28 : 20,
    hold: 1.1,
  },
]
const upset = (agent: EnemyAgent) => ['defeated', 'frozen'].includes(String(agent.memory.get('parting')))

export function witness({ agent, scope, battle }: EnemyLife) {
  scope.on('enemy:leave', ({ data }) => {
    if (data.battle === battle && agent.active && data.agent !== agent)
      agent.memory.set('parting', data.reason)
  })
}

export function mount(life: EnemyLife) {
  const { scope, agent, battle } = life
  witness(life)
  const ai = new UtilityAI<EnemyTurn, Delivery>(scope, {
    id: 'post/' + agent.id,
    actions: {
      sort: {
        score: ({ enemy, previous }, v) =>
          v.current === 'sort' ? 10 : !enemy.stage ? 76 : previous && previous.counts.hit >= 3 ? 75 : 43,
      },
      dial: {
        score: ({ enemy, round, previous }, v) =>
          round === 0
            ? false
            : v.current === 'dial'
              ? 9
              : enemy.stage
                ? 64
                : previous?.counts.pickup
                  ? 56
                  : 40,
      },
      fold: {
        score: ({ enemy, live }, v) =>
          live.length > 1 || !enemy.stage || v.current === 'fold' ? false : upset(agent) ? 96 : 80,
      },
    },
  })
  choices.set(agent, ai)
  scope.on('enemy:phase', ({ data }) => {
    if (data.agent === agent && data.phase === 1) battle.lineup.request({ enemy: { enter: ['return'] } })
  })
  return () => {
    choices.delete(agent)
  }
}

export const deliver: EnemyStrategy = (ctx) => {
  const { agent, enemy, live, round } = ctx
  const other = agent.memory.get('parting')
  const first = round === 0
  if (enemy.mercy === 100) return { lines: talk('@tide.tockReady') }
  const choice = choices.get(agent)?.decide(ctx, 1) ?? (first ? 'sort' : 'dial')
  const angry = upset(agent)
  const message =
    choice === 'fold'
      ? '@tide.jumpNow'
      : other === 'frozen'
        ? '@tide.solidInk'
        : angry
          ? '@tide.noInk'
          : other
            ? '@tide.stampGone'
            : first
              ? '@tide.sendFirst'
              : live.length > 1
                ? '@tide.sendTwo'
                : choice === 'sort'
                  ? '@tide.sendAgain'
                  : '@tide.keepTime'
  return {
    lines: talk(message),
    cast: choice === 'fold' ? { ...gestures.tock, prepare: 0.6, recover: 0.36 } : gestures.tock,
    wave: choice === 'sort' ? 0 : choice === 'dial' ? 1 : 3,
    target: angry ? 'strongest' : 'rotate',
    respond: (_, hits) => ({
      mercy: Math.min(12, hits.pickup * 6),
      fatigue: hits.graze * 3 + hits.pickup * 5,
    }),
  }
}

export const stamp: EnemyStrategy = ({ agent, enemy, live, round }) => {
  const angry = upset(agent)
  const solo = live.length === 1
  const ready = enemy.mercy >= 100
  const line = ready
    ? '@tide.approved'
    : angry
      ? '@tide.inkAngry'
      : agent.memory.get('exact') === round
        ? '@tide.exact'
        : agent.memory.get('dry') === round
          ? '@tide.dry'
          : solo
            ? '@tide.noSender'
            : '@tide.deny'
  return {
    lines: talk(line, true),
    cast: angry ? { ...gestures.stamp, recover: 0.11 } : gestures.stamp,
    ...(ready ? {} : { wave: 2 }),
    delay: solo ? 0 : 0.32,
    target: angry ? 'all' : 'strongest',
    inflict: angry
      ? { id: 'stain', name: '@tide.smudge', turns: 2, harmful: true, attack: -3 }
      : undefined,
    respond: (_, hits) => ({ mercy: Math.min(12, hits.graze * 3), fatigue: hits.graze * 4 }),
  }
}
