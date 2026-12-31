/** @file 给布景和演员分配稳定的插槽。制作器里改图或换动作不必改房间脚本。 */
import type { ArtBook, ArtBinding, SpriteAsset } from '../../../author/index.ts'
import type { Locale, Translation } from '../../project/schema.ts'
import { skies, cirrus, ironworks } from '../../art/rail/horizon.ts'
import { swallow, vapor } from '../../art/rail/engine.ts'
import { path } from '../../art/rail/platform.ts'
import { roof } from '../../art/rail/canopy.ts'
import { lounge } from '../../art/rail/saloon.ts'
import { pip, awl, lumen, mole } from '../../art/rail/walk.ts'
import { pipFace, awlFace, lumeFace, moleFace } from '../../art/rail/faces.ts'
import { flagger, fitter, firefly } from '../../art/rail/riders.ts'
import { clock } from '../../art/rail/clock.ts'
import { punch } from '../../art/rail/swallow.ts'
import { tickets } from '../../art/rail/fares.ts'
import { halt } from '../../art/rail/halt.ts'
import { roost, migrant } from '../../art/rail/nestling.ts'
import { sidingKit } from '../../art/rail/siding.ts'
import { fixtures } from '../../art/rail/fixtures.ts'
import { t, names } from './language.ts'

const sources = {
  halt,
  roost,
  migrant,
  sidingKit,
  skies,
  cirrus,
  ironworks,
  swallow,
  vapor,
  path,
  roof,
  lounge,
  pip,
  awl,
  lumen,
  mole,
  pipFace,
  awlFace,
  lumeFace,
  moleFace,
  fixtures,
  clock,
  punch,
  tickets,
  flagger,
  fitter,
  firefly,
}
export type Sheet = keyof typeof sources
export const stock: Record<Sheet, Translation> = {
  halt: t('旧站房', 'Old station', '旧駅舎'),
  roost: t('窗台上的家', 'Window nests', '窓辺の巣'),
  migrant: t('归燕', 'Swallows', '帰ってきたツバメ'),
  sidingKit: t('候车与换灯', 'Waiting room gear', '待合所の道具'),
  skies: t('河湾日落', 'River sky', '入江の空'),
  cirrus: t('归燕与云', 'Sky trails', '雲とツバメ'),
  ironworks: t('工厂高架桥', 'Foundry viaduct', '工場の高架'),
  swallow: t('暮燕号', 'Duskwing', '夕燕号'),
  vapor: t('汽笛', 'Steam plumes', '汽笛'),
  path: t('站台与地毯', 'Flags and carpet', '敷石と絨毯'),
  roof: t('雨篷与挂钟', 'Platform clock', 'ホームの時計'),
  lounge: t('车窗与行李', 'Carriage windows', '窓と荷物'),
  pip: names.pip,
  awl: names.awl,
  lumen: names.lumen,
  mole: names.mole,
  pipFace: t('铃羽 · 近景', 'Pip · Face', 'リン・顔'),
  awlFace: t('铆钉 · 近景', 'Rivet · Face', 'リベット・顔'),
  lumeFace: t('微光 · 近景', 'Lumen · Face', 'ルメ・顔'),
  moleFace: t('灯伯 · 近景', 'Wick · Face', 'おじさん・顔'),
  flagger: t('铃羽 · 信号牌', 'Pip · Signal', 'リン・合図'),
  fitter: t('铆钉 · 扳手', 'Rivet · Wrench', 'リベット・レンチ'),
  firefly: t('微光 · 光棱', 'Lumen · Prism', 'ルメ・プリズム'),
  clock: names.time,
  punch: names.punch,
  tickets: t('计时与票根', 'Hands and tickets', '針ときっぷ'),
  fixtures: t('站务用品', 'Station gear', '駅の備品'),
}
const cache: Partial<Record<Sheet, SpriteAsset>> = {}
export function pose(idle: string, on?: string): Partial<ArtBinding> {
  return { aliases: { idle, ...(on && { off: idle, on }) } }
}
export function actor(source: Sheet, detail: Partial<ArtBinding> = {}): ArtBinding {
  return { scale: 2, source, ...detail }
}
export function artwork(tag: Locale, bindings: Record<string, ArtBinding>): ArtBook {
  for (const [i, source] of (['clock', 'punch'] as const).entries()) {
    bindings['enemy/enemy-' + i] = actor(source, {
      routes: [
        { input: 'targetAttack', clip: 'alert', until: 'targetExit' },
        { input: 'targetAct', clip: 'talk', until: 'targetExit' },
        {
          input: 'act',
          clip: 'bow',
          outputs: [{ cue: 'nod', signal: i ? 'sound/shutter' : 'sound/bellLow' }],
        },
        { input: 'volley', clip: 'volley' },
        { input: 'mateSpared', clip: 'bow', stance: 'ready' },
        { input: 'matePacified', clip: 'bow', stance: 'ready' },
        { input: 'mateDefeated', clip: 'hurt', stance: 'alone' },
        { input: 'mateFrozen', clip: 'hurt', stance: 'alone' },
      ],
    })
  }
  const cast = ['pip', 'awl', 'lumen'] as const
  const riders = ['flagger', 'fitter', 'firefly'] as const
  const faces = ['pipFace', 'awlFace', 'lumeFace'] as const
  for (const [i, id] of ['lan', 'ember', 'crew-3'].entries()) {
    const source = faces[i]
    bindings['portrait/' + i] = actor(source, { flip: i === 1 })
    bindings['card/' + id] = actor(source, { scale: 1 })
    bindings['walker/' + id] = actor(cast[i], { walkCycle: 46, runCycle: 64 })
    bindings['party/' + id] = actor(riders[i])
  }
  bindings['portrait/prop-runner'] = actor('moleFace', { flip: true })
  return {
    format: 'ultra.art/1',
    bindings,
    sources: (Object.keys(sources) as Sheet[]).map((id) => ({
      id,
      name: stock[id][tag],
      asset: (cache[id] ??= sources[id]()),
    })),
  }
}
