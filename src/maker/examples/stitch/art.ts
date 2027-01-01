/** @file 主角、舞台与敌方动作的绑定。场景代码只提交插槽、图集名和片段，换图不改变任务条件。 */
import type { ArtBinding, ArtBook, SpriteAsset } from '../../../author/index.ts'
import { cover } from '../../art/stitch/cover.ts'
import { runner, canary } from '../../art/stitch/walk.ts'
import { runnerFace, birdFace, inchFace } from '../../art/stitch/portrait.ts'
import { desk, tuftFace } from '../../art/stitch/tuft.ts'
import { inch } from '../../art/stitch/inch.ts'
import { spool } from '../../art/stitch/spool.ts'
import { scissors } from '../../art/stitch/fin.ts'
import { sabre, bells } from '../../art/stitch/duet.ts'
import { findings } from '../../art/stitch/projectiles.ts'
import { notions } from '../../art/stitch/fixtures.ts'
import { floor } from '../../art/stitch/planks.ts'
import { shopWall } from '../../art/stitch/atelier.ts'
import { cuttingMat, stitches } from '../../art/stitch/gap.ts'
import { workshop, millwheel } from '../../art/stitch/machine.ts'
import { port, ripples } from '../../art/stitch/bight.ts'
import { rooftop, loft, fence, loom } from '../../art/stitch/balcony.ts'
import { names, t } from './words.ts'
import type { Locale, Translation } from '../../project/schema.ts'

const collection = {
  runner,
  canary,
  runnerFace,
  birdFace,
  sabre,
  bells,
  inch,
  inchFace,
  spool,
  scissors,
  findings,
  desk,
  tuftFace,
  shopWall,
  floor,
  notions,
  cuttingMat,
  stitches,
  workshop,
  millwheel,
  port,
  ripples,
  rooftop,
  loft,
  fence,
  loom,
  cover,
}
export type Sheet = keyof typeof collection
export type Slots = Record<string, ArtBinding>
export const stock: Record<Sheet, Translation> = {
  runner: names.roan,
  canary: names.tin,
  inch: names.inch,
  spool: names.spool,
  scissors: names.snips,
  runnerFace: t('栎 · 大头照', 'Roan · Face', 'ロアン・顔'),
  birdFace: t('铃 · 大头照', 'Tin · Face', 'リン・顔'),
  inchFace: t('一寸 · 大头照', 'Inch · Face', 'イッスン・顔'),
  tuftFace: t('茸师傅 · 大头照', 'Tuft · Face', 'モコさん・顔'),
  sabre: t('栎 · 飞针', 'Roan · Flying needle', 'ロアン・針さばき'),
  bells: t('铃 · 抛铃', 'Tin · Toss', 'リン・鈴投げ'),
  findings: t('扣子和别针', 'Buttons and pins', 'ボタンとピン'),
  desk: names.tuft,
  shopWall: names.shop,
  floor: t('木地板与地毯', 'Floor and runner', '板と絨毯'),
  notions: t('柜子与零碎', 'Trunk and trinkets', '箱と小物'),
  cuttingMat: t('裁剪垫', 'Cutting mat', '裁断マット'),
  stitches: t('线桥', 'Thread bridge', '糸の橋'),
  workshop: names.mill,
  millwheel: t('裁剪机', 'Shearing mill', '裁断機'),
  port: t('灯影湾', 'Lantern Bay', '灯りの湾'),
  ripples: t('倒影与星星', 'Water and stars', '水鏡と星'),
  rooftop: names.roof,
  loft: t('阁楼门', 'Loft entrance', '屋根裏の扉'),
  fence: t('天台栏杆', 'Balustrade', '手すり'),
  cover: t('伞下的一寸', 'Inch under the parasol', '傘の下のイッスン'),
  loom: t('晾月机', 'Moon loom', '月の織機'),
}
const cache: Partial<Record<Sheet, SpriteAsset>> = {}
export function actor(source: Sheet, detail: Partial<ArtBinding> = {}): ArtBinding {
  return { source, scale: 2, ...detail }
}
export function pose(idle: string, on?: string): Partial<ArtBinding> {
  return { aliases: { idle, ...(on && { on, off: idle }) } }
}
export function art(tag: Locale, bindings: Slots): ArtBook {
  for (const [i, id] of ['lan', 'ember'].entries()) {
    const face = i ? 'birdFace' : 'runnerFace'
    bindings['portrait/' + i] = actor(face, { flip: !!i })
    bindings['card/' + id] = actor(face, { scale: 1 })
    bindings['walker/' + id] = actor(i ? 'canary' : 'runner', { walkCycle: 48, runCycle: 66 })
    bindings['party/' + id] = actor(i ? 'bells' : 'sabre')
  }
  bindings['portrait/prop-counter'] = actor('tuftFace')
  bindings['portrait/prop-inch'] = actor('inchFace')
  for (const [i, subject] of (['spool', 'scissors'] as const).entries()) {
    bindings['enemy/enemy-' + i] = actor(subject, {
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
  return {
    format: 'ultra.art/1',
    bindings,
    sources: (Object.keys(collection) as Sheet[]).map((id) => ({
      id,
      name: stock[id][tag],
      asset: (cache[id] ??= collection[id]()),
    })),
  }
}
