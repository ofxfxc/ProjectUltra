/** @file 右侧编辑栏。重复输入只更新计数器、导航和试样，不替换正在使用输入法的控件。 */
import { layoutControls } from './layout.ts'
import { battlePicker } from '../lineup-choice.ts'
import { firstBattle } from '../../project/lineups.ts'
import { patchKeys, type PatchKey } from '../../project/ground.ts'
import { ranges } from '../../project/limits.ts'
import { channels, writes, type Channel, type Write } from '../../project/signals.ts'
import { emptyWords, manners, maxSpeech, speechLengths, type Speech } from '../../project/speech.ts'
import { button, el, input, options, select, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import { drawFaces } from './faces.ts'
import type { Book } from './book.ts'

export type Sync = (quick?: boolean) => void
const amount = (first: number, end: number) =>
  Array.from({ length: end - first + 1 }, (_, i) => String(first + i))
function flagName(s: Session, key: PatchKey) {
  return key === 'safe' || key === 'done' || key === 'quiet' ? s.tr(`spawn.${key}`) : s.channel(key)
}

/** @brief 不同的条件可以读取相同标记，便于临时比较两条路径。不自动替作者合并或取反。 */
function tests(s: Session, b: Book, sync: Sync) {
  const t = s.tr,
    entry = b.action,
    list = entry.tests ?? []
  const rendered = list.map((rule, i) => {
    const div = document.createElement('div')
    const variable = document.createElement('select')
    variable.id = 'talk-key-' + i
    variable.setAttribute('aria-label', t('talk.when') + ' ' + (i + 1))
    options(variable, patchKeys, (_, j) => flagName(s, patchKeys[j]))
    variable.value = rule.key
    variable.onchange = () => {
      b.act((d) => {
        d.tests![i].key = variable.value as PatchKey
      })
      sync()
    }
    const compare = document.createElement('select')
    compare.id = 'talk-check-' + i
    compare.setAttribute('aria-label', t('talk.when') + ' ' + (i + 1))
    options(compare, ['true', 'false'], (_, j) => t(j ? 'talk.false' : 'talk.true'))
    compare.value = rule.off ? 'false' : 'true'
    compare.onchange = () => {
      b.act((d) => {
        d.tests![i].off = compare.value === 'false'
      })
      sync()
    }
    const minus = document.createElement('button')
    minus.id = 'talk-delete-' + i
    minus.textContent = '×'
    minus.setAttribute('aria-label', t('remove') + ' ' + t('talk.when') + ' ' + (i + 1))
    minus.onclick = () => {
      b.act((d) => {
        d.tests!.splice(i, 1)
        if (!d.tests!.length) delete d.tests
      })
      sync()
    }
    div.append(variable, compare, minus)
    return div
  })
  el('talk-tests').replaceChildren(...rendered)
  const match = select('talk-mode')
  match.hidden = list.length < 2
  match.value = entry.any ? 'any' : 'all'
  match.onchange = () => {
    b.act((d) => {
      d.any = match.value === 'any'
    })
    sync()
  }
  const add = button('talk-condition')
  add.disabled = list.length >= maxSpeech.tests
  add.onclick = () => {
    if (add.disabled) return
    b.act((d) => {
      const key = channels.find((c) => !d.tests?.some((rule) => rule.key === c)) ?? 'A'
      ;(d.tests ??= []).push({ key })
    })
    sync()
    select('talk-key-' + list.length).focus({ preventScroll: true })
  }
}

export function fields(s: Session, b: Book, sync: Sync) {
  const t = s.tr
  const name = input('talk-name'),
    choice = input('talk-choice')
  const body = el<HTMLTextAreaElement>('talk-text'),
    reply = el<HTMLTextAreaElement>('talk-reply')
  const place = select('talk-face'),
    voice = select('talk-voice'),
    expression = select('talk-expression'),
    speed = select('talk-speed'),
    manner = select('talk-manner')
  const silent = input('talk-auto'),
    fight = input('talk-fight')
  const action = select('talk-action'),
    wire = select('talk-wire')
  for (const [node, key] of [
    [name, 'name'],
    [choice, 'answer'],
    [body, 'text'],
    [reply, 'reply'],
  ] as const) {
    node.maxLength = speechLengths[key]
    if (key === 'reply' || key === 'name') node.placeholder = t('talk.optional')
    node.onblur = () => b.split()
    node.oninput = () => {
      b.update((row, a) => {
        const value = node.value
        if (key === 'name' || key === 'reply') {
          const words = {
            ...((key === 'name' ? row.name : a!.reply) ?? emptyWords()),
            [b.locale]: value,
          }
          const text = Object.values(words).some(Boolean) ? words : undefined
          if (key === 'name') row.name = text
          else a!.reply = text
        } else if (key === 'answer') a!.text[b.locale] = value
        else row.text[b.locale] = value
      }, node.id)
      count()
      sync(true)
    }
  }
  options(voice, ['', ...amount(...ranges.voice)], (_, j) =>
    j ? String(j).padStart(2, '0') : t('talk.default'),
  )
  options(speed, ['', ...amount(...ranges.rate)], (v) => v || t('talk.default'))
  options(manner, manners, (_, i) => t(manners[i]))
  options(action, ['', ...writes], (_, i) => t(i ? `talk.${writes[i - 1]}` : 'talk.keep'))
  options(wire, channels, s.channel)
  place.onchange = () => {
    b.update((row) => {
      row.face = place.value as Speech['face']
    })
    sync()
  }
  expression.onchange = () => {
    b.update((row) => {
      if (expression.value) row.expression = expression.value
      else delete row.expression
    })
    sync()
  }
  voice.onchange = () => {
    b.update((row) => {
      row.voice = voice.value === '' ? undefined : Number(voice.value)
    })
    sync()
  }
  speed.onchange = () => {
    b.update((row) => {
      row.speed = speed.value ? Number(speed.value) : undefined
    })
    sync()
  }
  manner.onchange = () => {
    b.update((row) => {
      row.manner = manner.value as Speech['manner']
    })
    sync()
  }
  action.onchange = () => {
    b.act((d) => {
      d.send = action.value
        ? { channel: d.send?.channel ?? 'A', write: action.value as Write }
        : undefined
    })
    sync()
  }
  wire.onchange = () => {
    b.act((d) => {
      if (d.send) d.send.channel = wire.value as Channel
    })
    sync()
  }
  silent.onchange = () => {
    b.update((row) => {
      if (!row.answers && !row.reel) row.auto = silent.checked
    })
    sync()
  }
  const choose = select('talk-battle')
  choose.onchange = () => {
    b.act((d) => {
      if (choose.value === firstBattle) delete d.battle
      else d.battle = choose.value
    })
    sync()
  }
  fight.onchange = () => {
    b.act((d) => {
      d.challenge = fight.checked
      if (!fight.checked) delete d.battle
    })
    sync()
  }
  const layout = layoutControls(s, b, sync)
  function count() {
    setText(el('talk-length'), body.value.length + ' / ' + body.maxLength)
    setText(el('talk-extra'), reply.value.length + ' / ' + reply.maxLength)
  }
  return () => {
    const tag = b.locale,
      a = b.answer,
      row = b.row
    el('talk-line').hidden = !!a
    el('talk-answer').hidden = !a
    for (const ctrl of [name, choice, body, reply]) ctrl.lang = tag
    if (a) {
      choice.value = a.text[tag]
      reply.value = a.reply?.[tag] ?? ''
    } else {
      name.value = row.name?.[tag] ?? ''
      body.value = row.text[tag]
      silent.checked = !!row.auto
      silent.disabled = !!row.answers || !!row.reel
      el('talk-tracks').textContent = String(row.reel?.tracks.length ?? '＋')
      el('talk-write').hidden = !!row.auto
      el('talk-auto-tip').hidden = !row.auto
      drawFaces(s, row)
      layout()
      speed.value = String(row.speed ?? '')
      voice.value = String(row.voice ?? '')
      manner.value = row.manner ?? 'plain'
    }
    count()
    tests(s, b, sync)
    action.value = b.action.send?.write ?? ''
    wire.value = b.action.send?.channel ?? 'A'
    wire.disabled = !b.action.send
    fight.checked = !!b.action.challenge
    const multiple = (s.draft.lineups?.length ?? 0) > 1
    el('talk-battle-box').hidden = !multiple || !fight.checked
    if (multiple) battlePicker(choose, s.draft, b.action.battle)
    el('talk-fight-tip').hidden = !row.challenge && !a?.challenge
  }
}
