/** @file 物件、对白、选项和战斗行动共用的标记编辑器。写入和撤销归各自的编辑会话管理。 */
import { patchKeys, type PatchKey } from '../project/ground.ts'
import type { FlagFilter } from '../project/flags.ts'
import { channels } from '../project/signals.ts'
import { button, el, options, select } from './dom.ts'
import type { Session } from './state.ts'

function flagName(s: Session, key: PatchKey) {
  return key === 'safe' || key === 'done' || key === 'quiet' ? s.tr(`spawn.${key}`) : s.channel(key)
}

/** @brief 不同的条件可以读取相同标记，便于临时比较两条路径。不自动替作者合并或取反。 */
export function flagFields(
  s: Session,
  prefix: 'talk' | 'piece' | 'act',
  entry: FlagFilter,
  limit: number,
  act: (change: (d: FlagFilter) => void) => void,
) {
  const t = s.tr,
    list = entry.tests ?? []
  const rendered = list.map((rule, i) => {
    const div = document.createElement('div')
    const variable = document.createElement('select')
    variable.id = prefix + '-key-' + i
    variable.setAttribute('aria-label', t('talk.when') + ' ' + (i + 1))
    options(variable, patchKeys, (_, j) => flagName(s, patchKeys[j]))
    variable.value = rule.key
    variable.onchange = () => {
      act((d) => {
        d.tests![i].key = variable.value as PatchKey
      })
    }
    const compare = document.createElement('select')
    compare.id = prefix + '-check-' + i
    compare.setAttribute('aria-label', t('talk.when') + ' ' + (i + 1))
    options(compare, ['true', 'false'], (_, j) => t(j ? 'talk.false' : 'talk.true'))
    compare.value = rule.off ? 'false' : 'true'
    compare.onchange = () => {
      act((d) => {
        d.tests![i].off = compare.value === 'false'
      })
    }
    const minus = document.createElement('button')
    minus.id = prefix + '-delete-' + i
    minus.textContent = '×'
    minus.setAttribute('aria-label', t('remove') + ' ' + t('talk.when') + ' ' + (i + 1))
    minus.onclick = () => {
      act((d) => {
        d.tests!.splice(i, 1)
        if (!d.tests!.length) {
          delete d.tests
          delete d.any
        }
      })
    }
    div.append(variable, compare, minus)
    return div
  })
  const host = el(prefix + '-tests')
  const prev = document.activeElement
  host.replaceChildren(...rendered)
  if (
    prev?.id.startsWith(prefix + '-') &&
    rendered.length > 0 &&
    host.contains(document.getElementById(prev.id))
  )
    document.getElementById(prev.id)?.focus({ preventScroll: true })
  const match = select(prefix + '-mode')
  match.hidden = list.length < 2
  match.value = entry.any ? 'any' : 'all'
  match.onchange = () => {
    act((d) => {
      d.any = match.value === 'any'
    })
  }
  const add = button(prefix + '-condition')
  add.disabled = list.length >= limit
  add.onclick = () => {
    if (add.disabled) return
    act((d) => {
      const key = channels.find((c) => !d.tests?.some((rule) => rule.key === c)) ?? 'A'
      ;(d.tests ??= []).push({ key })
    })

    select(prefix + '-key-' + list.length).focus({ preventScroll: true })
  }
}
