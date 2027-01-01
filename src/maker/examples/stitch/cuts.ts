/** @file 小裁从独立时间轴下针，在红线绷紧以后改用横剪。单独迎战时，玩家可在裁片分裂前射落它。 */
import type { Locale } from '../../project/schema.ts'
import { spool, listen, needle } from './score.ts'
import { t } from './words.ts'

function tack(tag: Locale) {
  const { track, fire, mark } = spool(tag, 4840)
  for (const n of [0, 1, 2]) {
    const at = 336 + 1350 * n
    mark('clack-' + n, t('咔嗒', 'Clack', 'カチッ'), at, 'shutter')
    for (const side of [-1, 1]) {
      const c = [52, 29, 70][n],
        x = c + side * 18
      fire('line-' + n + '-' + (side + 1), t('别针', 'Pins', 'まち針'), at, 'tack', {
        ...needle,
        x,
        y: -5,
        angle: 90,
        repeat: 3,
        interval: 182,
        speed: 166,
        warning: 306,
        life: 1900,
        end: { x: x - side * 7, y: -5 },
      })
    }
  }
  return track
}
function darts(tag: Locale) {
  const { track, fire } = spool(tag, 5350)
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1
    fire('blade-' + j, t('双刃', 'Double edge', '両刃'), 143 + j * 844, 'blade', {
      shape: 'rect',
      length: 25,
      size: 13,
      spin: side * 85,
      x: 50 + side * 51,
      y: 12,
      angle: 0,
      aim: 'soul',
      repeat: 3,
      interval: 1530,
      speed: 111,
      life: 3290,
      warning: 426,
    })
  }
  return track
}
function slash(tag: Locale) {
  const { track, fire, mark } = spool(tag, 5140)
  for (const i of [0, 1, 2]) {
    const time = 331 + 1550 * i,
      y = [54, 31, 72][i]
    const id = fire('cut-' + i, t('剪断', 'Snip', '切る'), time, 'blade', {
      x: i === 1 ? 114 : -14,
      y,
      angle: i === 1 ? 180 : 0,
      speed: 207,
      shape: 'rect',
      length: 35,
      size: 14,
      warning: 447,
      life: 2380,
    })
    mark('sound-' + i, t('合刃', 'Clasp', 'かみ合わせ'), 0, 'shutter', {
      when: listen(id, 'age', 1, 476),
    })
    fire('bow-' + i, t('蝴蝶结', 'Bow', 'リボン'), 0, 'ribbon', {
      when: listen(id, 'age', 1, 1150),
      anchor: 'contact',
      aim: 'heading',
      angle: 180,
      x: 50,
      y: 50,
      count: 2,
      spread: 154,
      speed: 72,
      shape: 'rect',
      size: 9,
      length: 17,
      life: 2012,
      warning: 378,
      spin: 154,
    })
  }
  return track
}
function scraps(tag: Locale) {
  const { track, fire, mark, frame } = spool(tag, 6510, 'shot', 5)
  frame('mat', t('纸样', 'Pattern', '型紙'), 0, { w: 245, h: 216, sides: 0 })
  const roll = fire('roll', t('纸卷', 'Paper roll', '紙の巻物'), 98, 'cotton', {
    x: 34,
    y: -4,
    end: { x: 64, y: -4 },
    angle: 90,
    speed: 67,
    size: 26,
    repeat: 5,
    interval: 1075,
    spin: 54,
    life: 4920,
  })
  const broken = listen(roll, 'break', 5)
  mark('cut', t('打散', 'Scatter', '散る'), 0, 'evade', { when: broken })
  fire('bonus', t('收集', 'Gather', '回収'), 0, 'star', {
    when: broken,
    anchor: 'contact',
    x: 50,
    y: 50,
    speed: 63,
    ay: 69,
    rule: 'tp',
    damage: 6,
    life: 2730,
    graze: false,
  })
  fire('shreds', t('纸片', 'Shreds', '紙吹雪'), 0, 'tack', {
    ...needle,
    when: listen(roll, 'age', 5, 1140, true),
    anchor: 'contact',
    x: 50,
    y: 50,
    angle: 10,
    spread: 360,
    count: 7,
    speed: 126,
    turn: 16,
    life: 2268,
    warning: 217,
  })
  return track
}
function bow(tag: Locale) {
  const { track, mark, fire, frame } = spool(tag, 3290)
  frame('wide', t('松开', 'Let go', 'ゆるむ'), 0, { w: 276, h: 161, sides: 6 })
  mark('bell', t('下班铃', 'Bell', '終業のベル'), 200, 'bellLow')
  fire('presents', t('小礼物', 'Gifts', '贈り物'), 178, 'star', {
    x: 48,
    y: 104,
    end: { x: 54, y: 103 },
    angle: -134,
    step: 21,
    speed: 193,
    ay: 133,
    rule: 'tp',
    damage: 7,
    repeat: 5,
    interval: 417,
    life: 3400,
    graze: false,
  })
  return track
}
export const cuts = (tag: Locale) => [
  { ...tack(tag), names: t('别针雨', 'A Shower of Pins', 'まち針の雨') },
  { ...darts(tag), names: t('沿虚线剪开', 'Dotted Lines', '点線にそって') },
  { ...slash(tag), names: t('一剪两段', 'Snip in Two', '真っ二つ') },
  { ...scraps(tag), names: t('碎纸纷飞', 'Paper Flurry', '舞い散る型紙') },
  { ...bow(tag), names: t('谢幕的蝴蝶结', 'The Final Bow', 'おじぎのリボン') },
]
