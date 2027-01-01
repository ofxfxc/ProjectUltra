/** @file 工具包的离线入口。随附路线只用校验后的序号生成路径，标题作为文本显示。 */
import { readFile } from 'node:fs/promises'
import { languages, labels } from './text.mjs'
const read = (file) => readFile(new URL(file, import.meta.url), 'utf8')
const escape = (v) =>
  v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const routePath = (i) => 'Routes/' + String(i + 1).padStart(2, '0') + '.json'

export async function home(version, game, routes) {
  const [css, mark, js] = await Promise.all(['page.css', 'reel.svg', 'language.js'].map(read))
  const view = (locale, i) => {
    const t = (key) => escape(labels[key][i])
    const a = (path, key, main = false) =>
      `<a ${main ? 'class="btn" ' : ''}href="${path}.html?lang=${locale}">${t(key)}</a>`
    const routeList = routes
      .map(
        ({ title }, r) =>
          `<li><a href="${routePath(r)}" download><span>${String(r + 1).padStart(2, '0')}</span>${escape(title || routePath(r))}</a></li>`,
      )
      .join('')
    return `<main data-lang="${locale}" lang="${locale}"${i ? ' hidden' : ''}>
  <div class="hero"><div><small>${t('title')}</small>
  <h1>${t(routes.length ? 'sampleHeading' : 'heading')}</h1>
  <p>${t(routes.length ? 'demo' : game ? 'included' : 'intro')}</p>
  <div class="links">${game ? a('Demo', 'sample', true) + a('Game', 'play') : a('Recorder', 'start', true)}</div></div>${mark.replaceAll('LOCALE', locale)}</div>
  <div class="tiles">
  <section class="tile">
  <h2>${t(game ? 'record' : 'keys')}</h2>
  <p>${t(game ? 'intro' : 'controls')}</p>
  <ul>${[
    ['F7', 'pause'],
    ['F8', 'mark'],
    ['.', 'step'],
  ]
    .map(([key, label]) => `<li><kbd>${key}</kbd>${t(label)}</li>`)
    .join('')}</ul>
  ${game ? a('Recorder', 'start') : '<p>' + t('preserve') + '</p>'}
  </section>
  <section class="tile"><h2>${t('launch')}</h2><p>${t('about')}</p>
  <ul class="steps">${['one', 'two', 'three'].map((key, n) => `<li><span>0${n + 1}</span>${t(key)}</li>`).join('')}</ul>
  <a href="Planner.html">${t('launchLink')}</a></section>
  </div>
  ${routes.length ? `<section class="list"><h2>${t('choices')}</h2><p>${t('captions')}</p><ol>${routeList}</ol></section>` : ''}
  ${game ? `<p>${t('controls')}</p><p>${t('preserve')}</p>` : ''}
  <p class="tip">${t('trusted')} ${game ? t('gameRights') : ''}</p>
  <footer><div class="links"><a href="LICENSE.txt">${t('legal')}</a><a href="fflate.txt">fflate</a><a href="SHA256SUMS" download>${t('check')}</a></div>
  <code>ProjectUltra · ${escape(version)}</code></footer>
  </main>`
  }
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>ProjectUltra · Tools</title><style>${css}</style>
 <body><header><b>ProjectUltra <span>v${escape(version)}</span></b>
 <select id="language" aria-label="语言 / Language / 言語"><option value="zh-CN">简体中文</option><option value="en">English</option><option value="ja">日本語</option></select>
 </header>${languages.map(view).join('')}<script>${js}</script></body></html>\n`
}
