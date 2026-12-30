/** @file 纸色阅读界面，文章、源码和索引共用。所有相对链接按当前页面计算。 */
import { escape, relative } from './code.mjs'
import { languages, nav, phrases } from './contents.mjs'

/** @brief 构造目录、键盘检索入口和正文。即使禁用了脚本，链接与各篇原文仍然可读。 */
export function layout(page, title, body, { version, commit }, code = false) {
  const lang = page.endsWith('.en.html') ? 'en' : page.endsWith('.ja.html') ? 'ja' : 'zh-CN'
  const at = languages.indexOf(lang)
  const label = (id) => `<span data-label="${id}">${escape(phrases[id][at])}</span>`
  const rel = (path) => relative(page, path)
  const link = (dest, content, extra = '') =>
    `<a href="${rel(dest)}"${dest === page ? ' aria-current="page"' : ''}${extra}>${content}</a>`
  const toc = nav
    .map(
      ([head, items]) =>
        `<h4>${label(head)}</h4>` +
        items.map((file) => link('Manual/' + file + '.html', label(file))).join(''),
    )
    .join('\n')
  const search = escape(phrases.search[at])
  const note =
    code || /\/(?:SIGNALS|lesson\/README)\.html$/.test(page)
      ? ''
      : `<small id="body-language" hidden>${label('body-' + lang)}</small>`
  return `<!doctype html><html id="top" lang="${lang}"><head><meta charset="UTF-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${escape(title)} · ProjectUltra</title>
 <link rel="stylesheet" href="${rel('Manual/manual.css')}"></head><body>
 <header class="bar">${link('index.html', 'ProjectUltra')}<a href="#toc" id="open">${label('menu')}</a>
 ${link('Manual/docs/API.html', 'API')}${link('Tools/Workshop.html', label('studio'))}
 ${link('Tools/Maker.html', label('maker'), ' class="wide"')}${link('Assets/index.html', label('assets'), ' class="wide"')}</header>
 <div class="layout"><nav id="toc"><a id="close" href="#top">${label('close')}</a>
 <label class="language">${label('language')}<select id="ui-lang">
 <option value="zh-CN">简体中文</option><option value="en">English</option><option value="ja">日本語</option></select></label>
 ${toc}</nav>
 <article class="${code ? 'file' : page.endsWith('/SIGNALS.html') ? 'doc signals' : 'doc'}">
 <div class="lookup"><input id="search" type="search" placeholder="${search}" aria-label="${search}" spellcheck="false" autocomplete="off" aria-controls="ultra-search-results">
 <div id="ultra-search-results" data-empty="${escape(phrases.none[at])}" aria-live="polite"></div></div>
 ${note}<div class="reading" lang="${lang}">${body}</div>
 <footer>${link('index.html', label('home'))}<a href="#top">${label('top')} ↑</a><span>${version}　·　${commit.slice(0, 7)}</span></footer>
 </article></div><script src="${rel('Manual/manual.js')}"></script></body></html>`
}
