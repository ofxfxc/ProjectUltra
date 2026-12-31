/** @file 在剧情事件提交之后、读下一行对白之前执行的场次结算。 */
import type { Plugin, Reward, Verdict, Game } from '../../engine/index.ts'
import { channels, writes, send, type Channel, type Write } from './signals.ts'
import { readGift, productGift } from './supplies/refs.ts'
import { productReward } from './supplies/cast.ts'
import { limits, type Piece } from './pieces.ts'
import { object, pick, integer, valid } from './schema.ts'
import type { Draft } from './draft.ts'
import { lineupFor } from './lineups.ts'

export const endings = ['won', 'safe', 'quiet', 'pacified', 'frozen'] as const
export type Ending = (typeof endings)[number]
/** @brief 每条匹配的结算都能发一个信号、给一份奖励。默认同一场次的同一结算只领一次。 */
export interface Payment {
  repeat?: boolean
  signal?: { channel: Channel; write: Write }
  reward?: Pick<Piece, 'gift' | 'amount'>
}
export type Settlement = Partial<Record<Ending, Payment>>

export function readSettlement(value: unknown, at: string) {
  const src = object(value, at)
  const records: Settlement = {}
  for (const name of Object.keys(src)) {
    const key = pick(endings, name, at)
    const slot = at + '.' + key
    const row = object(src[key], slot)
    const pay: Payment = {}
    if (row.repeat !== undefined) {
      valid(typeof row.repeat === 'boolean', slot + '.repeat')
      if (row.repeat) pay.repeat = true
    }
    if (row.signal !== undefined) {
      const step = object(row.signal, slot + '.signal')
      pay.signal = {
        channel: pick(channels, step.channel, slot + '.channel'),
        write: pick(writes, step.write, slot + '.write'),
      }
    }
    if (row.reward !== undefined) {
      const gift = object(row.reward, slot + '.reward')
      pay.reward = {
        gift: readGift(gift.gift, slot + '.gift'),
        amount: integer(gift.amount, limits.amount, slot + '.amount'),
      }
    }
    valid(pay.signal || pay.reward, slot)
    records[key] = pay
  }
  return records
}

/** @brief 物件和结算使用同一份奖励含义。旧版茶兼容下标 0，带目录的工程使用稳定编号。 */
export function reward(p: Pick<Piece, 'gift' | 'amount'>, game?: Game): Reward {
  if (productGift(p.gift)) return productReward(game, p.gift, p.amount)
  if (p.gift === 'heal') return { heal: true }
  return { gold: p.amount }
}

function finish(game: Game, id: string, table: Settlement, verdict: Verdict) {
  const world = game.world
  const matched: Ending[] = ['won', verdict.spared ? 'safe' : 'quiet']
  if (verdict.pacified) matched.push('pacified')
  if (verdict.frozen) matched.push('frozen')
  for (const key of matched) {
    const row = table[key]
    const flag = 'pier.battle.' + id + '.paid.' + key
    if (!row || (!row.repeat && world.has(flag))) continue
    if (row.reward) {
      const parcel = reward(row.reward, game)
      if (
        !(row.repeat
          ? game.award(parcel, { defer: true })
          : game.awardOnce(flag, parcel, { defer: true }))
      )
        continue
    } else if (!row.repeat) {
      world.record({ set: flag })
      if (!world.has(flag)) continue
    }
    if (row.signal) send(world, row.signal.channel, row.signal.write)
  }
}

/** @brief 只响应包含胜利裁定的剧情提交。试战、战败、逃跑或被拦截的动作均不发奖。 */
export function settleBattles(draft: Draft): Plugin {
  return {
    id: 'pier/settlement',
    api: 1,
    setup(api) {
      api.on('script:after', ({ data: { world, event, verdict } }) => {
        if (world !== api.game.world || !verdict || !event.encounter) return
        const lineup = lineupFor(draft, event.encounter)
        if (!lineup) return
        if (lineup.settlement) finish(api.game, event.encounter, lineup.settlement, verdict)
        if (!lineup.payouts) return
        for (const { id, outcome } of verdict.members ?? []) {
          const table = lineup.payouts[id]
          if (!table) continue
          finish(api.game, event.encounter + '.role.' + id, table, {
            spared: outcome === 'spared' || outcome === 'pacified',
            pacified: outcome === 'pacified',
            frozen: outcome === 'frozen',
          })
        }
      })
    },
  }
}
