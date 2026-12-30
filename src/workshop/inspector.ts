/** @file 只由工作台和调试版加载。发行游戏剔除检查器脚本、样式和面板。 */
import { practiceName, practiceCount } from '../engine/index.ts'
import { type Player, type Mode, drawFieldGeometry, drawMenuGeometry, unlock } from '../player/index.ts'
import demos from '../example/demos.json' with { type: 'json' }
import { mapCamera } from '../example/map.ts'
import { storyTools } from './story.ts'
import { replayTools } from './replay.ts'
import { translationTools } from './translations.ts'
import { bubbleTools } from './bubbles.ts'
import { addonTools } from './addons.ts'
import { feedbackTools } from './feedback.ts'
import { meters } from './meters.ts'

/** @brief 注册独立工作台，返回每次 Canvas 绘制完成后的检查函数。 */
export function inspector(
  p: Player,
  change: (mode: Mode) => void,
  toast: (line: string) => void,
  selectLanguage: (tag: string, preview?: string) => void,
) {
  const get = (key: string) => document.getElementById(key)!
  const panel = get('inspector'),
    button = get('inspect'),
    tr = p.i18n
  const hit = get('tools-hit') as HTMLInputElement
  const speed = get('tools-rate') as HTMLSelectElement
  const wave = get('tools-wave') as HTMLSelectElement
  const trial = get('trial') as HTMLSelectElement
  const enemy = get('tools-encounter') as HTMLSelectElement
  const pause = get('tools-pause')
  const c = p.canvas.getContext('2d')!
  translationTools(p, selectLanguage)
  const addons = addonTools(p)
  const bubbles = bubbleTools(p)
  const diagnostics = feedbackTools(p)
  const stats = meters(p, get('tools-stats'))
  const story = storyTools(p, () => change('world'), toast)
  const tape = replayTools(
    p,
    () => [enemy.value, wave.selectedIndex],
    (run) => {
      unlock()
      p.runWave(run)
      trial.value = enemy.value = run.encounter
      populate()
      wave.selectedIndex = run.wave
      change('practice')
    },
    toast,
    demos,
  )
  const normalGeometry = p.skin.arena?.hitboxes ?? false
  let revision = -1,
    prior = '',
    index = -1,
    stopped: boolean | undefined
  const refreshHit = () => {
    p.skin.arena ??= {}
    p.skin.arena.hitboxes = panel.hidden ? normalGeometry : hit.checked
  }
  function visibility(open: boolean) {
    if (!open) {
      story.finish()
      p.speed = 1
      speed.value = '1'
    }
    panel.hidden = !open
    p.pauseOverlay = !open
    button.setAttribute('aria-expanded', String(open))
    refreshHit()
  }
  function populate() {
    const b = p.project.encounters[enemy.value]
    const selected = wave.value
    wave.replaceChildren(
      ...Array.from({ length: practiceCount(b) }, (_, i) => {
        const name = practiceName(b, i)
        return new Option(i + 1 + ' · ' + (name ? tr.resolve(name) : tr.t('practice.wave')), String(i))
      }),
    )
    if (Number(selected) < wave.length && selected !== '') wave.value = selected
  }
  function start(test: Mode) {
    unlock()
    const id = enemy.value
    p.selectEncounter(id)
    trial.value = id
    if (test === 'practice') p.selectWave(wave.selectedIndex)
    change(test)
  }
  function step() {
    p.stepFrame()
  }
  function key(e: KeyboardEvent) {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.repeat ||
      e.isComposing ||
      document.querySelector('dialog[open]')
    )
      return
    if (
      e.target instanceof HTMLElement &&
      (e.target.isContentEditable || e.target.matches('input,textarea,select'))
    )
      return
    if (e.code === 'F3') {
      e.preventDefault()
      visibility(panel.hidden)
    } else if (!panel.hidden && e.code === 'KeyN') {
      e.preventDefault()
      step()
    }
  }
  window.addEventListener('keydown', key)
  button.onclick = () => visibility(panel.hidden)
  get('tools-close').onclick = () => visibility(false)
  get('tools-step').onclick = step
  get('tools-fight').onclick = () => start('battle')
  get('tools-play').onclick = () => start('practice')
  pause.onclick = () => p.pause(!p.paused)
  speed.onchange = () => {
    p.speed = Number(speed.value)
    speed.blur()
  }
  hit.onchange = refreshHit
  enemy.onchange = () => {
    populate()
    wave.selectedIndex = 0
    enemy.blur()
  }
  wave.onchange = () => wave.blur()
  visibility(
    document.documentElement.dataset.edition === 'debug' ||
      new URLSearchParams(location.search).get('debug') === '1',
  )
  return () => {
    const now = performance.now()
    diagnostics(now, !panel.hidden)
    if (panel.hidden) return
    bubbles()
    addons()
    if (hit.checked && !p.arena) {
      if (p.battle) drawMenuGeometry(c, p.battle)
      else if (!p.story.playing && !p.story.inventory.active)
        drawFieldGeometry(c, p.game.world, mapCamera(p.game))
    }
    const switched = revision !== tr.version
    if (stopped !== p.paused || switched) {
      stopped = p.paused
      pause.textContent = tr.t(stopped ? 'tools.run' : 'site.paused')
    }
    if (switched) {
      revision = tr.version
      const old = enemy.value || trial.value
      enemy.replaceChildren(...Array.from(trial.options, (o) => new Option(o.text, o.value)))
      enemy.value = old
      populate()
    }
    if (prior !== p.encounterId) {
      prior = enemy.value = p.encounterId
      populate()
      index = -1
    }
    if (p.waveIndex !== index) {
      index = p.waveIndex
      if (enemy.value === p.encounterId) wave.selectedIndex = index
    }
    story.refresh(now)
    stats(now)
    tape()
  }
}
