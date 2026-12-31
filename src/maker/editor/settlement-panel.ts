/** @file 结算表。切换结果是浏览操作，只有改变奖励或开关才记一笔历史。 */
import { findRole } from '../project/members.ts'
import { lineupFor } from '../project/lineups.ts'
import { rewardOptions } from './supplies/options.ts'
import type { Gift } from '../project/supplies/model.ts'
import { limits } from '../project/pieces.ts'
import { endings, type Ending, type Payment } from '../project/settlement.ts'
import { channels, pulses, type Channel, type Write } from '../project/signals.ts'
import { el, select, input, options } from './dom.ts'
import { numeric } from './numeric.ts'
import type { Session } from './state.ts'

export function settlementPanel(s: Session) {
  const who = select('settle-who'),
    when = select('settle-when'),
    gift = select('settle-pay'),
    letter = select('settle-letter'),
    send = select('settle-send'),
    repeat = input('settle-repeat')
  let key: Ending = 'won'
  let actor = '',
    lastBattle = ''
  function edit(update: (p: Payment) => void, group?: string) {
    s.edit((d) => {
      const g = lineupFor(d, s.battle)
      if (!g || (actor && !g.actors.includes(actor))) return
      const table = actor ? ((g.payouts ??= {})[actor] ??= {}) : (g.settlement ??= {})
      const p = (table[key] ??= {})
      update(p)
      if (!p.signal && !p.reward) delete table[key]
      if (!Object.keys(table).length) {
        if (!actor) delete g.settlement
        else if (g.payouts) {
          delete g.payouts[actor]
          if (!Object.keys(g.payouts).length) delete g.payouts
        }
      }
    }, group)
  }
  const amount = numeric(s, 'settle-amount', (n, group) =>
    edit((p) => {
      if (p.reward) p.reward.amount = n
    }, group),
  )
  el('settle-amount-box').append(amount.node)
  who.onchange = () => {
    s.history.split()
    actor = who.value
    draw()
  }
  when.onchange = () => {
    s.history.split()
    key = when.value as Ending
    draw()
  }
  gift.onchange = () =>
    edit((p) => {
      if (gift.value) p.reward = { gift: gift.value as Gift, amount: p.reward?.amount ?? 1 }
      else delete p.reward
    })
  letter.onchange = () =>
    edit((p) => {
      if (p.signal) p.signal.channel = letter.value as Channel
    })
  send.onchange = () =>
    edit((p) => {
      if (send.value === 'none') delete p.signal
      else p.signal = { channel: p.signal?.channel ?? 'A', write: send.value as Write }
    })
  repeat.onchange = () =>
    edit((p) => {
      if (repeat.checked) p.repeat = true
      else delete p.repeat
    })
  let locale = ''
  function draw() {
    const group = lineupFor(s.draft, s.battle)
    if (lastBattle !== s.battle || !group?.actors.includes(actor)) actor = ''
    lastBattle = s.battle
    const table = actor ? group?.payouts?.[actor] : group?.settlement
    const row = table?.[key]
    const { tr } = s
    const lang = s.draft.locale
    rewardOptions(s, gift, true)
    if (lang !== locale) {
      options(send, pulses, (_, i) => tr(`send.${pulses[i]}`))
      locale = lang
    }
    options(letter, channels, s.channel)
    options(who, ['', ...(group?.actors ?? [])], (id, i) => {
      const selected = id ? group?.payouts?.[id] : group?.settlement
      const title = id
        ? i + ' · ' + (findRole(s.draft, id)?.lines[lang].moth.trim() || id)
        : tr('line.group')
      return (selected && Object.keys(selected).length ? '● ' : '') + title
    })
    who.value = actor
    options(
      when,
      endings,
      (_, i) =>
        (table?.[endings[i]] ? '● ' : '') +
        (actor ? tr(`line.member.${endings[i]}`) : tr(`line.${endings[i]}`)),
    )
    when.value = key
    gift.value = row?.reward?.gift ?? ''
    amount.node.disabled = !row?.reward || row.reward.gift === 'heal'
    amount.draw(row?.reward?.amount ?? 1, limits.amount)
    letter.value = row?.signal?.channel ?? 'A'
    send.value = row?.signal?.write ?? 'none'
    letter.disabled = !row?.signal
    repeat.disabled = !row
    repeat.checked = !!row?.repeat
  }
  return draw
}
