/** @file 演示关卡。敌人、命令、关系和活动都由项目组装，无需更改引擎规则。 */
import { gestures } from '../gestures.ts'
import { speakerVoice } from '../voices.ts'
import type { Act, Enemy, EnemyLife, EnemyStrategy, EncounterSpec } from '../../engine/index.ts'
import { lightStage } from './night-stage.ts'
import { listenForSignal } from './switchboard.ts'
import { keepLine } from './intercept.ts'
import { bells, dial, plugs, response } from './waves.ts'

const signal: Act = {
  name: '@relay.signal',
  hint: '@relay.signalHint',
  mercy: 16,
  perform(_, __, { data }) {
    const score = data === 1 || data === 2 || data === 3 ? data : 0
    return {
      mercy: [16, 38, 74, 100][score],
      healParty: score === 3 ? 8 : 0,
      message: ['@relay.sync0', '@relay.sync1', '@relay.sync2', '@relay.sync3'][score],
    }
  },
}

function listen({ battle, agent, scope }: EnemyLife) {
  scope.on('enemy:leave', ({ data }) => {
    if (data.battle !== battle || data.agent === agent || !agent.active) return
    agent.memory.set('missing', data.reason)
  })
}

/** @brief 对方离开的方式和之前的格挡成绩，分别影响对白、目标、状态和每路回弹积攒的饶恕值。 */
function brain(copper: boolean): EnemyStrategy {
  return ({ agent, enemy, round, live, previous, index }) => {
    const missing = agent.memory.get('missing')
    const angry = missing === 'defeated' || missing === 'frozen'
    const answer = previous?.bySource[index]?.perfect ?? 0
    const guard = round % 2 === 1
    const voice = copper ? speakerVoice.cloche : speakerVoice.reel
    const text = angry
      ? copper
        ? '@relay.lossA'
        : '@relay.lossB'
      : live.length === 1
        ? copper
          ? '@relay.soloA'
          : '@relay.soloB'
        : enemy.mercy >= 100
          ? '@relay.ready'
          : agent.memory.get('freed')
            ? '@relay.freed'
            : agent.memory.get('caught')
              ? '@relay.hold'
              : answer >= 2
                ? '@relay.answer'
                : guard
                  ? copper
                    ? '@relay.guardA'
                    : '@relay.guardB'
                  : copper
                    ? '@relay.firstA'
                    : '@relay.firstB'
    return {
      cast: copper ? gestures.cloche : gestures.reel,
      wave: (guard ? 2 : 0) + (copper ? 0 : 1),
      target: angry ? 'strongest' : copper ? 'rotate' : 'weakest',
      inflict: angry
        ? { id: 'noise', name: '@relay.noise', turns: 2, harmful: true, regen: -2 }
        : undefined,
      lines: [
        {
          text,
          bubble: copper ? 'relay-copper' : 'relay-cable',
          voice,
          speed: copper ? 19 : 25,
          hold: 1.18,
        },
      ],
      respond: (_, contacts) => ({
        fatigue: contacts.graze + contacts.guard * 2 + contacts.perfect * 5,
        mercy: Math.min(16, contacts.perfect * 4 + contacts.guard),
      }),
    }
  }
}

const bell: Enemy = {
  id: 'cloche',
  name: '@relay.bell',
  hp: 172,
  defense: 4,
  setup: listen,
  brain: brain(true),
  acts: [
    {
      name: '@relay.wait',
      hint: '@relay.waitHint',
      mercy: 54,
      perform: (_, e) => ({ message: e.mercy ? '@relay.wait2' : '@relay.wait1' }),
    },
    signal,
    {
      name: '@relay.breathe',
      hint: '@relay.breatheHint',
      mercy: 76,
      helpers: ['fei'],
      by: 'loy',
      perform: () => ({ message: '@relay.breatheLine', healParty: 11 }),
    },
  ],
}
const reel: Enemy = {
  id: 'reel',
  name: '@relay.reel',
  hp: 158,
  defense: 3,
  brain: brain(false),
  setup(life) {
    listen(life)
    keepLine(life)
  },
  acts: [
    {
      name: '@relay.rewind',
      hint: '@relay.rewindHint',
      mercy: 52,
      perform: (_, e) => ({ message: e.mercy ? '@relay.rewind2' : '@relay.rewind1' }),
    },
    signal,
    {
      name: '@relay.whisper',
      hint: '@relay.whisperHint',
      mercy: 21,
      perform: (_, __, { enemies, data }) =>
        data === 'ext-317'
          ? { mercy: 100, message: '@relay.called' }
          : enemies[0].outcome
            ? { mercy: 100, message: '@relay.listen' }
            : { message: '@relay.notYet' },
    },
  ],
}

export const relay: EncounterSpec = {
  art: 'relay',
  boss: true,
  tp: 36,
  flavor: '@relay.flavor',
  retryAid: { after: 2, minimumTP: 58, hint: '@relay.aid', heal: true },
  defeatLines: ['@relay.defeat1', '@relay.defeat2'],
  enemies: [bell, reel],
  setup(b) {
    const owner = b.scope.fork()
    lightStage(owner, b)
    owner.own(listenForSignal(b))
    return () => owner.dispose()
  },
  commands: [
    'attack',
    'act',
    'magic',
    'item',
    {
      key: 'mercy',
      text: '@relay.mercy',
      hint: '@relay.mercyHint',
      icon: 'spare',
      children: [
        'spare',
        {
          key: 'flee',
          text: '@relay.flee',
          hint: '@relay.fleeHint',
          run: ({ battle }) => {
            battle.leave({ id: 'hang-up', title: '@relay.hung' })
          },
        },
      ],
    },
    'defend',
  ],
  waves: [bells, plugs, dial, response],
  waveNames: ['@relay.wave1', '@relay.wave2', '@relay.wave3', '@relay.wave4'],
  scenarios: [{ name: '@relay.mix1' }, { name: '@relay.mix2', turns: [{}, {}] }],
}
