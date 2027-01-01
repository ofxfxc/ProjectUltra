/** @file 从可交换数据生成普通地图 NPC、掉落模板和本地词典，挂接逻辑另见 use-piece.ts。 */
import type { Gate, NPC, Prefab } from '../../engine/index.ts'
import type { Draft, Locale } from './draft.ts'
import { readGift, productGift } from './supplies/refs.ts'
import { integer, object } from './schema.ts'
import { scenery, nameOfRoom } from './atlas.ts'
import { gateName } from './ground-story.ts'
import { conversation, speechText } from './conversation.ts'
import { lockedLines } from './passage.ts'
import { patrol } from './movement.ts'
import { wire } from './signals.ts'
import { flagsFor } from './flags.ts'
export { wire } from './signals.ts'
import { acts, limits, footprint, type Piece, type Icon } from './pieces.ts'

export const activeLight = (id: string) => 'pier.light.' + id
export const opened = (id: string) => 'pier.opened.' + id
export const prize = (id: string) => id + '-prize'
export const iconTag = (icon: Icon) => 'art/' + icon
const signs = {
  'zh-CN': '过了末班船的钟点，码头上会多一盏灯。',
  en: 'After the last ferry leaves, one more light appears on the pier.',
  ja: '最終便のあと、桟橋のあかりがひとつ増えます。',
}
const closed = { 'zh-CN': '门还关着。', en: 'The door is shut.', ja: 'まだ扉は閉まっている。' }
const names = {
  'zh-CN': ['航灯', '拾取', '宝箱', '告示', '机关', '摆设', '通行', '商店', '寄存'],
  en: ['Beacon', 'Pick up', 'Chest', 'Notice', 'Switch', 'Scenery', 'Go through', 'Shop', 'Storage'],
  ja: ['灯台', '拾う', '宝箱', '立て札', 'スイッチ', '飾り', '通る', 'お店', '預かり箱'],
}

export function fieldText(d: Draft, tag: Locale) {
  const text: Record<string, string> = {}
  const labels = names[tag]
  for (const [i, key] of acts.entries()) text['prop.' + key] = labels[i]
  for (const p of scenery(d)) {
    const fallback =
      p.act === 'shop'
        ? d.supplies?.shops.find((s) => s.id === p.shop)?.name[tag] || labels[acts.indexOf('shop')]
        : p.act === 'save'
          ? d.lines[tag].title
          : p.act === 'door'
            ? closed[tag]
            : signs[tag]
    if (p.label || p.act === 'door') {
      const dest = p.act === 'door' && p.route ? nameOfRoom(d, p.route.to, tag) : ''
      text[p.id + '.label'] = p.label?.[tag].trim() || (dest ? '→ ' + dest : labels[acts.indexOf(p.act)])
    }
    if (p.act === 'talk' && p.speech)
      Object.assign(text, speechText(p, tag, labels[acts.indexOf(p.act)]))
    text[p.id] = p.text[tag].trim() ? p.text[tag] : fallback
  }
  return text
}

/** @brief 标记由 World 持有，切换可见性时碰撞和交互随之更新。 */
export function visibility(p: Piece): Gate {
  return { ...basicVisibility(p), ...flagsFor(p) }
}

function basicVisibility(p: Piece): Gate {
  switch (p.show) {
    case 'always':
      return {}
    case 'before':
      return { unless: 'done' }
    case 'on':
      return { requires: wire(p.watch) }
    case 'off':
      return { unless: wire(p.watch) }
    default:
      return { requires: p.show }
  }
}

/** @brief 仅返回外形跟随的进度键，碰撞、交互与可见性各自判断。 */
export function poseKey(p: Piece) {
  if (p.pose) return wire(p.pose)
  if (p.act === 'door') return p.route?.require ? gateName(p.route.require) : ''
  if (p.act === 'drop') return opened(p.id)
  if (p.act !== 'idle' && p.write !== 'none') return wire(p.channel)
  if (p.act === 'save') return activeLight(p.id)
  return p.show === 'on' ? wire(p.watch) : ''
}

export function fixture(p: Piece, hasPortrait: Parameters<typeof conversation>[1] = false): NPC {
  const key = p.act !== 'idle' && p.sensor === 'key'
  const signal = poseKey(p)
  return {
    id: p.id,
    x: p.x,
    y: p.y,
    ...visibility(p),
    name: p.label || p.act === 'door' ? '@' + p.id + '.label' : '@prop.' + p.act,
    tags: ['pier-piece', iconTag(p.icon)],
    data: {
      channel: p.channel,
      write: p.write,
      act: p.act,
      signal,
      ...(p.act === 'door' && !p.pose
        ? signal
          ? { invert: !!p.route?.unless }
          : { active: !!p.route }
        : {}),
    },
    passable: !p.solid,
    body: footprint(p),
    ...(p.useOffset && { useOffset: { ...p.useOffset } }),
    ...(p.motion ? { patrol: patrol(p.motion) } : {}),
    lines:
      p.act === 'shop'
        ? [{ text: '@' + p.id, ...(p.shop ? { shop: p.shop } : {}) }]
        : p.act === 'door'
          ? lockedLines(p)
          : p.act === 'talk'
            ? conversation(p, hasPortrait)
            : [],
    interaction: {
      enabled: key,
      reach: p.reach,
      ...(p.priority !== undefined && { priority: p.priority }),
      ...(p.prompt && { promptX: p.prompt.x, promptY: p.prompt.y }),
    },
    ...(p.act !== 'idle' && p.sensor === 'touch' ? { touch: p.reach } : {}),
  }
}

/** @brief 奖励值随掉落实例存档。把道具换成另一种奖励不影响旧掉落。 */
export function readPrize(data: unknown) {
  const row = object(data, 'prize')
  return {
    gift: readGift(row.gift, 'prize.gift'),
    amount: integer(row.amount, limits.amount, 'prize.amount'),
    ...(row.capacity === undefined
      ? {}
      : { capacity: integer(row.capacity, limits.capacity, 'prize.capacity') }),
  }
}

/** @brief 离开地图和读档后仍由稳定的模板名重建。 */
export const packageDrop: Prefab = (entity) => {
  const { gift } = readPrize(entity.data)
  const icon = gift === 'heal' ? 'heart' : productGift(gift) ? 'tea' : 'coin'
  return {
    name: '@prop.take',
    passable: true,
    tags: ['pier-piece', iconTag(icon)],
    interaction: { enabled: true, reach: 48 },
    lines: [],
  }
}
