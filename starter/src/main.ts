/** @file 浏览器宿主。这里只处理输入、绘制和浏览器存储。 */
import { bindControls } from './touch.ts'
import { mountFiles } from './transfer.ts'
import { mountTitle } from './front.ts'
import {
  Player,
  StoryProfile,
  fitPixels,
  localSlots,
  populateLanguages,
  startPacked,
} from 'project-ultra/player'
import { createTheme } from 'project-ultra/kit'
import { project as original, opening } from './project.ts'
import { worldCamera, type Project } from 'project-ultra'
import { mountCredits } from './about.ts'
import { drawMap } from './map.ts'

const canvas = document.querySelector('canvas')!
declare const __PACKED__: boolean
const create = (project: Project) => new Player(canvas, project, createTheme({ drawMap }))
if (__PACKED__) void startPacked(original, create, mount)
else mount(create(original))

function mount(player: Player) {
  fitPixels(canvas)
  const project = player.project
  const language = document.querySelector<HTMLSelectElement>('header select')!
  const tr = player.i18n
  const profile = opening ? new StoryProfile(project.id, { slots: opening.slots }) : undefined
  if (profile) profile.connect(player.extensions)
  else
    player.extensions.forStory((game, scope) => {
      game.checkpoints.connect(localSlots(project.id, 1), scope)
    })
  const notice = document.querySelector('output')!
  let hide = 0

  const credits = mountCredits(player)
  const files = mountFiles(player, !opening)
  function localize() {
    tr.use(language.value)
    notice.textContent = ''
    document.documentElement.lang = tr.locale
    document.title = tr.t('title')
    document
      .querySelectorAll<HTMLElement>('[data-text]')
      .forEach((el) => (el.textContent = tr.t(el.dataset.text!)))
    for (const el of document.querySelectorAll<HTMLElement>('[data-label]')) {
      const label = tr.t(el.dataset.label!)
      el.setAttribute('aria-label', label)
      if (el instanceof HTMLButtonElement) el.title = label
    }
    const home = document.querySelector<HTMLButtonElement>('#home')!
    home.title = tr.t('title.home')
    home.setAttribute('aria-label', home.title)
    credits()
    files.update()
    language.blur()
  }
  language.onchange = localize
  populateLanguages(
    language,
    tr,
    new URLSearchParams(location.search).get('lang') || profile?.locale,
    Object.keys(project.locales!),
  )
  localize()

  const controls = bindControls(player, !!profile)
  const update =
    opening && profile ? mountTitle(player, opening, profile, language, localize, files.open) : undefined
  if (!update)
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-store]')) {
      button.onclick = () => {
        const save = button.dataset.store === 'save'
        try {
          const archive = player.game.checkpoints
          if (save ? archive.save('menu', 0, true) !== 'saved' : !player.restore(archive.read(0)))
            throw Error()
          notice.textContent = tr.t(save ? 'saved' : 'loaded')
        } catch {
          notice.textContent = tr.t('error')
        }
        clearTimeout(hide)
        hide = window.setTimeout(() => (notice.textContent = ''), 2200)
        button.blur()
      }
    }
  const pause = document.querySelector<HTMLButtonElement>('[data-key="pause"]')!
  const sound = document.querySelector<HTMLButtonElement>('[data-key="mute"]')!
  player.start((p) => {
    update?.()
    controls()
    if (pause.ariaPressed !== String(p.paused)) pause.ariaPressed = String(p.paused)
    if (sound.ariaPressed !== String(p.sound)) sound.ariaPressed = String(p.sound)
    // 保留既有 data-state 读法。data-stage 单独区分叠加活动、分镜与普通对白。
    const w = p.game.world
    const state = p.battle?.stage ?? p.story.inventory.active ?? (w.speaking ? 'dialogue' : 'map')
    const stage = p.stage
    if (canvas.dataset.stage !== stage) canvas.dataset.stage = stage
    const line = String(w.lineRevision)
    if (canvas.dataset.line !== line) canvas.dataset.line = line
    const shop = w.shop ?? ''
    if (canvas.dataset.shop !== shop) canvas.dataset.shop = shop
    const focus = stage === 'map' ? (w.nearby?.id ?? '') : ''
    if (canvas.dataset.nearby !== focus) canvas.dataset.nearby = focus
    if (canvas.dataset.state !== state) canvas.dataset.state = state
    const activity = p.activity?.id ?? ''
    if (canvas.dataset.activity !== activity) canvas.dataset.activity = activity
    if (canvas.dataset.room !== w.room.id) canvas.dataset.room = w.room.id
    const d = worldCamera(w)?.director
    if (canvas.dataset.camera !== d?.current) {
      if (d) canvas.dataset.camera = d.current
      else delete canvas.dataset.camera
    }
    if (canvas.hasAttribute('data-moving') !== !!d?.rig.moving)
      canvas.toggleAttribute('data-moving', !!d?.rig.moving)
  })
}
