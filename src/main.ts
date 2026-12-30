import { Player, fitPixels, type Mode, unlock, startPacked } from './player/index.ts'
import { project as original } from './example/project.ts'
import { tideCover } from './example/tide/cover.ts'
import { tideEdition } from './example/tide/edition.ts'
import { nightEdition } from './example/relay/edition.ts'
import { nightCover } from './example/relay/cover.ts'
import { theme } from './example/theme.ts'
import { drawCover } from './example/map.ts'
import { inspector } from './workshop/inspector.ts'
import type { Project } from './engine/index.ts'
import { settings } from './settings.ts'

declare const __WORKSHOP__: boolean
declare const __PACKED__: boolean

const night = document.documentElement.dataset.scenario === 'nightline'
const tide = document.documentElement.dataset.scenario === 'tidefold'
const project = night ? nightEdition(original) : tide ? tideEdition(original) : original
const adventure = document.documentElement.dataset.edition === 'game'
const get = (id: string) => document.getElementById(id)!
const screen = get('screen')
const create = (content: Project) => new Player(document.querySelector('canvas')!, content, theme)
if (__PACKED__) void startPacked(project, create, mount)
else mount(create(project))

function mount(game: Player) {
  fitPixels(game.canvas)
  game.extensions.forStory((host, scope) => {
    const attach = () => {
      if (host.world.room.id === 'tidefold') host.world.scene.own(game.input.bindKey('KeyV', 'next'))
    }
    scope.on('room:enter', attach)
    attach()
  })
  const modes = document.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const trial = get('trial') as HTMLSelectElement
  for (const [id, b] of Object.entries(game.project.encounters)) {
    trial.add(new Option(b.enemies.map((e) => e.name).join(' / '), id))
  }
  trial.onchange = () => {
    unlock()
    game.selectEncounter(trial.value)
    trial.blur()
  }
  get('bag').onclick = () => game.input.tap('menu')
  const { save, load, selectLanguage } = settings(game, toast, () => {
    start()
    change('world')
  })

  const inspect = __WORKSHOP__ ? inspector(game, change, toast, selectLanguage) : undefined

  let timer = 0

  function toast(msg: string) {
    get('toast').textContent = msg
    get('toast').hidden = false
    clearTimeout(timer)
    timer = window.setTimeout(() => (get('toast').hidden = true), 1800)
  }

  function change(mode: Mode) {
    game.switchMode(mode)
    modes.forEach((button) => button.setAttribute('aria-pressed', String(mode === button.dataset.mode)))
    get('saves').hidden = mode !== 'world'
    get('version').hidden = mode === 'world'
    trial.hidden = mode === 'world'
    get('middle').style.visibility = mode === 'world' ? 'visible' : 'hidden'
  }

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await screen.requestFullscreen()
    } catch {
      toast(game.i18n.t('site.unsupported'))
    }
  }

  for (const button of modes)
    button.onclick = () => {
      unlock()
      change(button.dataset.mode as Mode)
    }
  game.input.bindPad(get('direction'))
  const padButtons = Array.from(document.querySelectorAll<HTMLElement>('[data-key]'))
  for (const b of padButtons)
    if (['back', 'ok', 'menu'].includes(b.dataset.key!)) game.input.bindButton(b, b.dataset.key!)
  get('audio').onclick = () => game.input.tap('mute')
  get('pause').onclick = () => game.pause(!game.paused)
  get('reset').onclick = () => {
    game.reset()
    toast(game.i18n.t('site.restarted'))
  }
  get('full').onclick = fullscreen
  window.addEventListener('keydown', (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.repeat ||
      e.isComposing ||
      (e.target instanceof HTMLElement &&
        (e.target.isContentEditable || e.target.matches('input,textarea,select')))
    )
      return
    if (e.code === 'KeyF') void fullscreen()
    if (started && game.mode === 'world' && e.code === 'Digit1') save()
    if (started && game.mode === 'world' && e.code === 'Digit2') load()
  })

  change(adventure ? 'world' : 'battle')
  let started = false
  let last = ''
  function start() {
    if (started) return
    started = true
    get('title').hidden = true
    unlock()
    game.input.clear()
    game.pause(false)
    game.start(update)
  }
  function update(p: Player) {
    selectLanguage.sync()
    inspect?.()
    const activity = p.activity?.id ?? ''
    const stage = activity
      ? 'activity'
      : (p.battle?.stage ??
        (p.mode === 'practice'
          ? 'practice'
          : p.story.playing
            ? 'scene'
            : (p.story.inventory.active ?? (p.game.world.dialogue ? 'dialogue' : 'map'))))
    const id = [
      p.mode,
      stage,
      p.paused,
      p.sound,
      p.waveIndex,
      p.battle?.combat.actor,
      p.game.world.room.id,
    ].join('/')
    for (const button of padButtons) {
      const active = p.input.held.has(button.dataset.key!)
      if (active !== button.hasAttribute('data-held')) button.toggleAttribute('data-held', active)
    }
    const focus = stage === 'map' ? (p.game.world.nearby?.id ?? '') : ''
    const state = [id, activity, focus, p.game.world.lineRevision].join('|')
    if (last === state) return
    last = state
    screen.dataset.activity = activity
    screen.dataset.stage = stage
    screen.dataset.nearby = focus
    screen.dataset.line = String(p.game.world.lineRevision)
    screen.dataset.state = id
    screen.dataset.touch =
      stage === 'wave' || stage === 'practice'
        ? 'dodge'
        : p.mode === 'world' && !p.battle && stage === 'map'
          ? 'move'
          : 'menu'
    get('toggle').setAttribute('d', p.paused ? 'M6 4l13 8-13 8z' : 'M6 4h3v16H6zM15 4h3v16h-3z')
    get('sound').setAttribute('d', p.sound ? 'M16 8q4 4 0 8m3-11q7 7 0 14' : 'M17 9l5 6m-5 0 5-6')
  }

  if (adventure) {
    const canvas = document.querySelector('canvas')!
    const ctx = canvas.getContext('2d')!
    get('title').hidden = false
    const intro = (now: number) => {
      if (started) return
      game.input.poll(0)
      if (game.input.pressed.has('ok')) return start()
      if (game.input.pressed.has('menu') && !get('continue').hidden) load()
      game.input.endStep()
      if (night) nightCover(ctx, now * 0.001)
      else if (tide) tideCover(ctx, now * 0.001)
      else drawCover(ctx, now * 0.001)
      requestAnimationFrame(intro)
    }
    requestAnimationFrame(intro)
    get('begin').onclick = start
    window.addEventListener('keydown', (e) => {
      if (
        started ||
        (get('settings') as HTMLDialogElement).open ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.isComposing
      )
        return
      if (
        e.target instanceof HTMLButtonElement &&
        !e.defaultPrevented &&
        (e.code === 'Enter' || e.code === 'Space')
      )
        return
      if (['KeyZ', 'Space', 'Enter'].includes(e.code)) {
        if (e.target === get('continue')) load()
        else start()
      } else if (e.code === 'Digit2') load()
      game.input.clear()
    })
  } else {
    started = true
    game.start(update)
  }
}
