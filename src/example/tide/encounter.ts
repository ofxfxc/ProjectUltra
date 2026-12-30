/** @file 末班邮航。行动、阶段锁、援军、扰动界面和临时活动均由本章节组装。 */
import type { Enemy, EncounterSpec } from '../../engine/index.ts'
import { stagePost, returnToSender } from './scene-post.ts'
import { crossPost, watch, postmark, crease } from './waves.ts'
import { deliver, mount, stamp, witness } from './decisions.ts'
import { align, installClocks } from './calibrate.ts'

const tock: Enemy = {
  id: 'tock',
  name: '@tide.keeper',
  hp: 336,
  defense: 4,
  tiredAt: 0.32,
  tags: ['keeper', 'clock'],
  setup: mount,
  brain: deliver,
  gates: [{ hp: 212, mercy: 40 }],
  acts: [
    {
      name: '@tide.reply',
      hint: '@tide.replyHint',
      mercy: 32,
      perform: (_, e) => ({
        mercy: e.stage ? 42 : 32,
        message: e.stage ? '@tide.reply2' : '@tide.reply1',
      }),
    },
    align,
    {
      name: '@tide.promise',
      hint: '@tide.promiseHint',
      mercy: 64,
      cost: 12,
      by: 'loy',
      helpers: ['fei'],
      perform: () => ({ message: '@tide.promiseLine', healParty: 12 }),
    },
  ],
}
const seal: Enemy = {
  id: 'return',
  name: '@tide.stamper',
  hp: 115,
  defense: 2,
  tags: ['postal', 'stamp'],
  reserve: true,
  setup(life) {
    witness(life)
    returnToSender(life)
  },
  brain: stamp,
  acts: [
    {
      name: '@tide.appeal',
      mercy: 54,
      hint: '@tide.appealHint',
      perform: (_, e) => ({ message: e.mercy ? '@tide.appeal2' : '@tide.appeal1', fatigue: 45 }),
    },
    align,
    {
      name: '@tide.polish',
      hint: '@tide.polishHint',
      mercy: 100,
      cost: 30,
      perform: () => ({ message: '@tide.polished' }),
    },
  ],
}

export const post: EncounterSpec = {
  art: 'post',
  boss: true,
  tp: 24,
  rules: { defendTP: 8 },
  enemies: [tock, seal],
  flavor: '@tide.standoff',
  retryAid: { after: 2, heal: true, minimumTP: 70, hint: '@tide.aid' },
  defeatLines: ['@tide.missed1', '@tide.missed2'],
  waves: [crossPost, watch, postmark, crease],
  waveNames: ['@tide.lanes', '@tide.clockHands', '@tide.ink', '@tide.crease'],
  scenarios: [
    {
      name: '@tide.duet',
      reactive: true,
      turns: [{ commands: [{ kind: 'act', target: 0, index: 2 }] }, {}],
    },
  ],
  setup(b) {
    installClocks(b)
    stagePost(b)
  },
  menu({ stage, time, combat }) {
    const stamp = combat.agents[1]
    if (stage !== 'command' || !stamp.active || stamp.state.mercy >= 100) return {}
    const offsets = Array.from({ length: 6 }, (_, i) => ({
      x: 0,
      y: -Math.round(Math.max(0, Math.cos(time * 4 - i * 0.8)) ** 4 * 6),
    }))
    return { offsets }
  },
}
