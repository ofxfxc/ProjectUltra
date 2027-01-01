/** @file 报告只写入路线指定的画布和状态。相对路径均由工具生成。 */
import { csv } from '../../src/maker/publish/csv.ts'
import { display } from '../../src/maker/publish/credits.ts'
import { labels, language, type Labels } from './labels.ts'
import { fields, type Visible, type Step } from './plan.ts'

interface Event {
  frame: number
  state: Visible
}
interface Entry {
  index: number
  from: number
  to: number
  step: Step
  state: Visible
  error?: string
}
interface Still {
  index: number
  frame: number
  file: string
  title: string
  note?: string
  sha256: string
}
/** @brief 以 1 为起点的帧号和步骤号。changes 中第 0 帧为开机时的状态。 */
export interface Walk extends Event {
  format: 'ultra.walk/1'
  title: string
  locale: string
  html: string
  browser?: string
  steps: Entry[]
  shots: Still[]
  changes: Event[]
  movie?: { file: string; frames: number; fps: number; rate: number; sha256: string }
  error?: string
}

const escape = (s: unknown) =>
  display(String(s))
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const pad = (n: number) => String(n).padStart(2, '0')
/** @brief 1 开始的画面编号转为第一帧 00:00:00 的时间码。末两位为帧。 */
export function timecode(n: number) {
  const f = Math.max(0, n - 1)
  return pad(Math.floor(f / 3600)) + ':' + pad(Math.floor(f / 60) % 60) + ':' + pad(f % 60)
}
/** @brief 用箭头区分上一段延续的按键和本步新按的按键。 */
export function input(step: Step) {
  return step.button
    ? '#' + step.button
    : step.keys?.map((k) => (step.carry?.includes(k) ? '↳ ' + k : k)).join(' + ') || '—'
}
/** @brief 记录每一步末尾和每次观察到的状态变化。CSV 适合筛选，精确值取 walk.json。 */
export function tables(run: Walk) {
  const shots = new Map(run.shots.map((s) => [s.index, s]))
  const index = csv([
    ['step', 'from', 'to', 'input', 'chapter', 'shot', 'file', 'sha256', 'note', ...fields, 'error'],
    ...run.steps.map(({ index, from, to, step, state, error }) => {
      const s = shots.get(index)
      return [
        String(index),
        from <= to ? timecode(from) : '',
        timecode(to),
        input(step),
        step.chapter ?? '',
        s?.title ?? '',
        s?.file ?? '',
        s?.sha256 ?? '',
        s?.note ?? '',
        ...fields.map((k) => state[k]),
        error ?? '',
      ]
    }),
  ])
  const events = csv([
    ['frame', 'time', ...fields],
    ...run.changes.map(({ frame, state }) => [
      String(frame),
      timecode(frame),
      ...fields.map((k) => state[k]),
    ]),
  ])
  return { index, events }
}

function header(n: number) {
  return '<span class="number">' + pad(n) + '</span>'
}
function jump(run: Walk, frame: number, t: Labels) {
  const time = '<time>' + timecode(frame) + '</time>'
  if (!run.movie) return time
  return (
    '<a href="play.mp4#t=' +
    ((frame - 1) / 60).toFixed(3) +
    '" title="' +
    t.watch +
    '">' +
    time +
    ' ▶</a>'
  )
}
function figure(shot: Still, entry: Entry, n: number, run: Walk, t: Labels) {
  const { state: s, step } = entry
  const mark = [s.room, s.stage, s.activity, s.focus, s.camera]
    .filter(Boolean)
    .map((t) => '<code>' + escape(t) + '</code>')
    .join(' ')
  const file = 'screens/' + escape(shot.file)
  return (
    '<article id="s' +
    n +
    '"><a href="' +
    file +
    '"><img width="768" height="432" loading="lazy" src="' +
    file +
    '" alt="' +
    escape(shot.title) +
    '"></a><div><p class="cap">' +
    header(n) +
    jump(run, shot.frame, t) +
    '</p><h3>' +
    escape(shot.title) +
    '</h3>' +
    (shot.note ? '<p>' + escape(shot.note) + '</p>' : '') +
    (entry.error ? '<p role="alert">' + escape(entry.error) + '</p>' : '') +
    '<p class="step">' +
    escape(input(step) === '—' ? t.idle : input(step)) +
    '　' +
    Math.max(0, entry.to - entry.from + 1) +
    ' ' +
    t.frames +
    ' · ' +
    t.step +
    ' ' +
    entry.index +
    '</p><p class="tags">' +
    mark +
    '</p><details><summary>SHA-256</summary><code>' +
    escape(shot.sha256) +
    '</code></details></div></article>'
  )
}
/** @brief 相册不含 JavaScript，不嵌入被测游戏。模板中的用户内容一律作为纯文本。 */
export function album(
  run: Walk,
  style: string,
  locale = run.locale,
  profile = false,
  trailer?: { poster?: { frame: number } },
  words = false,
) {
  const t = labels(locale)
  const shots = new Map(run.shots.map((s, i) => [s.index, [s, i + 1] as const]))
  let chapters = 0
  const nav = [],
    parts = []
  for (const entry of run.steps) {
    if (entry.step.chapter) {
      const title = escape(entry.step.chapter)
      const id = 'c' + ++chapters
      nav.push('<a href="#' + id + '">' + header(chapters) + title + '</a>')
      parts.push(
        '<h2 id="' +
          id +
          '">' +
          header(chapters) +
          title +
          ' <time>' +
          timecode(entry.from) +
          '</time></h2>',
      )
    }
    const shot = shots.get(entry.index)
    if (shot) parts.push(figure(shot[0], entry, shot[1], run, t))
  }
  const lang = escape(run.locale)
  return (
    '<!doctype html><html lang="' +
    language(locale) +
    '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; style-src \'unsafe-inline\'; base-uri \'none\'"><title>' +
    escape(run.title) +
    ' · ProjectUltra</title><style>' +
    style +
    '</style>' +
    '<header id="home"><div><div class="band"><b>◈　ProjectUltra</b><span>PLAYTEST　/　' +
    lang +
    '</span></div>' +
    '<h1>' +
    escape(run.title) +
    '</h1><p class="summary">' +
    run.steps.length +
    ' ' +
    t.steps +
    '　 ·　' +
    run.shots.length +
    ' ' +
    t.shots +
    '　 ·　' +
    timecode(run.frame + 1) +
    '　 ·　60 fps</p>' +
    (run.error ? '<p role="alert">' + escape(run.error) + '</p>' : '') +
    '</div></header>' +
    '<main>' +
    (words
      ? '<p class="links"><a href="words.html">' +
        t.words +
        ' →</a><a href="words.csv">CSV</a><a href="words.json">JSON</a></p>'
      : '') +
    (profile ? '<p class="links"><a href="timings.html">' + t.timings + ' →</a></p>' : '') +
    (trailer
      ? '<p class="links"><a href="trailer.mp4">▶ ' +
        t.trailer +
        '</a><a href="trailer.json">JSON</a>' +
        (trailer.poster ? '<a href="poster.png">PNG</a>' : '') +
        '</p>'
      : '') +
    (run.movie
      ? '<p class="links"><a href="play.mp4">▶ ' + t.movie + '</a><span>' + t.jump + '</span></p>'
      : '') +
    (nav.length ? '<nav aria-label="' + t.chapters + '">' + nav.join('') + '</nav>' : '') +
    parts.join('') +
    '<footer><h2>' +
    t.records +
    '</h2><p>' +
    t.note +
    '</p><p>' +
    (run.browser ? 'Chromium ' + escape(run.browser) : t.device) +
    ' · ' +
    run.frame +
    ' ' +
    t.frames +
    '　/　HTML SHA-256</p><code>' +
    escape(run.html) +
    '</code><p class="links"><a href="steps.csv">' +
    t.index +
    '</a> <a href="changes.csv">' +
    t.states +
    '</a> <a href="walk.json">' +
    t.details +
    '</a> <a href="route.json">' +
    t.route +
    '</a> <a href="#home">' +
    t.top +
    ' ↑</a></p></footer></main></html>'
  )
}
