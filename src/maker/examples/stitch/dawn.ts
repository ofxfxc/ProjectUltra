/** @file 一盏灯的三种走法。所有轨道以素材库片段为单位，创作者可以分别改变时机、弧线与落点。 */
import type { Strip, Reel } from '../../project/reel.ts'
import type { Translation } from '../../project/schema.ts'
import type { Sheet } from './art.ts'
import { t, title } from './words.ts'

export const routes = ['I', 'J', 'O'] as const
export type Ending = (typeof routes)[number]
const dawn = {
  I: {
    name: t('两条街', 'Two streets', '二本の道'),
    first: t('出门往左，能走到海边。', 'The left street runs down to the sea.', '左の道は海へ続く。'),
    last: t(
      '一寸走了右边。她想看看另一条路通向哪儿。',
      'Inch took the right, just to see where it went.',
      '一寸は右を選んだ。行き先を知りたくて。',
    ),
    words: t('明信片寄到哪儿？', 'Where should I send the postcards?', '絵葉書はどこに送ろう？'),
  },
  J: {
    name: t('两双鞋', 'Two pairs of shoes', '靴は二足'),
    first: t('这次，一寸走在了前面。', 'This time, Inch went first.', '今度は一寸が先を歩いた。'),
    last: t(
      '栎照着她的步子，练习做一个好影子。',
      'Roan practiced being a shadow by following her steps.',
      'ロアンはその歩幅に合わせて、影になる練習をした。',
    ),
    words: t('左脚。\n……刚才那是右脚。', 'Left foot.\n…That was your right.', '左足。\n……今のは右。'),
  },
  O: {
    name: t('第三把伞', 'A third umbrella', '三本目の傘'),
    first: t(
      '太阳赴约的时候，一寸已经等了很久。',
      'By the time the sun arrived, Inch had been waiting for ages.',
      '約束の太陽が来た頃、一寸は待ちくたびれていた。',
    ),
    last: t(
      '她也有了自己的影子。小得只能撑住一滴雨。',
      'She had a shadow of her own. Just big enough for one raindrop.',
      '彼女にも影ができた。雨粒ひとつを受け止められるほどの。',
    ),
    words: t(
      '嘘。\n它刚才自己动了一下。',
      'Shh.\nIt just moved all on its own.',
      'しっ。\n今、ひとりで動いた。',
    ),
  },
}
type Sprite = Extract<Strip, { kind: 'sprite' }>
const black = '#100b20',
  end = 9000
function layer(source: Sheet, clip: string, x: number, y: number, extra: Partial<Sprite> = {}): Sprite {
  return { kind: 'sprite', source, clip, x, y, at: 0, duration: end, zoom: 200, ...extra }
}
function words(at: number, text: Translation): Strip {
  return {
    kind: 'caption',
    at,
    duration: 3050,
    y: 379,
    width: 706,
    text,
    fadeIn: 220,
    fadeOut: 245,
    color: '#ffedc1',
    size: 21,
  }
}
export function sunrise(route: Ending): Reel {
  const own = route === 'O',
    together = route === 'J',
    lines = dawn[route]
  const goal = own ? 464 : together ? 507 : 829
  const tracks: Strip[] = [
    layer('port', 'idle', 384, 216),
    layer('ripples', 'idle', 384, 124, { duration: 3575, fadeOut: 2180 }),
    layer('port', 'on', 384, 216, {
      at: 1250,
      duration: end - 1250,
      fadeIn: 3200,
      cue: 'dawn',
      sound: 'bellHigh',
    }),
    layer('rooftop', 'idle', 384, 216),
    layer('fence', 'idle', 384, 226),
    layer('loom', 'on', 645, 248),
    layer('canary', 'idle.right', 137, 251),
    layer('runner', 'idle.right', 222, 251, { duration: together ? 4650 : end }),
    layer('inch', 'fold', 365, 244, { duration: 3480 }),
    layer('inch', own ? 'free' : 'travel', 365, 244, {
      at: 3480,
      duration: own ? 1760 : route === 'I' ? 5170 : 2360,
      toX: goal,
      toY: 244,
      bendY: own ? -80 : 0,
      ease: own ? 'out' : 'linear',
      sound: 'step',
      cue: 'first',
    }),
    layer('findings', 'star', 641, 218, {
      at: 1700,
      duration: 2480,
      toX: 477,
      toY: 92,
      bendX: 27,
      bendY: -112,
      zoom: 130,
      endZoom: 320,
      endAngle: 280,
      fadeOut: 556,
      sound: 'magic',
      cue: 'star',
    }),
  ]
  if (own)
    tracks.push(
      layer('inch', 'free', goal, 244, { at: 5240, duration: end - 5240 }),
      layer('inch', 'travel', goal, 278, {
        at: 5440,
        duration: 1200,
        toX: 540,
        zoom: 81,
        bendY: -18,
        cue: 'small',
        sound: 'chuckle',
      }),
      layer('inch', 'free', 540, 278, { at: 6640, duration: end - 6640, zoom: 81 }),
    )
  if (together)
    tracks.push(
      layer('inch', 'idle', goal, 244, { at: 5840, duration: end - 5840 }),
      layer('runner', 'walk.right', 222, 251, { at: 4650, duration: 2600, toX: 427, sound: 'step' }),
      layer('runner', 'idle.right', 427, 251, { at: 7250, duration: end - 7250 }),
    )
  tracks.push(
    { kind: 'plate', at: 0, duration: end, h: 40, y: 0, color: black },
    { kind: 'plate', at: 0, duration: end, h: 208, y: 432, color: black },
    words(535, lines.first),
    words(5190, lines.last),
    { kind: 'plate', at: 0, duration: 620, color: black, fadeOut: 610 },
    { kind: 'plate', at: 8200, duration: 3680, fadeIn: 744, color: black },
    {
      kind: 'caption',
      at: 9040,
      duration: 2730,
      y: 179,
      size: 37,
      text: title,
      color: '#fff3cb',
      fadeIn: 380,
      fadeOut: 510,
      cue: 'morning',
      sound: 'spare',
    },
    {
      kind: 'caption',
      at: 9470,
      duration: 2300,
      y: 242,
      size: 24,
      text: lines.name,
      color: '#99ffdd',
      fadeIn: 230,
      fadeOut: 370,
    },
  )
  return { background: black, tracks }
}
export function parting(route: Ending) {
  return dawn[route].words
}
