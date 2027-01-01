/** @file 编队的背景堆栈。层序、图片、运动和切换条件独立，拼接时使用未裁边的原始画幅。 */
import type { ArtSource } from '../../author/index.ts'
import type { Encounter } from '../../engine/index.ts'
import { backdropBlends, backdropRepeats, type BackdropStyle } from '../../player/index.ts'
import type { Draft } from './draft.ts'
import { integer, object, pick, valid } from './schema.ts'
import { readConditions, type Conditions } from './conditions.ts'

export const periods = [
  'always',
  'command',
  'target',
  'detail',
  'branch',
  'timing',
  'log',
  'speech',
  'wave',
  'won',
  'lost',
  'escaped',
] as const satisfies readonly ('always' | Encounter['stage'])[]
export const grids = ['off', 'under', 'over'] as const
export const stageLimit = 16
export const motionLimits = {
  x: [-1536, 2304],
  y: [-864, 1296],
  scale: [10, 1600],
  rate: [0, 500],
  vx: [-2048, 2048],
  vy: [-2048, 2048],
  angle: [-360, 360],
  spin: [-720, 720],
  opacity: [0, 100],
  rest: [0, 100],
} as const
export type Dimension = keyof typeof motionLimits
export const dimensions = Object.keys(motionLimits) as Dimension[]
export type SceneLayer = Conditions &
  Record<Dimension, number> & {
    id: string
    source: string
    clip: string
    repeat: (typeof backdropRepeats)[number]
    blend: (typeof backdropBlends)[number]
    during: (typeof periods)[number]
  }
export interface BattleScene {
  grid: (typeof grids)[number]
  layers: SceneLayer[]
}
export function nextLayer(layers: readonly SceneLayer[], item: ArtSource): SceneLayer {
  let n = 1
  while (layers.some((l) => l.id === 'layer-' + n)) n++
  return {
    id: 'layer-' + n,
    source: item.id,
    clip: Object.keys(item.asset.clips)[0],
    x: 384,
    y: 136,
    scale: 100,
    rate: 100,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    opacity: 100,
    rest: 0,
    repeat: 'none',
    blend: 'source-over',
    during: 'always',
    mode: 'all',
    tests: [],
  }
}
export function readBackdrop(
  raw: unknown,
  path: string,
  draft: Draft,
  cast: ReadonlySet<string>,
): BattleScene {
  const d = object(raw, path),
    names = new Set<string>()
  valid(Array.isArray(d.layers) && d.layers.length <= stageLimit, path + '.layers')
  return {
    grid: pick(grids, d.grid, path + '.grid'),
    layers: Array.from(d.layers, (data, i) => {
      const at = path + '.layers.' + i,
        l = object(data, at),
        { id, clip } = l
      valid(typeof id === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(id) && !names.has(id), at + '.id')
      names.add(id)
      const source = draft.art?.sources.find((s) => s.id === l.source)
      valid(!!source, at + '.source')
      valid(typeof clip === 'string' && Object.hasOwn(source.asset.clips, clip), at + '.clip')
      const row: SceneLayer = {
        ...nextLayer([], source),
        id,
        clip,
        repeat: pick(backdropRepeats, l.repeat, at + '.repeat'),
        blend: pick(backdropBlends, l.blend, at + '.blend'),
        during: pick(periods, l.during, at + '.during'),
        ...readConditions(l, at, cast),
      }
      for (const key of dimensions) row[key] = integer(l[key], motionLimits[key], at + '.' + key)
      return row
    }),
  }
}
/** @brief 标题、战斗与店面共用素材引用清单，裁剪资源、重命名和删除都查看同一清单。 */
export function* backdropRefs(d: Draft) {
  if (d.opening?.art) yield d.opening.art
  for (const s of d.supplies?.shops ?? []) {
    const a = s.front?.art
    if (!a) continue
    yield { source: a.source, clip: a.clip }
    if (a.talk && a.talk !== a.clip) yield { source: a.source, clip: a.talk }
  }
  for (const g of d.lineups ?? []) for (const row of g.backdrop?.layers ?? []) yield row
}
export function layerStyle(l: SceneLayer, active: boolean): BackdropStyle {
  return {
    clip: l.clip,
    x: l.x,
    y: l.y,
    vx: l.vx,
    vy: l.vy,
    angle: l.angle,
    spin: l.spin,
    rate: l.rate / 100,
    scale: l.scale / 100,
    opacity: (active ? l.opacity : l.rest) / 100,
    blend: l.blend,
    repeat: l.repeat,
  }
}
