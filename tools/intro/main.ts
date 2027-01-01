/** @file 三语导览和实机画面。切换语言时停在当前段落，选择页面前不加载游戏。 */
import { copy, type Language, type Scene } from './text.ts'
import { viewer } from './viewer.ts'

const one = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const buttons = (data: string) =>
  document.querySelectorAll<HTMLButtonElement>('button[data-' + data + ']')
const guide = one<HTMLAnchorElement>('#guide')
const docs = new URL('.', guide.href)
const image = one<HTMLImageElement>('figure img')
// 从创作套件进入时沿用其语言。未指定语言时，游戏和编辑器仍各自读取原来的偏好。
const initial = new URLSearchParams(location.search).get('lang')
const requested = initial === 'zh-CN' || initial === 'en' || initial === 'ja' ? initial : undefined
let lang: Language = requested ?? 'zh-CN'
let chosen = requested !== undefined
let scene: Scene = 'thread'
const { open, keep } = viewer(
  one<HTMLDialogElement>('dialog'),
  () => lang,
  () => chosen,
)

/** @brief 被选中的章节与配图保持同步，替代文字描述画面本身。 */
function show() {
  const example = copy[lang].chapters[scene]
  for (const button of buttons('tab')) {
    button.setAttribute('aria-pressed', String(button.dataset.tab === scene))
  }
  one('.example h3').textContent = example.title
  one('.example p').textContent = example.story
  one('.example p+p').textContent = example.rule
  image.alt = example.alt
  image.src = 'data:image/png;base64,' + one('#' + lang + '-' + scene).textContent
}

/** @brief 只更新文本与链接，保留焦点和已经展开的导览步骤。 */
function render() {
  const t = copy[lang]
  document.documentElement.lang = lang
  document.title = 'ProjectUltra · ' + t.subtitle
  one('.langs').setAttribute('aria-label', t.mode)
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) {
    const word = t[el.dataset.t as keyof typeof t]
    if (typeof word !== 'string') throw Error('未知的导览词条 ' + el.dataset.t)
    el.textContent = word
  }
  for (const button of buttons('lang'))
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang))
  for (const button of buttons('tab')) button.textContent = t.chapters[button.dataset.tab as Scene].label
  guide.href = new URL(t.guide, docs).href
  show()
}
for (const button of buttons('tab'))
  button.onclick = () => {
    scene = button.dataset.tab as Scene
    show()
  }
for (const button of buttons('lang'))
  button.onclick = () => {
    chosen = true
    lang = button.dataset.lang as Language
    render()
  }
for (const page of ['game', 'maker'] as const) {
  one('[data-open=' + page + ']').onclick = () => open(page)
  one('[data-download=' + page + ']').onclick = () => keep(page)
}
render()
