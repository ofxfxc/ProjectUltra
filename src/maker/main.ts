/** @file 一幕剧场。可选的浏览器创作页，玩家版不引入编辑器和 ZIP 依赖。 */
import { drawEnemy } from '../kit/index.ts'
import { fitPixels, type Player } from '../player/index.ts'
import { matchLocale } from '../engine/index.ts'
import { languages } from './project/draft.ts'
import { original } from './example.ts'
import type { Kit } from './files.ts'
import { el, button, input, setText } from './editor/dom.ts'
import { cacheActions } from './editor/cache-panel.ts'
import { monitor } from './editor/monitor/panel.ts'
import { wirePanel } from './editor/wiring/panel.ts'
import { wireNavigator } from './editor/wiring/visit.ts'
import { supplyPanel } from './editor/supplies/panel.ts'
import { crewPanel } from './editor/crew/panel.ts'
import { artPanel } from './editor/art/panel.ts'
import { audition } from './editor/audition.ts'
import { FieldLog } from './editor/field-log.ts'
import { PickLog } from './editor/pick-log.ts'
import { RunPanel } from './editor/run-panel.ts'
import { Panel } from './editor/panel.ts'
import { files } from './editor/share.ts'
import { Stage, type Mode } from './editor/stage.ts'
import { Session } from './editor/state.ts'

const kit = JSON.parse(el('kit').textContent!) as Kit
const font = new FontFace('UltraPixel', 'url(data:font/woff2;base64,' + kit.font + ')')
document.fonts.add(font)
const mark = el<HTMLCanvasElement>('mark').getContext('2d')!
mark.scale(0.45, 0.45)
drawEnemy(mark, 0, 142, 113, 1.9, 0)
const book = new Session()
const lang = new URLSearchParams(location.search).get('lang')
if (lang) {
  const locale = matchLocale(languages, lang, book.draft.locale)
  if (locale)
    book.edit((d) => {
      d.locale = locale as typeof d.locale
    })
}
const panel = new Panel(book)
const picks = new PickLog()
const fieldLog = new FieldLog()
const stopSample = audition(book)
const frame = input('frame')
fitPixels(el('game'))
const stage = new Stage(
  el('game'),
  Array.from(document.querySelectorAll<HTMLElement>('[data-key]')),
  update,
)
const recordings = new RunPanel(
  book,
  panel.matrix,
  () => run('record'),
  (frame) => stage.seek(frame),
)
let painting = 0

function update(p: Player) {
  const r = p.waveRun,
    t = book.tr
  setText(el('view'), t(r?.done ? 'end' : p.paused ? 'pause' : 'playing'))
  const pause = button('pause')
  setText(pause, t(p.paused ? 'resume' : 'pause'))
  pause.disabled = !!r?.done
  trace.update(p)
  if (!r) {
    if (stage.mode === 'map' || stage.mode === 'world') fieldLog.update(book, p)
    picks.update(book, p.battle?.combat.agents)
    return
  }
  recordings.update(r, p.paused)
  const total = r.total ?? r.frames
  if (frame.max !== String(total)) frame.max = String(total)
  if (frame.value !== String(r.frames)) frame.value = String(r.frames)
  setText(el('counter'), r.frames + ' / ' + total + ' ' + t('frame'))
  button('step').disabled = r.done
  button('take').disabled = !r.canTakeOver
  const col = Math.floor(((r.arena.time - 0.36) * 1000) / book.score.beat)
  panel.matrix.beat(col >= 0 && col < 8 ? col : -1)
}

const preview = {
  story: ['listen', 'storyHelp'],
  map: ['mapTest', 'mapHelp'],
  battle: ['fight', 'combo'],
  look: ['fight', 'lookHelp'],
  waves: ['dodge', 'waveHelp'],
} as const

function view(live: boolean) {
  document.body.toggleAttribute('data-live', live)
  document.body.toggleAttribute('data-map', book.pane === 'map')
  const previewLook = !live && book.pane === 'look'
  document.body.toggleAttribute('data-look', previewLook)
  el('look-preview').hidden = !previewLook
  el('static').hidden = live
  el('live').hidden = !live
  el('touch').hidden = !live
  el('seeker').hidden =
    !live || !(stage.mode === 'waves' || stage.mode === 'demo' || stage.mode === 'record')
  const t = book.tr
  const sample = book.pane === 'waves' && original(book.score)
  button('demo').hidden = !sample
  button('test-load').hidden = !stage.trials.has(book.draft)
  const objects = book.pane === 'map' && book.board.editing
  const painting = book.pane === 'map' && book.board.floor.editing && book.page.map.ground
  const [action, help] = painting
    ? (['floor.test', 'floor.help'] as const)
    : objects
      ? (['piece.test', 'piece.help'] as const)
      : preview[book.pane]
  setText(button('try'), t(action))
  if (!live) {
    setText(el('view'), t('editor'))
    const group = book.pane === 'battle' && book.draft.foes?.length
    const gate = book.sample.transition
    if (gate) {
      setText(el('hint'), t(gate.after ? 'gate.afterHelp' : 'gate.beforeHelp'))
      return
    }
    const focus = book.sample.action
    const custom = book.pane === 'battle' && book.role().actSet
    setText(
      el('hint'),
      t(
        focus
          ? focus.list === 'statuses'
            ? 'actBook.previewStatus'
            : 'actBook.preview'
          : sample
            ? 'sampleHelp'
            : custom
              ? 'actBook.how'
              : group
                ? 'cast.trial'
                : help,
      ),
    )
    return
  }
  const field = stage.mode === 'world' || stage.mode === 'map'
  setText(
    el('hint'),
    (field ? t(objects || painting ? 'piece.play' : 'start') + ' ' : '') + t('controls'),
  )
}

book.refresh = (full) => {
  stopSample()
  stage.stop()
  cancelAnimationFrame(painting)
  trace.edit()
  fieldLog.reset(book.draft)
  picks.reset(book.draft)
  panel.draw(full)
  view(false)
  recordings.reset()
  painting = requestAnimationFrame(() => {
    const pages = stage.still(book, book.pane, book.column)
    if (pages !== undefined) panel.look.preview(pages)
  })
}
function run(mode: Mode, resume = false) {
  stopSample()
  cancelAnimationFrame(painting)
  trace.reset()
  fieldLog.reset()
  picks.reset()
  const preview = mode === 'record' ? recordings.stored : undefined
  recordings.reset(true, preview)
  if (!stage.play(book, mode, resume, preview?.tape)) {
    book.refresh(false)
    setText(el('hint'), book.tr('trial.error'))
    return
  }
  view(true)
  const screen = el('stage')
  const rect = screen.getBoundingClientRect()
  if (rect.top < 0 || rect.bottom > innerHeight) screen.scrollIntoView({ block: 'start' })
}
button('play').onclick = () => run('world')
button('test-load').onclick = () => run('world', true)
button('try').onclick = () => run(book.pane === 'look' ? 'battle' : book.pane)
button('demo').onclick = () => run('demo')
button('stop').onclick = () => book.refresh(false)
button('pause').onclick = () => stage.pause()
button('restart').onclick = () => run(stage.mode ?? 'world')
button('take').onclick = () => stage.take()
button('step').onclick = () => stage.step()
frame.oninput = () => stage.seek(Number(frame.value))
function settle() {
  stopSample()
  if (stage.mode) book.refresh(false)
}
files(book, kit, settle)
crewPanel(book, settle)
supplyPanel(book, settle)
const openArt = artPanel(book, settle)
const signals = wirePanel(book, wireNavigator(book, panel.rules, openArt), settle)
const trace = monitor(book, panel.rules, signals)
setText(el('version'), 'ProjectUltra ' + kit.version)
cacheActions(book)
book.persist()
book.refresh(true)
void font
  .load()
  .then(() => {
    if (!stage.mode) book.refresh(false)
  })
  .catch(() => {})
