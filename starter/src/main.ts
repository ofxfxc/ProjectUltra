/** @file 浏览器宿主。这里只处理输入、绘制和浏览器存储。 */
import { Player } from 'project-ultra/player'
import { createTheme, drawHarbor, drawCast, drawPrompt } from 'project-ultra/kit'
import { project } from './project.ts'

const canvas = document.querySelector('canvas')!
const player = new Player(
  canvas,
  project,
  createTheme({
    drawMap(c, g, t) {
      drawHarbor(c, t, g.world.has('safe') ? 1 : g.world.has('quiet') ? 0 : 0.66)
      drawCast(c, g, t)
      drawPrompt(c, g)
    },
  }),
)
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
const preferred = new URLSearchParams(location.search).get('lang') ?? project.locale!
if (Array.from(language.options).some((o) => o.value === preferred)) language.value = preferred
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
