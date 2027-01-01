/** @file 标题界面和页眉共用存档、语言与音量。留在宿主的只有 DOM 和按钮连接。 */
import {
  StoryProfile,
  titleScreen,
  titlePanel,
  savePoint,
  type Player,
  type TitleOptions,
} from 'project-ultra/player'

/** @brief 显示当前页面、选项及辅助文字，不把存档内容插入富文本。 */
export function mountTitle(
  player: Player,
  settings: TitleOptions,
  profile: StoryProfile,
  language: HTMLSelectElement,
  change: () => void,
  files: (live: boolean) => void,
) {
  const main = document.querySelector('main')!
  const home = document.querySelector<HTMLButtonElement>('#home')!
  const about = document.querySelector<HTMLButtonElement>('#about')!
  const status = document.querySelector<HTMLElement>('#title-status')!
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-store]'))
  const open = (mode: TitleOptions['mode']) =>
    titleScreen(player, {
      ...settings,
      profile,
      mode,
      credits: () => about.click(),
      transfer: () => files(mode !== 'start'),
      languages: Array.from(language.options, (o) => ({ id: o.value, label: o.label })),
      language: (id) => {
        language.value = id
        change()
      },
    })
  home.hidden = false
  home.onclick = () => {
    if (!player.activity && !player.paused) open('menu')
    home.blur()
  }
  for (const btn of buttons)
    btn.onclick = () => {
      if (!player.activity && !player.paused) {
        if (btn.dataset.store === 'save') savePoint(player.game, { id: 'menu' }, player.game.scope)
        else open('load')
      }
      btn.blur()
    }
  open('start')
  const all = [...buttons, home]
  function update() {
    const p = titlePanel(player.activity)
    const block = player.paused || !!player.activity
    for (const b of all) if (b.disabled !== block) b.disabled = block
    if (!!p !== main.hasAttribute('data-cover')) main.toggleAttribute('data-cover', !!p)
    let words = ''
    if (p) {
      const tr = player.i18n
      const row = p.items[p.index]
      const k = row?.key ?? ''
      if (main.dataset.page !== p.page) main.dataset.page = p.page
      if (main.dataset.focus !== k) main.dataset.focus = k
      words = [p.title, row?.label, row?.meta, p.notice ?? row?.hint]
        .flatMap((t) => (t === undefined ? [] : [tr.resolve(t)]))
        .join(' · ')
    } else if (main.dataset.page !== undefined) {
      delete main.dataset.page
      delete main.dataset.focus
    }
    if (words !== status.textContent) status.textContent = words
  }
  update()
  return update
}
