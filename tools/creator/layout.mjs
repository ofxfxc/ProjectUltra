/** @file 纸色阅读界面，文章、源码和索引共用。所有相对链接按当前页面计算。 */
import { escape, relative } from './code.mjs'

const nav = [
  [
    '开始  /  START',
    [
      ['README', '使用说明'],
      ['docs/QUICKSTART.en', 'English guide'],
      ['docs/QUICKSTART.ja', '日本語ガイド'],
      ['docs/PLAY', '剧情攻略'],
      ['docs/NIGHTLINE', '夜间回线制作笔记'],
    ],
  ],
  [
    '创作  /  CREATE',
    [
      ['docs/lesson/README', '第一课 · 小灯蛾的假条'],
      ['docs/MAKER', '一幕剧场'],
      ['MyGame', '修改示例工程'],
      ['docs/AUTHORING', '创建完整项目'],
      ['docs/CAMPAIGN', '连续剧情'],
      ['docs/WORLD', '地图、跟随和追击'],
      ['docs/CAMERA', '相机、三维投影与拾取'],
      ['docs/SCENES', '对白和过场'],
      ['docs/BATTLE', '战斗和弹幕'],
      ['docs/BUBBLES', '气泡和排版'],
    ],
  ],
  [
    '扩展  /  EXTEND',
    [
      ['docs/EVENTS', '事件与存档'],
      ['docs/SIGNALS', '事件索引 · Events'],
      ['docs/PLUGINS', '加载第三方插件'],
      ['MyPlugin', '修改回潮插件'],
      ['docs/API', 'API · 按名称检索'],
      ['docs/BUILD', '构建与优化'],
      ['docs/PERFORMANCE', '性能与开销'],
      ['docs/DEVELOPMENT', '调试与发布'],
    ],
  ],
  [
    '资源  /  ASSETS',
    [
      ['Assets', '素材目录'],
      ['docs/RESOURCES', '接入资源'],
      ['docs/SPRITES', '动画与图集'],
      ['docs/SOUND', '声音与配乐'],
      ['docs/I18N', '多语言'],
      ['docs/TILED', 'Tiled 地图'],
    ],
  ],
]
const copy = {
  'zh-CN': [
    '目录',
    '关闭目录',
    '工作台',
    '一幕剧场',
    '素材',
    '回到首页',
    '回到顶部',
    '搜索标题、事件、API 和文件名　/',
    '没有匹配项。试试 menu:open、Arena 或 气泡。',
  ],
  en: [
    'Guides',
    'Close',
    'Workshop',
    'Maker',
    'Assets',
    'Home',
    'Top',
    'Find a heading, event, API or file　/',
    'No match. Try menu:open or Arena.',
  ],
  ja: [
    '目次',
    '閉じる',
    'ワークショップ',
    '制作',
    '素材',
    'ホーム',
    '先頭へ',
    '見出し、イベント、API、ファイル名を検索　/',
    '該当なし。menu:open や Arena でお試しください。',
  ],
}

/** @brief 构造目录导航、键盘检索入口及正文区域。 */
export function layout(page, title, body, { version, commit }, code = false) {
  const lang = page.endsWith('.en.html') ? 'en' : page.endsWith('.ja.html') ? 'ja' : 'zh-CN'
  const [menu, close, studio, maker, assets, home, top, search, none] = copy[lang]
  const rel = (path) => relative(page, path)
  const link = (dest, label, extra = '') =>
    `<a href="${rel(dest)}"${dest === page ? ' aria-current="page"' : ''}${extra}>${label}</a>`
  const toc = nav
    .map(
      ([head, items]) =>
        `<h4>${head}</h4>` +
        items.map(([file, label]) => link('Manual/' + file + '.html', label)).join(''),
    )
    .join('\n')
  return `<!doctype html><html id="top" lang="${lang}"><head><meta charset="UTF-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${escape(title)} · ProjectUltra</title>
 <link rel="stylesheet" href="${rel('Manual/manual.css')}"></head><body>
 <header class="bar">${link('index.html', 'ProjectUltra')}<a href="#toc" id="open">${menu}</a>
 ${link('Manual/docs/API.html', 'API')}${link('Tools/Workshop.html', studio)}
 ${link('Tools/Maker.html', maker, ' class="wide"')}${link('Assets/index.html', assets, ' class="wide"')}</header>
 <div class="layout"><nav id="toc"><a id="close" href="#top">${close}　×</a>${toc}</nav>
 <article class="${code ? 'file' : page.endsWith('/SIGNALS.html') ? 'doc signals' : 'doc'}">
 <div class="lookup"><input id="search" type="search" placeholder="${search}" aria-label="${search}" spellcheck="false" autocomplete="off" aria-controls="ultra-search-results">
 <div id="ultra-search-results" data-empty="${none}" aria-live="polite"></div></div>
 ${body}
 <footer>${link('index.html', home)}<a href="#top">${top} ↑</a><span>${version}　·　${commit.slice(0, 7)}</span></footer>
 </article></div><script src="${rel('Manual/manual.js')}"></script></body></html>`
}
