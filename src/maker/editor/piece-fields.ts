/** @file 物件检查器。选择项与数值范围直接读取剧本格式，打字中间态留在输入框。 */
import { rewardOptions } from './supplies/options.ts'
import { productGift } from '../project/supplies/refs.ts'
import type { Gift, ShopId } from '../project/supplies/model.ts'
import { hasActivePose, fixtureNames } from '../../kit/objects/names.ts'
import { artStyle, costumeFrame, drawAsset } from '../../player/index.ts'
import { resolveSource } from '../art/library.ts'
import { iconTag } from '../project/fixtures.ts'
import { drawFixture } from '../../kit/index.ts'
import {
  acts,
  channels,
  limits,
  messageLength,
  pieceTests,
  promptLength,
  portraits,
  pulses,
  sensors,
  showWhen,
  type Icon,
  type Piece,
} from '../project/pieces.ts'
import { travelLimits } from '../project/placement.ts'
import { languages } from '../project/draft.ts'
import { listens, sends } from './board.ts'
import { el, input, options, select, setText } from './dom.ts'
import { speechPanel } from './speech/panel.ts'
import { depthPanel } from './depth-panel.ts'
import { pinPanel } from './pin-panel.ts'
import { sensorPanel } from './sensor-panel.ts'
import { bodyPanel } from './body-panel.ts'
import { doorPanel } from './door-panel.ts'
import { landingPanel } from './landing-panel.ts'
import { numeric } from './numeric.ts'
import type { Session } from './state.ts'
import { flagFields } from './flag-fields.ts'

export type PieceEdit = Partial<Omit<Piece, 'id'>>
export type ChangePiece = (patch: PieceEdit, group?: string) => boolean
export function iconName(s: Session, icon: Icon) {
  if (icon === 'chest' && s.draft.locale === 'en') return 'Chest'
  return fixtureNames[icon][languages.indexOf(s.draft.locale)]
}

/** @brief DOM 只建立一次。连续移动或输入时不替换焦点所在的控件。 */
export function pieceFields(s: Session, edit: ChangePiece) {
  const sync: ((p: Piece) => void)[] = [
    bodyPanel(s, edit),
    sensorPanel(s, edit),
    depthPanel(s, edit),
    pinPanel(s, edit),
    landingPanel(s, edit),
    doorPanel(s, edit),
    speechPanel(s),
  ]
  const art = el<HTMLCanvasElement>('piece-sample')
  const ctx = art.getContext('2d')!
  const solid = input('piece-solid')
  const name = input('piece-label')
  name.maxLength = promptLength
  name.oninput = () => {
    const p = s.board.selected(s.page)
    if (!p) return
    const label = { 'zh-CN': '', en: '', ja: '', ...p.label, [s.draft.locale]: name.value }
    edit({ label: Object.values(label).some(Boolean) ? label : undefined }, 'piece-label')
  }
  name.onblur = () => s.history.split()
  const text = el<HTMLTextAreaElement>('piece-text')
  text.maxLength = messageLength
  text.oninput = () => {
    const p = s.board.selected(s.page)
    if (p) edit({ text: { ...p.text, [s.draft.locale]: text.value } }, 'piece-text')
  }
  text.onblur = () => s.history.split()
  solid.onchange = () => {
    if (!edit({ solid: solid.checked })) solid.checked = !solid.checked
  }

  function number(key: 'x' | 'y' | 'amount' | 'chance' | 'reach', container: string) {
    const field = numeric(s, 'piece-' + key, (n, group) => edit({ [key]: n }, group))
    el(container).append(field.node)
    sync.push((p) =>
      field.draw(p[key], key === 'x' || key === 'y' ? travelLimits(s.page.map)[key] : limits[key]),
    )
  }
  number('x', 'coord-x')
  number('y', 'coord-y')
  number('amount', 'piece-units')
  const cap = numeric(s, 'piece-capacity', (capacity, group) => edit({ capacity }, group))
  el('piece-cap').append(cap.node)
  sync.push((p) => cap.draw(p.capacity ?? 0, limits.capacity))
  number('chance', 'piece-rate')
  number('reach', 'piece-radius')

  function sprite(id: string | undefined, icon: Icon) {
    return resolveSource(s.draft.art, ['npc/' + id, 'tag/pier-piece', 'tag/' + iconTag(icon)])
  }

  function list<K extends 'icon' | 'act' | 'show' | 'watch' | 'sensor' | 'gift' | 'write' | 'channel'>(
    key: K,
    values: readonly Piece[K][],
    label: (v: Piece[K]) => string,
  ) {
    const node = select('piece-' + key)
    node.onchange = () => {
      const patch: Partial<Piece> = { [key]: node.value }
      if (patch.icon && !hasActivePose(patch.icon) && !sprite(s.board.selected(s.page)?.id, patch.icon))
        patch.pose = undefined
      if (patch.act === 'switch' && s.board.selected(s.page)?.write === 'none') patch.write = 'toggle'
      if (!edit(patch)) node.value = s.board.selected(s.page)?.[key] ?? ''
    }
    let locale = ''
    sync.push((p) => {
      if (s.draft.locale !== locale || key === 'watch' || key === 'channel') {
        options(node, values, (_, i) => label(values[i]))
        locale = s.draft.locale
      }
      node.value = p[key]
    })
  }
  list('icon', portraits, (icon) => iconName(s, icon))
  list('act', acts, (v) => s.tr(`act.${v}`))
  list('show', showWhen, (v) => s.tr(`spawn.${v}`))
  list('watch', channels, s.channel)
  list('sensor', sensors, (v) => s.tr(`sense.${v}`))
  const gift = select('piece-gift'),
    counter = select('piece-counter')
  gift.onchange = () => {
    if (!edit({ gift: gift.value as Gift })) gift.value = s.board.selected(s.page)?.gift ?? 'gold'
  }
  counter.onchange = () => {
    if (!edit({ shop: (counter.value || undefined) as ShopId | undefined }))
      counter.value = s.board.selected(s.page)?.shop ?? ''
  }
  sync.push((p) => {
    rewardOptions(s, gift)
    gift.value = p.gift
    const counters = s.draft.supplies?.shops ?? []
    el('piece-shop').hidden = p.act !== 'shop'
    options(counter, ['', ...counters.map((v) => v.id)], (id, i) =>
      i ? counters[i - 1].name[s.draft.locale].trim() || id : s.tr('goods.noShop'),
    )
    counter.value = p.shop ?? ''
  })
  list('write', pulses, (v) => s.tr(`send.${v}`))
  list('channel', channels, s.channel)

  const pose = select('piece-pose')
  pose.onchange = () => edit({ pose: channels[pose.selectedIndex - 1] })
  return (p: Piece) => {
    const tag = s.draft.locale
    for (const f of sync) f(p)
    flagFields(s, 'piece', p, pieceTests, (change) => {
      const next = { tests: p.tests?.map((t) => ({ ...t })), any: p.any }
      change(next)
      edit({ tests: next.tests, any: next.any })
    })
    el('piece-gate-info').hidden = !p.tests?.length
    solid.checked = p.solid
    const source = sprite(p.id, p.icon)
    el('piece-appearance').hidden = !source && !hasActivePose(p.icon) && !p.pose
    options(pose, ['', ...channels], (v) => (v ? s.channel(v) : s.tr('piece.self')))
    pose.value = p.pose ?? ''
    ctx.clearRect(0, 0, art.width, art.height)
    const active = p.pose
      ? s.board.on.has(p.pose)
      : p.act === 'door'
        ? !!p.route && (!p.route.require || s.board.matches(p.route.require) !== !!p.route.unless)
        : undefined
    setText(el('icon-label'), s.tr(source ? 'piece.fallback' : 'piece.icon'))
    el('piece-source').hidden = !source
    if (source) {
      setText(el('piece-source'), source.row.name)
      const { row, binding } = source
      drawAsset(
        ctx,
        row.asset,
        36,
        52,
        [...(active === undefined ? [] : [{ name: active ? 'on' : 'off' }]), { name: 'idle' }],
        0.24,
        artStyle(costumeFrame('npc'), { ...binding, scale: 0 }),
      )
    } else drawFixture(ctx, p.icon, 36, 52, 0.24, { active })
    const message =
      (p.act === 'talk' && !p.speech) ||
      p.act === 'shop' ||
      p.act === 'save' ||
      (p.act === 'door' && (!p.route || !!p.route.require))
    el('piece-message').hidden = !message
    if (message) {
      setText(
        el('piece-subject'),
        s.tr(p.act === 'door' ? 'door.closed' : p.act === 'save' ? 'piece.save' : 'piece.text') +
          ' · ' +
          tag,
      )
      text.lang = tag
      text.placeholder = s.tr('piece.noText')
      if (text.value !== p.text[tag]) text.value = p.text[tag]
      setText(el('piece-length'), text.value.length + '/' + messageLength)
    }
    const idle = p.act === 'idle'
    el('piece-prompt').hidden = !idle && p.sensor !== 'key'
    name.lang = tag
    name.placeholder = s.tr(`act.${p.act}`)
    setText(el('piece-label-hint'), s.tr(idle ? 'piece.shortName' : 'piece.label') + ' · ' + tag)
    const value = p.label?.[tag] ?? ''
    if (name.value !== value) name.value = value
    el('piece-method').hidden = idle
    el('piece-radius').hidden = p.sensor === 'event'
    el('piece-script').hidden = idle || p.sensor !== 'event'
    el('piece-pulse').hidden = idle
    el('piece-reward').hidden = p.act !== 'drop' && p.act !== 'take'
    el('piece-units').hidden = p.gift === 'heal'
    el('piece-cap').hidden = !productGift(p.gift)
    el('piece-limit').hidden = !productGift(p.gift) || (p.act !== 'drop' && p.act !== 'take')
    setText(
      el('piece-limit'),
      s.tr(p.capacity && p.amount > p.capacity ? 'piece.noSpace' : 'piece.capHint'),
    )
    el('piece-rate').hidden = p.act !== 'drop'
    el('piece-listen').hidden = !listens(p)
    el('piece-send').hidden = !sends(p)
    el('piece-trial').hidden = p.act !== 'save'
  }
}
