/** @file 浏览器宿主。这里只处理输入、绘制和浏览器存储。 */
import { Player, populateLanguages, startPacked } from 'project-ultra/player'
import { createTheme } from 'project-ultra/kit'
import { project as original } from './project.ts'
import type { Project } from 'project-ultra'
import { drawMap } from './map.ts'

const canvas = document.querySelector('canvas')!
declare const __PACKED__: boolean
const create = (project: Project) => new Player(canvas, project, createTheme({ drawMap }))
if (__PACKED__) void startPacked(original, create, mount)
else mount(create(original))

function mount(player: Player) {
  const project = player.project
  const language = document.querySelector('select')!
  const tr = player.i18n
  const slot = 'ultra:' + project.id
  const notice = document.querySelector('output')!
  let hide = 0

  function localize() {
    tr.use(language.value)
    document.documentElement.lang = tr.locale
    document.title = tr.t('title')
    document
      .querySelectorAll<HTMLElement>('[data-text]')
      .forEach((el) => (el.textContent = tr.t(el.dataset.text!)))
    language.blur()
  }
  language.onchange = localize
  populateLanguages(
    language,
    tr,
    new URLSearchParams(location.search).get('lang'),
    Object.keys(project.locales!),
  )
  localize()

  for (const button of document.querySelectorAll<HTMLElement>('[data-key]'))
    player.input.bindButton(button, button.dataset.key!)
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-store]')) {
    button.onclick = () => {
      const save = button.dataset.store === 'save'
      try {
        if (save) localStorage.setItem(slot, JSON.stringify(player.game.save()))
        else if (!player.restore(JSON.parse(localStorage.getItem(slot) ?? 'null'))) throw Error()
        notice.textContent = tr.t(save ? 'saved' : 'loaded')
      } catch {
        notice.textContent = tr.t('error')
      }
      clearTimeout(hide)
      hide = window.setTimeout(() => (notice.textContent = ''), 2200)
      button.blur()
    }
  }
  player.start((p) => {
    const state =
      p.battle?.stage ?? p.story.inventory.active ?? (p.game.world.dialogue ? 'dialogue' : 'map')
    if (canvas.dataset.state !== state) canvas.dataset.state = state
  })
}
