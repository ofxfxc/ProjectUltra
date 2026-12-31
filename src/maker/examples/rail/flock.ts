/** @file 剪票燕沿轨道发车票，擦过其中一张能留下票根。单独出招时会将未击碎的票撕成飞羽。 */
import type { Locale } from '../../project/draft.ts'
import { score, listen } from './score.ts'
import { t } from './language.ts'

const slip = { shape: 'rect', size: 12, length: 23 } as const
function carriage(locale: Locale) {
  const { track, fire, mark } = score(locale, 4820)
  const paper = fire('checks', t('验票', 'Ticket check', '検札'), 160, 'ticket', {
    x: 106,
    y: 23,
    end: { x: 106, y: 77 },
    angle: 180,
    repeat: 7,
    interval: 533,
    spin: -43,
    speed: 134,
    warning: 154,
    ...slip,
  })
  mark('stamp', t('捡起票根', 'Keep stub', '半券を拾う'), 0, 'chest', {
    when: listen(paper, 'graze'),
    send: { channel: 'J', write: 'on' },
  })
  fire('ribbon', t('票根打孔', 'Confetti', '切符の紙吹雪'), 0, 'spark', {
    when: listen(paper, 'graze', 3),
    x: 50,
    y: 50,
    anchor: 'contact',
    speed: 66,
    ay: 144,
    angle: -90,
    count: 5,
    spread: 165,
    size: 8,
    life: 412,
    rule: 'decoration',
    graze: false,
  })
  return track
}
function chase(locale: Locale) {
  const { track, fire } = score(locale, 5170)
  const flock = fire('return', t('晚归', 'Home late', '遅い帰り'), 315, 'swallow', {
    x: -3,
    y: 74,
    end: { x: -3, y: 18 },
    angle: -28,
    step: 14,
    speed: 144,
    size: 17,
    turn: 9,
    repeat: 5,
    interval: 808,
    warning: 110,
  })
  fire('lost', t('落羽', 'Moult', '落とした羽'), 0, 'feather', {
    when: listen(flock, 'age', 5, 911),
    anchor: 'contact',
    x: 50,
    y: 50,
    shape: 'capsule',
    length: 12,
    size: 7,
    angle: 65,
    face: 30,
    spin: 67,
    ay: 33,
    ax: -15,
    speed: 44,
    life: 1910,
    warning: 221,
  })
  return track
}
function voided(locale: Locale) {
  const { track, fire, mark, frame } = score(locale, 6070, 'shot', 4)
  frame('press', t('打孔钳', 'Clip joint', '鋏の口'), 40, { w: 227, h: 218, sides: 8, duration: 670 })
  for (let j = 0; j < 2; j++) {
    const pack = fire('fare-' + j, t('废票', 'Voided ticket', '無効券'), 100 + 760 * j, 'ticket', {
      ...slip,
      x: j ? 72 : 28,
      y: -6,
      end: { x: j ? 41 : 59, y: -6 },
      angle: 90,
      face: -90,
      size: 16,
      length: 30,
      repeat: 3,
      interval: 1550,
      speed: 72,
      spin: j ? -25 : 25,
      warning: 87,
    })
    const breakTicket = listen(pack, 'break', 3)
    mark('ping-' + j, t('作废', 'Void', '無効'), 0, 'shutter', { when: breakTicket })
    fire('feathers-' + j, t('撕碎', 'Tear along line', '切り離す'), 0, 'feather', {
      when: listen(pack, 'age', 3, 1340, true),
      x: 50,
      y: 50,
      anchor: 'contact',
      count: 6,
      spread: 360,
      angle: j ? 13 : 44,
      shape: 'capsule',
      length: 13,
      size: 7,
      speed: 105,
      spin: j ? 84 : -84,
      warning: 181,
      life: 1800,
    })
    fire('token-' + j, t('回程票', 'Return fare', '帰りの切符'), 0, 'valid', {
      ...slip,
      when: breakTicket,
      x: 50,
      y: 50,
      anchor: 'contact',
      aim: 'soul',
      angle: 0,
      speed: 91,
      rule: 'heal',
      damage: 3,
      graze: false,
    })
  }
  return track
}
function home(locale: Locale) {
  const { track, fire } = score(locale, 3420, 'free', 2)
  fire('flock', t('归巢', 'To the nest', '巣へ'), 120, 'swallow', {
    x: -6,
    y: 70,
    end: { x: -6, y: 36 },
    speed: 138,
    angle: -26,
    step: 8,
    count: 2,
    repeat: 4,
    interval: 553,
    spread: 12,
    size: 18,
    rule: 'decoration',
    graze: false,
  })
  fire('pass', t('赠票', 'Complimentary', '招待券'), 270, 'valid', {
    ...slip,
    x: 106,
    y: 33,
    end: { x: 106, y: 67 },
    repeat: 4,
    interval: 603,
    angle: 180,
    speed: 105,
    rule: 'heal',
    graze: false,
    damage: 5,
  })
  return track
}
export const flock = (locale: Locale) => [carriage(locale), chase(locale), voided(locale), home(locale)]
