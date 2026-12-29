import { setMix, sfx, type Player, unlock } from './player/index.ts'

/** @brief 绑定示例站点的混音与三个存档槽。仅操作用户选择的本地 JSON。 */
export function settings(game: Player, toast: (msg: string) => void, onImport: () => void) {
  const field = (id: string) => document.getElementById(id) as HTMLInputElement
  const modal = document.getElementById('settings') as HTMLDialogElement
  const status = field('result')
  const slot = field('slot')
  const key = () => 'ultra:' + game.project.id + (slot.value === '0' ? '' : ':' + slot.value)
  let wasPaused = false

  function mix() {
    setMix(Number(field('music').value) / 100, Number(field('effects').value) / 100)
  }
  field('music').oninput = mix
  field('effects').oninput = mix
  field('options').onclick = () => {
    wasPaused = game.paused
    game.pause(true)
    modal.showModal()
  }
  modal.onclose = () => {
    game.pause(wasPaused)
    game.input.clear()
  }
  modal.onkeydown = (e) => e.stopPropagation()
  function showSlot() {
    field('continue').hidden = true
    try {
      const saved = localStorage.getItem(key())
      field('continue').hidden = !saved
      field('continue').textContent = '继续旅程 · ' + (Number(slot.value) + 1)
      status.textContent = saved ? '已保存　' + JSON.parse(saved).world.room : '该槽暂无存档'
    } catch {
      status.textContent = '存储不可用，可以导出 JSON。'
    }
    field('save').textContent = '存档 ' + (Number(slot.value) + 1)
    field('load').textContent = '读档 ' + (Number(slot.value) + 1)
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
    status.textContent = '已导出剧情进度。'
  }
  field('import').onclick = () => field('file').click()
  field('file').onchange = async () => {
    const file = field('file').files?.[0]
    if (!file) return
    try {
      if (file.size > 2_000_000 || !game.restore(JSON.parse(await file.text()))) throw new Error()
      wasPaused = false
      modal.close()
      onImport()
      toast('进度已导入，可继续游玩或手动存档。')
    } catch {
      status.textContent = '无效的存档或不兼容的版本。'
    } finally {
      field('file').value = ''
    }
  }
  function save() {
    unlock()
    try {
      localStorage.setItem(key(), JSON.stringify(game.game.save()))
      sfx('save')
      toast(game.battle ? '已保存战前进度' : '已存档')
      showSlot()
    } catch {
      toast('浏览器禁止写入，可在设置中导出进度。')
    }
  }
  function load() {
    unlock()
    try {
      const value = localStorage.getItem(key())
      if (value && game.restore(JSON.parse(value))) {
        toast('已读取存档')
        onImport()
      } else toast('没有可用的存档')
    } catch {
      toast('无法读取存档')
    }
  }
  showSlot()
  field('save').onclick = save
  field('load').onclick = load
  field('continue').onclick = load
  return { save, load }
}
