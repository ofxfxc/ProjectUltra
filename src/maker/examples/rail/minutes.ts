/** @file 整点先生。报时三遍，偶数拍合拢表针。检票搭档消失后，表盘加速并教会心形冲刺。 */
import type { Locale } from '../../project/draft.ts'
import { score, listen } from './score.ts'
import { t } from './language.ts'

function chime(locale: Locale) {
  const { track, frame, fire, mark } = score(locale, 5050)
  frame('bezel', t('表壳', 'Watch case', '懐中時計'), 70, { w: 253, h: 196, sides: 12, duration: 550 })
  for (let i = 0; i < 3; i++) {
    const at = 220 + i * 1440
    const flip = i % 2 === 1
    mark('bell-' + i, t('报时', 'Chime', '時報'), at, flip ? 'bellLow' : 'bellHigh')
    fire('dial-' + i, t('整点', 'On the hour', '正時'), at, 'dial', {
      x: flip ? 88 : 12,
      y: flip ? 78 : 22,
      aim: 'center',
      angle: 0,
      spread: 100,
      count: 5,
      speed: 100 + i * 9,
      size: 16,
      warning: 395,
      life: 2760,
    })
  }
  return track
}
function hands(locale: Locale) {
  const { track, frame, fire, mark } = score(locale, 5390)
  frame('dial', t('两面钟', 'Twin dials', '二つの時計'), 10, { w: 274, h: 187, sides: 8, duration: 610 })
  frame('tilt', t('错一刻', 'Quarter turn', '傾く時計'), 1810, {
    w: 242,
    h: 209,
    sides: 8,
    rotation: 22,
    duration: 1560,
  })
  for (const j of [0, 1]) {
    const x = j ? 81 : 19
    const dir = j ? -1 : 1
    const at = 180 + j * 540
    const center = fire('stem-' + j, t('发条', 'Winder', 'ぜんまい'), at, 'cog', {
      x,
      y: 50,
      speed: 0,
      size: 20,
      aim: 'fixed',
      angle: 0,
      warning: 510,
      persistent: true,
      life: 4460,
    })
    mark('warn-' + j, t('走针', 'Tick', 'チクタク'), 0, 'pulse', { when: listen(center, 'age', 1, 480) })
    fire('ticks-' + j, t('秒针', 'Second hand', '秒針'), at + 318, 'hand', {
      x,
      y: 50,
      speed: 92,
      angle: j ? 242 : -62,
      step: dir * 26,
      shape: 'capsule',
      length: 15,
      size: 8,
      spin: dir * 75,
      repeat: 6,
      interval: 517,
      warning: 188,
      life: 2920,
    })
  }
  return track
}
/** @brief 接近最后一圈时主动缩小，第一次接触前留出提示冲刺的时间。 */
function rewind(locale: Locale) {
  const { track, frame, fire, mark, heart } = score(locale, 6220, 'dash', 4)
  frame('wound', t('上紧发条', 'Wound tight', '巻き戻し'), 20, {
    sides: 16,
    w: 265,
    h: 210,
    duration: 600,
  })
  frame('slack', t('缺一齿', 'One tooth short', '欠けた歯'), 2920, {
    sides: 10,
    w: 221,
    h: 203,
    rotation: 90,
    duration: 2100,
  })
  for (let j = 0; j < 4; j++) {
    const at = 375 + j * 1280
    const y = j % 2 ? 84 : 16
    mark('chime-' + j, t('倒数', 'Countdown', '秒読み'), at, 'bellLow')
    fire('teeth-' + j, t('分针逆转', 'Reversal', '逆回り'), at, 'cog', {
      x: j % 2 ? 72 : 28,
      y,
      aim: 'center',
      angle: 0,
      count: 11,
      spread: 360,
      turn: j % 2 ? -18 : 18,
      speed: 89 + 6 * j,
      size: 15,
      warning: 450,
      life: 3020,
    })
  }
  heart('free', t('松簧', 'Release', '解放'), 6090, 'free')
  return track
}
function secondThought(locale: Locale) {
  const { track, frame, fire, mark } = score(locale, 3550, 'free', 2)
  frame('glass', t('玻璃罩', 'Under glass', '風防'), 0, { w: 230, h: 203, sides: 24, duration: 530 })
  mark('quiet', t('停摆', 'A pause', '止まる音'), 250, 'bellHigh')
  fire('safe', t('找零', 'Loose change', 'おつり'), 190, 'valid', {
    x: 22,
    y: -6,
    end: { x: 78, y: -6 },
    repeat: 4,
    interval: 620,
    angle: 90,
    face: -90,
    shape: 'rect',
    length: 26,
    size: 14,
    speed: 95,
    rule: 'tp',
    graze: false,
  })
  return track
}
export const minutes = (locale: Locale) => [
  chime(locale),
  hands(locale),
  rewind(locale),
  secondThought(locale),
]
