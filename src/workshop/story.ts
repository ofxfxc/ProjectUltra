import type { Room } from '../engine/index.ts'
import type { Player } from '../player/index.ts'

/** @brief 只收集剧本里的标记名，避免作者为测试维护第二套 ID 表。 */
function flags(rooms: Room[]) {
  const known = new Set<string>()
  function visit(node: unknown) {
    if (!node || typeof node !== 'object') return
    for (const [k, v] of Object.entries(node)) {
      if (
        typeof v === 'string' &&
        [
          'flag',
          'requires',
          'unless',
          'hiddenBy',
          'set',
          'clear',
          'onSpare',
          'onDefeat',
          'onFreeze',
          'onPacify',
        ].includes(k)
      )
        known.add(v)
      else visit(v)
    }
  }
  visit(rooms)
  return [...known].sort()
}

/** @brief 关卡跳转和状态编辑在专用副本中进行。退出工具时恢复原始剧情。 */
export function storyTools(p: Player, showWorld: () => void, toast: (error: string) => void) {
  const id = (key: string) => document.getElementById('tools-' + key)!
  const room = id('room') as HTMLSelectElement,
    input = id('flag') as HTMLInputElement
  const end = id('restore') as HTMLButtonElement,
    info = id('state')
  const choices = document.querySelector('#known-flags')!
  for (const flag of flags(p.project.rooms)) choices.append(new Option(flag, flag))
  for (const r of p.project.rooms) room.add(new Option(r.id, r.id))
  const tr = p.i18n
  let revision = -1,
    next = 0,
    last = ''
  function sync() {
    end.disabled = !p.testing
    for (const key of ['save', 'load', 'import'])
      (document.getElementById(key) as HTMLButtonElement).disabled = p.testing
    showWorld()
    next = 0
  }
  function jump() {
    if (!p.playtest(room.value)) return toast(tr.t('tools.fail'))
    sync()
  }
  function finish() {
    if (p.endPlaytest()) sync()
  }
  id('jump').onclick = jump
  end.onclick = finish
  function flag(active: boolean) {
    const name = input.value.trim()
    if (!name || (!p.testing && !p.playtest(p.game.world.room.id))) return toast(tr.t('tools.fail'))
    p.game.world.record(active ? { set: name } : { clear: name })
    input.blur()
    sync()
  }
  id('set').onclick = () => flag(true)
  id('clear').onclick = () => flag(false)
  return {
    finish,
    refresh(now: number) {
      if (revision !== tr.version) {
        revision = tr.version
        for (const option of room.options) option.text = tr.t('map.' + option.value)
      }
      if (now < next || !info.closest('details')?.open) return
      next = now + 240
      const snapshot = p.game.world.save()
      const text =
        [
          ...snapshot.flags,
          ...Object.entries(snapshot.variables ?? {}).map(([key, value]) => key + ' = ' + value),
        ]
          .sort()
          .join('\n') || '—'
      if (last !== text) info.textContent = last = text
    },
  }
}
