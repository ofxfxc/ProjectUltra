/** @file 按剧本生成可编辑的目标。界面使用译名，存档中的键只依赖对象身份。 */
import type { CostumeView } from '../../../player/index.ts'
import { crewName, seats, seatCount } from '../../project/crew/model.ts'
import { scenery } from '../../project/atlas.ts'
import { members } from '../../project/members.ts'
import type { Draft } from '../../project/draft.ts'
import { fixtureNames } from '../../../kit/objects/names.ts'
import { fixtureIcons, type FixtureIcon } from '../../../kit/index.ts'
import { iconTag, prize } from '../../project/fixtures.ts'
import { prizePrefab } from '../../project/use-piece.ts'
import { languages } from '../../project/draft.ts'
import { translator } from '../labels.ts'
import { roles, type Role } from './motion.ts'

/** @brief keys 中第一项用于保存，后续是运行时会尝试的父级。 */
export interface Subject {
  place: CostumeView['place']
  name: string
  keys: string[]
  group: 'map' | 'battle' | 'object' | 'common' | 'other'
  part: Role
  index?: number
  icon?: FixtureIcon
}

export function subjects(d: Draft) {
  const tag = d.locale,
    text = d.lines[tag],
    tr = translator(tag)
  const heroes = seats.slice(0, seatCount(d))
  const heroNames = heroes.map((_, i) => crewName(d, i, tag))
  const result: Subject[] = []
  const icon = (name: FixtureIcon) => fixtureNames[name][languages.indexOf(tag)]
  function add(
    place: Subject['place'],
    part: Role,
    group: Subject['group'],
    name: string,
    keys: string[],
    index?: number,
    icon?: FixtureIcon,
  ) {
    result.push({ place, name, keys, part, group, index, icon })
  }
  members(d).forEach(({ key, role }, i) => {
    const prefix = d.foes?.length ? i + 1 + ' · ' : ''
    add(
      'enemy',
      'enemy',
      'battle',
      prefix + (role.lines[tag].moth || tr('moth')),
      ['enemy/' + key],
      Number(key.slice(6)),
    )
  })
  heroes.forEach((id, i) => {
    for (const slot of ['party', 'card', 'bag', 'trail'] as const) {
      const name = (heroNames[i] || id) + ' · ' + tr(('art.' + slot) as `art.${typeof slot}`)
      const keys = [slot + '/' + id]
      if (slot !== 'party') keys.push('party/' + id)
      add(slot, slot, 'battle', name, keys, i)
    }
  })
  heroes.forEach((id, i) => add('walker', 'walker', 'map', heroNames[i] || id, ['walker/' + id], i))
  heroes.forEach((id, i) =>
    add(
      'portrait',
      'portrait',
      'map',
      (heroNames[i] || id) + ' · ' + tr('art.portrait'),
      ['portrait/' + i],
      i,
    ),
  )
  add('npc', 'guide', 'map', text.guide || tr('guide'), ['npc/guide'])
  add('portrait', 'portrait', 'map', (text.guide || tr('guide')) + ' · ' + tr('art.portrait'), [
    'portrait/guide',
  ])
  add('npc', 'hunter', 'map', (text.moth || tr('moth')) + ' · ' + tr('art.hunter'), ['npc/stray'])
  for (const [i, p] of scenery(d).entries()) {
    const name = i + 1 + ' · ' + (p.label?.[tag].trim() || icon(p.icon))
    add(
      'npc',
      'object',
      'object',
      name,
      ['npc/' + p.id, 'tag/pier-piece', 'tag/' + iconTag(p.icon)],
      undefined,
      p.icon,
    )
    if (p.act === 'talk')
      add('portrait', 'portrait', 'object', name + ' · ' + tr('art.portrait'), ['portrait/' + p.id])
    if (p.act === 'drop') {
      const drop = p.gift === 'gold' ? 'coin' : p.gift === 'heal' ? 'heart' : 'tea'
      add(
        'npc',
        'pickup',
        'object',
        name + ' · ' + tr('trace.drop'),
        ['npc/' + prize(p.id), 'prefab/' + prizePrefab, 'tag/pier-piece', 'tag/' + iconTag(drop)],
        undefined,
        drop,
      )
    }
  }
  add('npc', 'pickup', 'common', tr('trace.drop'), ['prefab/' + prizePrefab], undefined, 'coin')
  for (const f of fixtureIcons)
    add('npc', 'object', 'common', icon(f), ['tag/' + iconTag(f)], undefined, f)
  // 其他作品和插件可以使用本剧本未出现的键。保留并允许手工解绑。
  for (const key of Object.keys(d.art?.bindings ?? {})) {
    if (result.some((row) => row.keys[0] === key)) continue
    const raw = key.split('/')[0]
    const part = Object.hasOwn(roles, raw) ? (raw as Role) : 'object'
    const place = ['walker', 'enemy', 'party', 'bag', 'trail', 'portrait', 'card'].includes(raw)
      ? (raw as Subject['place'])
      : 'npc'
    add(place, part, 'other', key, [key])
  }
  return result
}
