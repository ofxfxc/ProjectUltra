/** @file 报告只写入路线指定的画布和状态。相对路径均由工具生成。 */
import { csv } from '../../src/maker/publish/csv.ts'
import { display } from '../../src/maker/publish/credits.ts'
import { fields } from './plan.ts'

const escape = (s) =>
  display(String(s))
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const pad = (n) => String(n).padStart(2, '0')
/** @brief 1 开始的画面编号转为第一帧 00:00:00 的时间码。末两位为帧。 */
export function timecode(n) {
  const f = Math.max(0, n - 1)
  return pad(Math.floor(f / 3600)) + ':' + pad(Math.floor(f / 60) % 60) + ':' + pad(f % 60)
}
function input(step) {
  return step.button
    ? '#' + step.button
    : step.keys?.map((k) => (step.carry?.includes(k) ? '↳ ' + k : k)).join(' + ') || '—'
}
/** @brief 记录每一步末尾和每次观察到的状态变化。CSV 适合筛选，精确值取 walk.json。 */
export function tables(run) {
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

function header(n) {
  return '<span class="number">' + pad(n) + '</span>'
}
function jump(run, frame) {
  const time = '<time>' + timecode(frame) + '</time>'
  if (!run.movie) return time
  return (
    '<a href="play.mp4#t=' + ((frame - 1) / 60).toFixed(3) + '" title="从这里播放">' + time + ' ▶</a>'
  )
}
function figure(shot, entry, n, run) {
  const { state: s, step } = entry
  const mark = [s.room, s.stage, s.activity, s.focus, s.camera]
    .filter(Boolean)
    .map((t) => '<code>' + escape(t) + '</code>')
    .join(' ')
  const file = 'screens/' + shot.file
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
    jump(run, shot.frame) +
    '</p><h3>' +
    escape(shot.title) +
    '</h3>' +
    (shot.note ? '<p>' + escape(shot.note) + '</p>' : '') +
    (entry.error ? '<p role="alert">' + escape(entry.error) + '</p>' : '') +
    '<p class="step">' +
    escape(input(step) === '—' ? '等待' : input(step)) +
    '　' +
    Math.max(0, entry.to - entry.from + 1) +
    ' 帧 · 第 ' +
    entry.index +
    ' 步</p><p class="tags">' +
    mark +
    '</p><details><summary>SHA-256</summary><code>' +
    escape(shot.sha256) +
    '</code></details></div></article>'
  )
}
/** @brief 相册不含 JavaScript，不嵌入被测游戏。模板中的用户内容一律作为纯文本。 */
export function album(run, style) {
  const shots = new Map(run.shots.map((s, i) => [s.index, [s, i + 1]]))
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
    if (shot) parts.push(figure(shot[0], entry, shot[1], run))
  }
  const lang = escape(run.locale)
  return (
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; style-src \'unsafe-inline\'; base-uri \'none\'"><title>' +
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
    ' 步　 ·　' +
    run.shots.length +
    ' 张画面　 ·　' +
    timecode(run.frame + 1) +
    '　 ·　60 fps</p>' +
    (run.error ? '<p role="alert">' + escape(run.error) + '</p>' : '') +
    '</div></header>' +
    '<main>' +
    (run.movie
      ? '<p class="links"><a href="play.mp4">▶ 播放完整录像</a><span>点画面旁的时间码，从该处播放。</span></p>'
      : '') +
    (nav.length ? '<nav aria-label="章节">' + nav.join('') + '</nav>' : '') +
    parts.join('') +
    '<footer><h2>复核记录</h2><p>以下数据仅对应本次输入经过的游戏画布。时间码为分、秒和帧，画面从第 1 帧开始编号。浏览器按钮、系统弹窗和未走到的分支需另行核查。请勿以此替代授权、平台审查或出版审批。</p><p>Chromium ' +
    escape(run.browser) +
    ' · ' +
    run.frame +
    ' 帧　/　HTML SHA-256</p><code>' +
    escape(run.html) +
    '</code><p class="links"><a href="steps.csv">步骤表</a> <a href="changes.csv">画面状态</a> <a href="walk.json">详细记录</a> <a href="route.json">输入路线</a> <a href="#home">回到顶部 ↑</a></p></footer></main></html>'
  )
}
