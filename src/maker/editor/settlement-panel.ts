/** @file 结算表。切换结果是浏览操作，只有改变奖励或开关才记一笔历史。 */
import { lineupFor } from '../project/lineups.ts'
import { grants, limits } from '../project/pieces.ts'
import { endings, type Ending, type Payment } from '../project/settlement.ts'
import { channels, pulses, type Channel, type Write } from '../project/signals.ts'
import { el, select, input, options } from './dom.ts'
import { numeric } from './numeric.ts'
import type { Session } from './state.ts'

export function settlementPanel(s: Session) {
  const when = select('settle-when'),
    gift = select('settle-pay'),
    letter = select('settle-letter'),
    send = select('settle-send'),
    repeat = input('settle-repeat')
  let key: Ending = 'won'
  function edit(update: (p: Payment) => void, group?: string) {
    s.edit((d) => {
      const g = lineupFor(d, s.battle)
      if (!g) return
      const table = (g.settlement ??= {})
      const p = (table[key] ??= {})
      update(p)
      if (!p.signal && !p.reward) delete table[key]
      if (!Object.keys(table).length) delete g.settlement
    }, group)
  }
  const amount = numeric(s, 'settle-amount', (n, group) =>
    edit((p) => {
      if (p.reward) p.reward.amount = n
    }, group),
  )
  el('settle-amount-box').append(amount.node)
  when.onchange = () => {
    s.history.split()
    key = when.value as Ending
    draw()
  }
  gift.onchange = () =>
    edit((p) => {
      if (gift.value)
        p.reward = { gift: gift.value as (typeof grants)[number], amount: p.reward?.amount ?? 1 }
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
    const table = lineupFor(s.draft, s.battle)?.settlement
    const row = table?.[key]
    const { tr } = s
    const lang = s.draft.locale
    if (lang !== locale) {
      options(gift, ['', ...grants], (_, i) => (i ? tr(`gift.${grants[i - 1]}`) : tr('line.nothing')))
      options(letter, channels, (v) => v)
      options(send, pulses, (_, i) => tr(`send.${pulses[i]}`))
      locale = lang
    }
    options(when, endings, (_, i) => (table?.[endings[i]] ? '● ' : '') + tr(`line.${endings[i]}`))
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
