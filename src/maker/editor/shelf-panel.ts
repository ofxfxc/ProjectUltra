/** @file 剧本页的示例书架。缩略图由游戏物件绘制，不读取工程文件。 */
import { runnerFace } from '../art/stitch/portrait.ts'
import { pipFace } from '../art/rail/faces.ts'
import { pocket } from '../art/market/pocket.ts'
import { tangFace } from '../art/holiday/portrait.ts'
import { operatorFace } from '../art/film/staff.ts'
import { phone } from '../art/depth/phone.ts'
import { ticket } from '../art/duet/props.ts'
import { box } from '../art/post/letter.ts'
import { drawAsset } from '../../player/index.ts'
import { drawFixture } from '../../kit/index.ts'
import { shelf } from '../examples/shelf.ts'
import { el, setText } from './dom.ts'
import type { Session } from './state.ts'

/** @brief 小屏只截断显示过长的副本名，辅助功能和悬停仍给出全名。 */
export function shelfPanel(s: Session) {
  const list = el('examples')
  const entries = shelf.map((item) => {
    const root = document.createElement('button')
    root.id = item.id + '-open'
    const icon = document.createElement('canvas')
    icon.width = 64
    icon.height = 56
    icon.setAttribute('aria-hidden', 'true')
    const c = icon.getContext('2d')!
    if (item.art === 'roan')
      drawAsset(c, runnerFace(), 32, 51, [{ name: 'face.smile' }], 0, { anchor: { x: 0.5, y: 1 } })
    else if (item.art === 'pip')
      drawAsset(c, pipFace(), 32, 51, [{ name: 'face.smile' }], 0, { anchor: { x: 0.5, y: 1 } })
    else if (item.art === 'whale')
      drawAsset(c, pocket(), 32, 55, [{ name: 'ready' }], 0.2, { anchor: { x: 0.5, y: 1 }, scale: 1 })
    else if (item.art === 'tang')
      drawAsset(c, tangFace(), 32, 50, [{ name: 'face.smile' }], 0, { anchor: { x: 0.5, y: 1 } })
    else if (item.art === 'film')
      drawAsset(c, operatorFace(), 32, 50, [{ name: 'idle' }], 0, { anchor: { x: 0.5, y: 1 }, scale: 1 })
    else if (item.art === 'phone')
      drawAsset(c, phone(), 32, 52, [{ name: 'idle' }], 0.12, { anchor: { x: 0.5, y: 1 }, scale: 0.78 })
    else if (item.art === 'ticket')
      drawAsset(c, ticket(), 32, 55, [{ name: 'talk' }], 0.22, { anchor: { x: 0.5, y: 1 }, scale: 0.85 })
    else if (item.art === 'mail')
      drawAsset(c, box(), 32, 50, [{ name: 'on' }], 0.38, { anchor: { x: 0.5, y: 1 } })
    else drawFixture(c, item.art, 32, 48, 0.34, { active: true })
    const name = document.createElement('span')
    name.id = item.id + '-name'
    const verb = document.createElement('b')
    const arrow = document.createElement('span')
    arrow.setAttribute('aria-hidden', 'true')
    arrow.textContent = '→'
    root.append(icon, name, verb, arrow)
    list.append(root)
    return () => {
      const copy = s.copies.get(item)
      const title = copy?.draft.lines[s.draft.locale].title || item.lines[s.draft.locale].title
      setText(name, title)
      root.title = title + ' · ' + s.tr('copy.tip')
      root.setAttribute('aria-description', s.tr('copy.tip'))
      setText(verb, s.tr(copy ? 'copy.resume' : 'copy.open'))
    }
  })
  return () => {
    list.hidden = s.temporary
    el('sample-bar').hidden = !s.temporary
    if (!s.temporary) for (const refresh of entries) refresh()
  }
}
