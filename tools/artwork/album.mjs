/** @file 审阅页与素材分开。故意保留全部画幅说明，方便在离线电脑上核对交付物。 */
import { readFile } from 'node:fs/promises'

const titles = {
  header: ['商店页头', 'Store header', 'ストアヘッダー'],
  small: ['小胶囊', 'Small capsule', '小型カプセル'],
  main: ['主胶囊', 'Main capsule', 'メインカプセル'],
  vertical: ['竖版封面', 'Vertical capsule', '縦長カプセル'],
  background: ['商店背景 · 可选', 'Page background · optional', 'ストア背景・任意'],
  capsule: ['库封面', 'Library capsule', 'ライブラリカプセル'],
  banner: ['库页头', 'Library header', 'ライブラリヘッダー'],
  hero: ['库主图 · 无字', 'Library hero · text free', 'ライブラリヒーロー・文字なし'],
  logo: ['透明标题', 'Transparent logo', '透過ロゴ'],
  shortcut: ['快捷方式', 'Shortcut', 'ショートカット'],
  app: ['应用图标', 'App icon', 'アプリアイコン'],
  cover: ['itch.io 封面', 'itch.io cover', 'itch.io カバー'],
}
const triple = (list) => list.map((t, i) => '<span data-lang="' + i + '">' + t + '</span>').join('')
const t = (...s) => triple(s)
function figure(row) {
  const { file, id, width, height, locale } = row
  const text = triple(titles[id])
  const image = (w) =>
    `<img src="${file}" width="${w}" height="${Math.round((w * height) / width)}" alt="" loading="lazy">`
  const preview =
    id === 'small'
      ? '<div class="samples">' + image(120) + image(184) + '</div>'
      : id === 'shortcut' || id === 'app'
        ? '<div class="samples">' + image(16) + image(32) + image(48) + '</div>'
        : ''
  return `<article data-id="${id}" data-locale="${locale ?? ''}"><a href="${file}"><div class="board">${image(width)}</div>
    <div class="line"><b>${text}</b><span>${width} × ${height}</span></div><code>${file}</code></a>
    ${preview}</article>`
}

/** @brief 只插入从受限语言标签和固定画幅名生成的文件名。 */
export async function album(rows) {
  const style = await readFile(new URL('album.css', import.meta.url), 'utf8')
  const languages = [...new Set(rows.map((v) => v.locale).filter(Boolean))]
  const variants = languages.map((lang) => '<option>' + lang + '</option>').join('')
  return `<!doctype html>
<html lang="zh-CN" data-ui="0"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: file:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>ProjectUltra · Store artwork</title><style>${style}</style></head>
<body><header><strong>ProjectUltra</strong><label>${t('工具语言', 'Interface', '表示言語')}
<select id="ui"><option>简体中文</option><option>English</option><option>日本語</option></select></label></header>
<main><h1>${t('商店素材校样', 'Store artwork', 'ストア画像の確認')}</h1>
<p>${t('点图查看原件。检查缩小后的标题、边缘和透明区域。发布前确认名称、图案使用权和平台预览。', 'Open an image at full size. Check small lettering, margins and transparency. Verify name and artwork rights and review the platform preview before publishing.', '画像を選ぶと原寸で開きます。縮小時の文字、余白、透過部分と権利関係を確認し、公開前に各ストアのプレビューも確認してください。')}</p>
<div class="tools"><label ${languages.length ? '' : 'hidden'}>${t('图片语言', 'Artwork language', '画像の言語')}
<select id="choice">${variants}<option value="">全部语言</option></select></label>
<a href="artwork.json">${t('尺寸清单', 'Inventory', '一覧')}</a>
<a href="SHA256SUMS">SHA-256</a></div>
<section>${rows.map(figure).join('')}</section>
<footer>Steamworks　<a href="https://partner.steamgames.com/doc/store/assets">Steam</a>　<a href="https://itch.io/docs/creators/getting-started">itch.io</a></footer></main>
<script>
const ui=document.getElementById('ui'),choice=document.getElementById('choice'),root=document.documentElement
ui.selectedIndex=/^zh/i.test(navigator.language)?0:/^ja/i.test(navigator.language)?2:1
const switchUI=()=>{
 const i=ui.selectedIndex
 root.dataset.ui=String(i)
 root.lang=['zh-CN','en','ja'][i]
 choice.lastElementChild.textContent=['全部语言','All languages','すべての言語'][i]
}
const display=()=>document.querySelectorAll('article').forEach(a=>a.hidden=!!(choice.value&&a.dataset.locale&&a.dataset.locale!==choice.value))
ui.onchange=switchUI
choice.onchange=display
switchUI()
const langs=[...choice.options].map(o=>o.value)
choice.value=langs.find(l=>l===root.lang)||langs.find(l=>l.split('-')[0]===root.lang.split('-')[0])||langs[0]
display()
</script></body></html>`
}
