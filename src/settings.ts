import { language } from './language.ts'
import { localSlots, setMix, sfx, type Player, unlock } from './player/index.ts'

/** @brief 绑定示例站点的混音与三个存档槽。仅操作用户选择的本地 JSON。 */
export function settings(game: Player, toast: (msg: string) => void, onImport: () => void) {
  const tr = game.i18n
  const field = (id: string) => document.getElementById(id) as HTMLInputElement
  const modal = document.getElementById('settings') as HTMLDialogElement
  const status = field('result')
  const slot = document.getElementById('slot') as HTMLSelectElement
  const storage = localSlots(game.project.id, slot.options.length, () => Number(slot.value))
  game.extensions.forStory((host, scope) => {
    host.checkpoints.connect(storage, scope)
    scope.on('checkpoint:result', ({ data }) => {
      if (data.result !== 'saved' || data.slot >= storage.slots) return
      slot.value = String(data.slot)
      showSlot()
    })
  })
  let wasPaused = false
  let suspended = false

  function mix() {
    const values = ['music', 'effects', 'voice'].map((id) => Number(field(id).value) / 100)
    setMix(values[0], values[1], values[2])
    try {
      localStorage.setItem('ultra:mix', JSON.stringify(values))
    } catch {
      /* 隐私模式仍然能调整当前会话。 */
    }
  }
  try {
    const stored = JSON.parse(localStorage.getItem('ultra:mix') ?? 'null')
    if (
      Array.isArray(stored) &&
      stored.length === 3 &&
      stored.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
    ) {
      for (const [i, id] of ['music', 'effects', 'voice'].entries())
        field(id).value = String(Math.round(stored[i] * 100))
      setMix(stored[0], stored[1], stored[2])
    }
  } catch {
    /* 损坏的混音数据使用默认值。 */
  }
  field('voice').oninput = mix
  field('music').oninput = mix
  field('effects').oninput = mix
  field('options').onclick = () => {
    if (suspended) return
    suspended = true
    wasPaused = game.paused
    game.pause(true)
    game.input.suspend(true)
    modal.showModal()
  }
  // 浏览器延后派发 close。提交和取消时立即恢复，避免同一帧的首个游戏按键被吞掉。
  function release() {
    if (!suspended || modal.open) return
    suspended = false
    game.input.suspend(false)
    game.pause(wasPaused)
  }
  function closeSettings(e?: Event) {
    e?.preventDefault()
    modal.close()
    release()
  }
  modal.onclose = release
  modal.oncancel = closeSettings
  modal.querySelector('form')!.onsubmit = closeSettings
  modal.onkeydown = (e) => e.stopPropagation()
  function showSlot() {
    const data = { slot: Number(slot.value) + 1 }
    field('continue').hidden = true
    try {
      const saved = storage.read(Number(slot.value))
      field('continue').hidden = !saved
      field('continue').textContent = tr.t('site.resume', data)
      status.textContent = saved
        ? tr.t('site.saved', { room: '@map.' + JSON.parse(saved).world.room })
        : tr.t('site.empty')
    } catch {
      status.textContent = tr.t('site.storage')
    }
    field('save').textContent = tr.t('site.save', data)
    field('load').textContent = tr.t('site.load', data)
  }
  slot.onchange = showSlot
  field('export').onclick = () => {
    const data = new Blob([JSON.stringify(game.game.save(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ultra-slot-' + (Number(slot.value) + 1) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    status.textContent = tr.t('site.exported')
  }
  field('import').onclick = () => field('file').click()
  field('file').onchange = async () => {
    if (game.testing) {
      field('file').value = ''
      status.textContent = tr.t('tools.locked')
      return
    }
    const file = field('file').files?.[0]
    if (!file) return
    try {
      if (file.size > 2_000_000 || !game.restore(JSON.parse(await file.text()))) throw new Error()
      wasPaused = false
      closeSettings()
      onImport()
      toast(tr.t('site.imported'))
    } catch {
      status.textContent = tr.t('site.invalid')
    } finally {
      field('file').value = ''
    }
  }
  function save() {
    if (game.testing) return toast(tr.t('tools.locked'))
    unlock()
    const result = game.game.checkpoints.save('menu', Number(slot.value), true)
    if (result !== 'saved') return toast(tr.t(result === 'invalid' ? 'site.invalid' : 'site.denied'))
    sfx('save')
    toast(game.battle ? tr.t('site.checkpoint') : tr.t('site.done'))
  }
  function load() {
    if (game.testing) return toast(tr.t('tools.locked'))
    unlock()
    try {
      const value = game.game.checkpoints.read(Number(slot.value))
      if (value && game.restore(value)) {
        toast(tr.t('site.loaded'))
        onImport()
      } else toast(tr.t('site.missing'))
    } catch {
      toast(tr.t('site.failed'))
    }
  }
  const selectLanguage = language(game, showSlot)
  field('save').onclick = save
  field('load').onclick = load
  field('continue').onclick = load
  return { save, load, selectLanguage }
}
