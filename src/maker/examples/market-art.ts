/** @file 原画、物件和演员绑定。场景深度和碰撞由地图定义，美术替换不更换物件身份。 */
import type { ArtBinding, ArtBook, SpriteAsset } from '../../author/index.ts'
import type { Locale } from '../project/schema.ts'
import { label } from './market-lines.ts'
import { evening } from '../art/market/sky.ts'
import { veils, ripples } from '../art/market/current.ts'
import { wharves } from '../art/market/quay.ts'
import { posts, garlands } from '../art/market/lights.ts'
import { boards } from '../art/market/deck.ts'
import { fixtures } from '../art/market/fixtures.ts'
import { steps } from '../art/market/steps.ts'
import { booths } from '../art/market/stall.ts'
import { glints } from '../art/market/glints.ts'
import { reed, kit } from '../art/market/walk.ts'
import { reedFace, kitFace } from '../art/market/portrait.ts'
import { painter, courier } from '../art/market/fighter.ts'
import { cook } from '../art/market/cook.ts'
import { drummer } from '../art/market/drum.ts'
import { whale } from '../art/market/whale.ts'
import { pocket } from '../art/market/pocket.ts'
import { boat } from '../art/market/fold.ts'
import { fireworks } from '../art/market/stars.ts'

const sources = {
  evening,
  veils,
  ripples,
  wharves,
  posts,
  garlands,
  boards,
  fixtures,
  steps,
  booths,
  glints,
  reed,
  kit,
  reedFace,
  kitFace,
  painter,
  courier,
  cook,
  drummer,
  whale,
  pocket,
  fireworks,
  boat,
}
type Key = keyof typeof sources
const cache: Partial<Record<Key, SpriteAsset>> = {}
export const background = ['evening', 'veils', 'ripples', 'wharves'] as const

function mapArt(bindings: Record<string, ArtBinding>) {
  const prop = (id: string, source: Key, part: Partial<ArtBinding> = {}) => {
    bindings['npc/prop-' + id] = { source, scale: 2, ...part }
  }
  const alias = (name: string, on?: string) => ({
    aliases: { idle: name, ...(on && { off: name, on }) },
  })
  for (const i of [0, 1, 2]) {
    for (const key of background) {
      if (i === 2 && key === 'veils') continue
      prop(
        key + i,
        key,
        key === 'evening'
          ? { dy: 40, ...(i === 2 ? alias('night') : {}) }
          : key === 'ripples'
            ? { dy: 20 }
            : {},
      )
    }
    prop('boards' + i, 'boards', {
      dy: 40,
      ...(i === 1 ? alias('gap', 'joined') : i === 2 ? alias('stage') : {}),
    })
    prop('rail' + i, 'posts', i === 1 ? alias('gap') : i === 2 ? alias('stage') : {})
    prop('save' + i, 'fixtures')
    if (i < 2) prop('east' + i, 'fixtures', alias('exit'))
    if (i) prop('west' + i, 'fixtures', { ...alias('exit'), flip: true })
  }
  prop('garlands', 'garlands')
  prop('counter', 'booths', alias('ticket'))
  prop('kitchen', 'booths')
  prop('tea', 'fixtures', alias('machine', 'empty'))
  prop('tea-prize', 'fixtures', alias('tea'))
  prop('drum', 'steps', alias('drum'))
  prop('boot', 'steps', { ...alias('idle', 'boot'), dy: 34 })
  prop('paw', 'steps', { ...alias('paw', 'step'), dy: 34 })
  for (const id of ['left', 'right', 'front']) prop(id, 'steps', alias('seat'))
  for (const which of ['east', 'west']) prop('burst' + which, 'fireworks', alias(which))
  for (const name of ['cook', 'drummer'] as const) {
    prop(name, name, { scale: 1, dy: 5, routes: [{ input: 'interact', clip: 'alert' }] })
    prop(name + 'seat', name, {
      scale: 1,
      dy: 3,
      ...alias('ready'),
      routes: [{ input: 'interact', clip: 'bow' }],
    })
  }
  prop('whale', 'whale', { routes: [{ input: 'interact', clip: 'alert' }] })
  prop('guest', 'pocket', { dy: -4, ...alias('ready') })
  prop('boat', 'boat', { ...alias('passenger'), dy: -8 })
  prop('wick', 'pocket', { dy: -4, ...alias('dim') })
}

export function marketArt(locale: Locale): ArtBook {
  const bindings: Record<string, ArtBinding> = {}
  mapArt(bindings)
  for (const [i, who] of ['lan', 'ember'].entries()) {
    const source = i ? 'kitFace' : 'reedFace'
    bindings['portrait/' + i] = { source, scale: 2, flip: !!i }
    bindings['card/' + who] = { source, scale: 1 }
    bindings['walker/' + who] = { source: i ? 'kit' : 'reed', scale: 2, walkCycle: 48, runCycle: 64 }
    bindings['party/' + who] = { source: i ? 'courier' : 'painter', scale: 2, dx: 8 }
  }
  for (const [i, source] of (['cook', 'drummer', 'whale'] as const).entries()) {
    bindings['portrait/prop-' + source] = { source: i === 2 ? 'pocket' : source, scale: 1 }
    bindings['enemy/enemy-' + i] = {
      source,
      scale: 2,
      routes: [
        { input: 'targetAttack', clip: 'alert', until: 'targetExit' },
        { input: 'targetAct', clip: 'bow', until: 'targetExit' },
        {
          input: 'act',
          clip: 'bow',
          outputs: [{ cue: 'nod', signal: i === 1 ? 'sound/bellLow' : 'sound/bellHigh' }],
        },
        { input: 'volley', clip: 'volley' },
        { input: 'mateSpared', clip: 'bow', stance: 'ready' },
        { input: 'matePacified', clip: 'bow', stance: 'ready' },
        { input: 'mateDefeated', clip: 'hurt', stance: 'alone' },
        { input: 'mateFrozen', clip: 'hurt', stance: 'alone' },
      ],
    }
  }
  return {
    format: 'ultra.art/1',
    bindings,
    sources: (Object.keys(sources) as Key[]).map((id) => ({
      id,
      name: label[id][locale],
      asset: (cache[id] ??= sources[id]()),
    })),
  }
}
