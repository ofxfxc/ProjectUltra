/** @file 两位摊主的六段独立弹谱。右侧抛团子，左侧分两拍敲鼓。单人上场也有自己的谱。 */
import type { Locale } from '../project/draft.ts'
import { t } from './market-lines.ts'
import { listen, score } from './market-score.ts'

function skewer(locale: Locale) {
  const { track, fire, mark } = score(locale, 4750)
  const flavors = [
    t('三色串 · 莓果', 'Skewer · berry', '三色串・いちご'),
    t('三色串 · 米香', 'Skewer · rice', '三色串・しろ'),
    t('三色串 · 抹茶', 'Skewer · tea', '三色串・お茶'),
  ]
  for (const [i, clip] of (['berry', 'mochi', 'matcha'] as const).entries()) {
    fire(clip, flavors[i], 190 + i * 198, clip, {
      x: 104,
      y: 88,
      repeat: 2,
      interval: 1860,
      angle: -120,
      speed: 246 - i * 13,
      ay: 176,
      size: 18,
      life: 2600,
      warning: 136,
    })
  }
  fire('tip', t('竹签上的铜钱', 'Tip jar', '竹串の小銭'), 1040, 'token', {
    x: 104,
    y: 77,
    repeat: 2,
    interval: 1860,
    angle: -123,
    speed: 218,
    ay: 180,
    size: 14,
    damage: 5,
    rule: 'tp',
    graze: false,
  })
  mark('berry-ring', t('擦过莓果', 'Berry skim', 'いちごをかすめる'), 0, 'bellHigh', {
    when: listen('berry', 'graze', 2),
  })
  return track
}

function reply(locale: Locale) {
  const { track, fire, mark } = score(locale, 4540)
  // 镜像在出手者的方向设置下完成，谱面保持从右向左书写。
  const pair = {
    x: 104,
    angle: 180,
    size: 18,
    repeat: 2,
    interval: 1830,
    speed: 146,
    life: 2110,
    warning: 175,
  }
  fire('low', t('低音鼓', 'Low drum', '低い音'), 60, 'drum', { ...pair, y: 72, end: { x: 104, y: 30 } })
  fire('tap', t('鼓槌回应', 'Answering beat', '返し打ち'), 407, 'drum', {
    ...pair,
    y: 49,
    end: { x: 104, y: 60 },
  })
  for (const [i, at] of [60, 407, 1890, 2237].entries())
    mark(
      'beat-' + i,
      t('落槌 ' + (i + 1), 'Beat ' + (i + 1), '太鼓 ' + (i + 1)),
      at,
      i % 2 ? 'bellHigh' : 'bellLow',
    )
  fire('answer', t('第三拍 · 回礼', 'Third beat · gift', '三拍め・お返し'), 1000, 'token', {
    x: 104,
    y: 30,
    end: { x: 104, y: 74 },
    interval: 1830,
    repeat: 2,
    angle: 180,
    speed: 160,
    rule: 'tp',
    damage: 5,
    graze: false,
    size: 14,
  })
  return track
}

function steam(locale: Locale) {
  const { track, fire, frame } = score(locale, 4800)
  frame('lid', t('揭开蒸笼', 'Lift the lid', 'ふたを取る'), 280, {
    w: 240,
    h: 184,
    sides: 12,
    duration: 720,
  })
  const plume = fire('steam', t('蒸汽排成一列', 'Rising steam', '湯気の列'), 200, 'bubble', {
    x: 12,
    y: 103,
    end: { x: 88, y: 103 },
    angle: -90,
    step: -1,
    repeat: 8,
    interval: 414,
    speed: 117,
    life: 2300,
    warning: 162,
    size: 16,
  })
  fire('scatter', t('水珠落下', 'Drip', 'しずく'), 0, 'drop', {
    x: 50,
    y: 50,
    anchor: 'contact',
    when: listen(plume, 'age', 8, 1140, true),
    count: 2,
    spread: 116,
    angle: 90,
    speed: 98,
    ay: 57,
    size: 12,
    life: 1380,
    warning: 142,
  })
  frame('rim', t('盖好', 'Lid down', 'ふたを戻す'), 3900, { duration: 790 })
  return track
}

function syncopate(locale: Locale) {
  const { track, fire, mark } = score(locale, 4650)
  const note = fire('roll', t('滚奏', 'Roll', '連打'), 140, 'drum', {
    x: 105,
    y: 82,
    aim: 'soul',
    angle: 0,
    repeat: 4,
    interval: 890,
    speed: 128,
    life: 2400,
    warning: 230,
    end: { x: 105, y: 12 },
    size: 18,
  })
  fire('echo', t('余音化成花瓣', 'Petal echo', '花びらのこだま'), 70, 'blossom', {
    x: 50,
    y: 50,
    anchor: 'contact',
    when: listen(note, 'graze', 2),
    aim: 'heading',
    angle: 0,
    count: 4,
    spread: 360,
    speed: 61,
    rule: 'decoration',
    size: 8,
    graze: false,
    life: 550,
  })
  mark('accent', t('回声', 'Echo', 'こだま'), 0, 'bellLow', { when: listen(note, 'graze', 2) })
  return track
}

function lonely(locale: Locale) {
  const { track, fire, frame } = score(locale, 5050, 'free', 4)
  frame('left', t('摊子偏了', 'Tilting stall', '屋台が傾く'), 260, {
    rotation: 12,
    w: 246,
    h: 174,
    duration: 1180,
  })
  fire('over', t('没接住的一串', 'A missed catch', '落ちるだんご'), 140, 'berry', {
    x: 8,
    y: -6,
    end: { x: 85, y: -6 },
    angle: 87,
    repeat: 6,
    interval: 550,
    ay: 55,
    count: 3,
    spread: 61,
    speed: 102,
    size: 17,
    warning: 220,
  })
  frame('right', t('另一侧', 'Other side', '反対側'), 1720, {
    rotation: -10,
    w: 246,
    h: 174,
    duration: 1320,
  })
  frame('safe', t('扶正', 'Set it right', 'まっすぐに'), 3570, { duration: 880 })
  return track
}

function solo(locale: Locale) {
  const { track, fire, mark } = score(locale, 4830, 'guard', 4)
  // 单人鼓阵。迎向四次明确的打点，末尾从两侧轮流接拍。
  for (const [i, [x, y]] of [
    [50, 9],
    [84, 50],
    [50, 89],
    [16, 50],
    [84, 50],
    [16, 50],
  ].entries()) {
    const at = 210 + i * 690
    fire('solo-' + i, t('独奏 ' + (i + 1), 'Solo ' + (i + 1), '独奏 ' + (i + 1)), at, 'drum', {
      x,
      y,
      aim: 'center',
      angle: 0,
      warning: 190,
      life: 1180,
      speed: 126,
      size: 16,
    })
    mark(
      'down-' + i,
      t('点拍 ' + (i + 1), 'Downbeat ' + (i + 1), '合図 ' + (i + 1)),
      at,
      i % 2 ? 'bellHigh' : 'bellLow',
    )
  }
  return track
}

export const stalls = (locale: Locale) =>
  [skewer, reply, steam, syncopate, lonely, solo].map((f) => f(locale))
