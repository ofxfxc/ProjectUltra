/** @file 卷先生负责战斗框和线轴。双人时让出对角安全区，独自出手才改变心形的控制方式。 */
import type { Locale } from '../../project/schema.ts'
import { spool, thread, listen } from './score.ts'
import { t } from './words.ts'
function running(tag: Locale) {
  const page = spool(tag, 5190)
  const { frame, fire } = page
  frame('hem', t('折边', 'Hem', '折り返し'), 0, { w: 274, h: 178, duration: 520, sides: 8 })
  for (let i = 0; i < 2; i++) {
    const id = fire('buttons-' + i, t('红扣', 'Red buttons', '赤いボタン'), 180 + i * 1960, 'button', {
      x: i ? 104 : -4,
      y: i ? 24 : 74,
      end: { x: i ? 104 : -4, y: i ? 84 : 14 },
      angle: i ? 179 : 1,
      step: i ? -2 : 2,
      speed: 127,
      repeat: 5,
      interval: 266,
      warning: 231,
      size: 16,
      life: 2850,
    })
    thread(page, id)
  }
  return page.track
}
function bobbin(tag: Locale) {
  const page = spool(tag, 5680)
  const { frame, fire, mark } = page
  frame('orbit', t('卷轴', 'Spool', '糸巻き'), 0, { w: 284, h: 196, sides: 16 })
  frame('length', t('拉长', 'Stretch', '伸ばす'), 1650, {
    w: 342,
    h: 159,
    sides: 16,
    duration: 1440,
    rotation: 11,
  })
  frame('roll', t('回弹', 'Release', '戻す'), 3380, {
    w: 254,
    h: 204,
    sides: 12,
    duration: 1130,
    rotation: -9,
  })
  const spindles = fire('cores', t('纺锤', 'Spindles', '紡錘'), 125, 'cotton', {
    x: 3,
    y: 54,
    end: { x: 97, y: 54 },
    size: 25,
    speed: 0,
    spin: 174,
    persistent: true,
    repeat: 2,
    interval: 1790,
    warning: 608,
    life: 2220,
  })
  mark('tick', t('弹开', 'Snap', '弾く'), 0, 'pulse', { when: listen(spindles, 'age', 2, 624) })
  const id = fire('lacing', t('串珠', 'Beads', '数珠'), 0, 'button', {
    anchor: 'contact',
    x: 50,
    y: 50,
    when: listen(spindles, 'age', 2, 729),
    aim: 'center',
    angle: -17,
    count: 5,
    spread: 96,
    turn: 18,
    speed: 101,
    size: 16,
    life: 3270,
  })
  thread(page, id)
  return page.track
}
function pull(tag: Locale) {
  const page = spool(tag, 5480)
  const { frame, fire } = page
  frame('tape', t('卷尺', 'Tape measure', '巻き尺'), 0, { w: 319, h: 139, sides: 0, duration: 570 })
  for (let n = 0; n < 3; n++) {
    const x = n % 2 ? 79 : 21
    const at = 233 + 1485 * n
    frame('shift-' + n, t('抽动', 'Tug', '引く'), at + 100, {
      cx: n % 2 ? 420 : 347,
      w: 302,
      h: 157,
      duration: 990,
      rotation: n % 2 ? 6 : -6,
    })
    const id = fire('twist-' + n, t('合股', 'Twine', '撚る'), at, 'button', {
      x,
      y: n % 2 ? 92 : 8,
      angle: 0,
      aim: 'soul',
      size: 17,
      speed: 93,
      spread: 72,
      count: 3,
      warning: 502,
      life: 3030,
    })
    thread(page, id)
  }
  return page.track
}
function unwind(tag: Locale) {
  const page = spool(tag, 6190, 'dash', 5)
  const { frame, mark, fire } = page
  frame('ring', t('空轴', 'Empty spool', '空の軸'), 0, { w: 283, h: 194, sides: 18 })
  for (let i = 0; i < 4; i++) {
    const at = 130 + i * 1260
    const id = fire('loop-' + i, t('断口', 'Cut end', '切り口'), at, 'button', {
      x: i % 2 ? 71 : 29,
      y: i < 2 ? 33 : 67,
      angle: 12 + i * 29,
      size: 15,
      speed: 108,
      turn: i % 2 ? -38 : 38,
      count: 10,
      spread: 360,
      warning: 534,
      life: 2620,
    })
    thread(page, id)
    const trail = listen(id, 'parry', 3)
    mark('tap-' + i, t('解开', 'Untie', 'ほどく'), 0, 'bellLow', { when: trail })
    fire('loose-' + i, t('线星', 'Thread star', '糸の星'), 0, 'star', {
      when: trail,
      x: 50,
      y: 50,
      anchor: 'contact',
      speed: 23,
      ay: 56,
      size: 13,
      rule: 'tp',
      damage: 4,
      life: 1140,
      graze: false,
    })
  }
  return page.track
}
function truce(tag: Locale) {
  const { track, fire, frame } = spool(tag, 3450)
  frame('still', t('歇业', 'Closed', '休業'), 0, { w: 229, h: 178, sides: 10 })
  fire('studs', t('顶针', 'Thimbles', '指ぬき'), 50, 'stud', {
    x: 23,
    y: -6,
    end: { x: 78, y: -6 },
    rule: 'heal',
    damage: 5,
    repeat: 5,
    interval: 434,
    speed: 94,
    life: 2780,
    graze: false,
  })
  return track
}
export const yarn = (tag: Locale) => [
  { ...running(tag), names: t('扣子排成行', 'Buttons in a Row', 'ボタンの行列') },
  { ...bobbin(tag), names: t('绕指线', 'Round My Finger', '指にからむ糸') },
  { ...pull(tag), names: t('留一线', 'By a Thread', '糸一本の差') },
  { ...unwind(tag), names: t('脱线的星星', 'Loose Stars', 'ほつれた星') },
  { ...truce(tag), names: t('把线头藏好', 'Tuck in the Ends', '糸端をしまって') },
]
