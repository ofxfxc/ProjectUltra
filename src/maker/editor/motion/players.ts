/** @file 一键添加的行走角色使用普通贴图槽、可替换的声线和一行可编辑的对白。 */
import type { SpriteAsset } from '../../../author/index.ts'
import type { Draft } from '../../project/draft.ts'
import type { Piece } from '../../project/pieces.ts'
import { newMotion } from '../../project/movement.ts'
import { register } from '../../art/library.ts'
import { label, t } from '../../examples/market-lines.ts'
import { sign } from '../../examples/holiday-lines.ts'
import { reed, kit } from '../../art/market/walk.ts'
import { reedFace, kitFace } from '../../art/market/portrait.ts'
import { tang, mica } from '../../art/holiday/walk.ts'
import { tangFace, micaFace } from '../../art/holiday/portrait.ts'

export const players = {
  tang: {
    name: sign.tang,
    portrait: sign.tangFace,
    body: tang,
    face: tangFace,
    voice: 1,
    hello: t('嘘。我在数回声。', 'Shh. I’m counting echoes.', 'しっ。こだまを数えてるんだ。'),
  },
  mica: {
    name: sign.mica,
    portrait: sign.micaFace,
    body: mica,
    face: micaFace,
    voice: 5,
    hello: t(
      '你有没有踩过自己的影子？\n它会记住的。',
      'Ever stepped on your shadow?\nIt remembers.',
      '自分の影を踏んだことある？\n影は覚えてるよ。',
    ),
  },
  reed: {
    name: label.reed,
    portrait: label.reedFace,
    body: reed,
    face: reedFace,
    voice: 3,
    hello: t(
      '麻烦让一让。\n画还没干。',
      'A little room, please.\nThe paint’s still wet.',
      'ちょっと通して。\n絵の具がまだ乾いてないの。',
    ),
  },
  kit: {
    name: label.kit,
    portrait: label.kitFace,
    body: kit,
    face: kitFace,
    voice: 7,
    hello: t(
      '今天送的最后一封信，\n收件人是我自己。',
      'Last letter of the day.\nIt’s addressed to me.',
      '今日最後の手紙、\n宛先はぼくなんだ。',
    ),
  },
}
export type PlayerKey = keyof typeof players
export const roles = Object.keys(players) as PlayerKey[]
const assets = new Map<() => SpriteAsset, SpriteAsset>()
function art(make: () => SpriteAsset) {
  const sheet = assets.get(make) ?? make()
  assets.set(make, sheet)
  return sheet
}
/** @brief 已有物件沿用原行为。新角色默认可以穿过，以免在窄巷里与队伍互相卡住。 */
export function person(p: Piece, key: PlayerKey): Piece {
  const { name, hello, voice } = players[key]
  return {
    ...p,
    label: { ...name },
    motion: newMotion(),
    solid: false,
    speech: [{ text: { ...hello }, name: { ...name }, voice, face: 'self' }],
  }
}
/** @brief 图像和头像按内容复用，位置、表情映射与脚步周期仍归每个实例。 */
export function dress(d: Draft, id: string, key: PlayerKey) {
  const { body, face, name, portrait } = players[key]
  const source = register(d, name[d.locale], art(body))
  const close = register(d, portrait[d.locale], art(face))
  const bindings = d.art!.bindings
  bindings['npc/' + id] = { source, scale: 2, walkCycle: 48, runCycle: 64 }
  bindings['portrait/' + id] = { source: close, scale: 2 }
}
