import { Player, type Mode } from './player/index.ts'
import { project } from './example/project.ts'
import { drawEnemy } from './example/moth.ts'
import { drawParty } from './example/party.ts'
import { drawMap } from './example/map.ts'

const get = (id: string) => document.getElementById(id)!
const screen = get('screen')
const game = new Player(document.querySelector('canvas')!, project, {
  drawEnemy,
  drawParty,
  drawMap,
  colors: ['#42eaff', '#ff56b1', '#63f4a6'],
})
const modes = document.querySelectorAll<HTMLButtonElement>('[data-mode]')
const key = 'ultra:' + project.id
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
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(game.game.save()))
    toast(game.battle ? '已保存战前进度' : '已存档')
  } catch {
    toast('浏览器禁止写入存档')
  }
}

function load() {
  try {
    const data = localStorage.getItem(key)
    const loaded = data && game.game.restore(JSON.parse(data))
    if (loaded) game.pause(false)
    toast(loaded ? '已读取存档' : '没有可用的存档')
  } catch {
    toast('无法读取存档')
  }
}

async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await screen.requestFullscreen()
  } catch {
    toast('当前浏览器不支持全屏')
  }
}

for (const button of modes) button.onclick = () => change(button.dataset.mode as Mode)
for (const b of document.querySelectorAll<HTMLElement>('[data-key]'))
  game.input.bindButton(b, b.dataset.key!)
get('save').onclick = save
get('load').onclick = load
get('audio').onclick = () => game.input.tap('mute')
get('pause').onclick = () => game.pause(!game.paused)
get('reset').onclick = () => {
  game.reset()
  toast('已重置当前模式')
}
get('full').onclick = fullscreen
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  if (e.code === 'KeyF') void fullscreen()
  if (game.mode === 'world' && e.code === 'Digit1') save()
  if (game.mode === 'world' && e.code === 'Digit2') load()
})

change('battle')
let last = ''
game.start((p) => {
  const stage =
    p.battle?.stage ?? (p.mode === 'practice' ? 'practice' : p.game.world.dialogue ? 'dialogue' : 'map')
  const id = [
    p.mode,
    stage,
    p.paused,
    p.sound,
    p.waveIndex,
    p.battle?.combat.actor,
    p.game.world.room.id,
  ].join('/')
  if (last === id) return
  last = id
  screen.dataset.state = id
  screen.dataset.touch =
    stage === 'wave' || stage === 'practice'
      ? 'dodge'
      : stage === 'map' || stage === 'dialogue'
        ? 'move'
        : 'menu'
  get('toggle').setAttribute('d', p.paused ? 'M6 4l13 8-13 8z' : 'M6 4h3v16H6zM15 4h3v16h-3z')
  get('sound').setAttribute('d', p.sound ? 'M16 8q4 4 0 8m3-11q7 7 0 14' : 'M17 9l5 6m-5 0 5-6')
})
