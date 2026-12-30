/** @file 与地图绘制共用画笔，分开采样循环姿势与一次性的状态切换。 */
import { drawFixture, type FixtureIcon } from '../../src/kit/fixtures.ts'
import { hasActivePose } from '../../src/kit/objects/names.ts'
import { Atlas } from './atlas.ts'

/** @brief 以支点为锚，格子给摆动、上浮和最亮时的光晕留余量。 */
export function fixtureAtlas(key: string, icon: FixtureIcon) {
  const a = icon === 'lamp' ? new Atlas(key, 116, 122, 87) : new Atlas(key, 92, 94, 68)
  const both = hasActivePose(icon)
  for (const active of both ? [false, true] : [false]) {
    const duration = icon === 'lamp' ? 40 : icon === 'flower' ? 32 : 20
    a.clip(active ? 'active' : 'idle', duration, 100, (c, t) =>
      drawFixture(c, icon, 0, 0, t, { active }),
    )
  }
  if (icon === 'chest' || icon === 'arch' || icon === 'lever') {
    const box = icon !== 'lever'
    for (const active of [true, false]) {
      const tag = active ? (box ? 'open' : 'engage') : box ? 'close' : 'reset'
      a.clip(
        tag,
        box ? 9 : 6,
        40,
        (c, t) => drawFixture(c, icon, 0, 0, t, { active, changed: t }),
        false,
      )
    }
  }
  return a
}
