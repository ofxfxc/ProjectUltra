/** @file 鲸灯的变框、鱼群和烟火。第一条擦身的纸鱼会被带到结局。 */
import type { Locale } from '../project/draft.ts'
import { t } from './market-lines.ts'
import { listen, score } from './market-score.ts'

/** @brief 两支鱼群相向游过。命中和擦过同一条鱼有不同的结果。 */
function estuary(locale: Locale) {
  const { track, fire, frame, mark } = score(locale, 5380)
  frame('mouth', t('入海口', 'Estuary', '河口'), 80, { w: 276, h: 177, rotation: -5, duration: 840 })
  const east = fire('tide', t('涨潮', 'Incoming tide', '満ち潮'), 130, 'sprat', {
    x: 105,
    y: 17,
    end: { x: 105, y: 77 },
    repeat: 6,
    interval: 573,
    angle: 180,
    count: 2,
    spread: 18,
    speed: 165,
    size: 16,
    warning: 134,
  })
  const west = fire('return', t('回流', 'Undertow', '引き潮'), 540, 'sprat', {
    x: -5,
    y: 84,
    end: { x: -5, y: 18 },
    repeat: 5,
    interval: 663,
    angle: 0,
    speed: 146,
    size: 17,
    warning: 150,
    turn: 4,
  })
  for (const [i, fish] of [east, west].entries()) {
    mark('stowaway-' + i, t('袖中藏鱼', 'A stowaway', '袖の中'), 0, 'bellHigh', {
      when: listen(fish, 'graze'),
      send: { channel: 'N', write: 'on' },
    })
    fire('splash-' + i, t('溅起水花', 'Spray', '水しぶき'), 0, 'drop', {
      when: listen(fish, 'hit', 4),
      x: 50,
      y: 50,
      anchor: 'contact',
      count: 4,
      spread: 112,
      angle: -90,
      ay: 165,
      speed: 76,
      life: 560,
      rule: 'decoration',
      size: 7,
      graze: false,
    })
  }
  frame('turn', t('潮汐反转', 'Tide turns', '潮目'), 1790, {
    w: 223,
    h: 194,
    sides: 10,
    rotation: 6,
    duration: 1050,
  })
  frame('dock', t('靠岸', 'Back ashore', '着岸'), 3950, { duration: 1110 })
  return track
}

/** @brief 向上打掉尚未绽放的火种能收集铜钱。没打中则在原地绽成一圈火花。 */
function rockets(locale: Locale) {
  const { track, fire, frame, mark } = score(locale, 5680, 'shot', 4)
  frame('window', t('观景窗', 'Viewing window', '見晴らし窓'), 40, {
    w: 226,
    h: 210,
    sides: 8,
    duration: 640,
  })
  const seed = fire('fuse', t('烟火种子', 'Firework seed', '花火の種'), 80, 'lantern', {
    x: 22,
    y: -6,
    end: { x: 78, y: -6 },
    repeat: 3,
    interval: 1430,
    speed: 71,
    size: 22,
    life: 3500,
    warning: 145,
  })
  fire('sky', t('八方开花', 'Eight petals', '八つの花弁'), 0, 'comet', {
    x: 50,
    y: 50,
    anchor: 'contact',
    when: listen(seed, 'age', 3, 981, true),
    speed: 101,
    count: 8,
    spread: 360,
    angle: 12,
    turn: 9,
    life: 2110,
    size: 13,
    warning: 138,
  })
  fire('reward', t('拆线奖励', 'Snip the fuse', '導火線を切った'), 0, 'token', {
    x: 50,
    y: 50,
    anchor: 'contact',
    when: listen(seed, 'break', 3),
    aim: 'soul',
    angle: 0,
    rule: 'tp',
    damage: 7,
    size: 16,
    speed: 118,
    life: 2080,
    graze: false,
  })
  mark('payout', t('拆除', 'Disarmed', '取り外し'), 0, 'chest', { when: listen(seed, 'break', 3) })
  frame('home', t('看台', 'Grandstand', '客席'), 4750, { duration: 760 })
  return track
}

/** @brief 横拉的灯绳给玩家留下缺口。可绕行，也能从灯笼之间冲过去。 */
function thread(locale: Locale) {
  const { track, fire, frame, mark, heart } = score(locale, 5400, 'free', 4)
  frame('pull', t('绷紧', 'Pull taut', '張る'), 10, { w: 285, h: 155, duration: 675 })
  mark('change', t('准备冲刺', 'Get set', '用意'), 450, 'notice')
  // 外部控制与图案使用同一份时钟。第一次发射前切好控制模式。
  heart('dash', t('冲刺穿灯', 'Dash through', 'ダッシュ'), 710, 'dash')
  const lamps = [12, 47, 67, 90]
  for (const [i, y] of lamps.entries()) {
    if (i === 2) continue
    fire('out-' + i, t('出发 ' + (i + 1), 'Outbound ' + (i + 1), '往路 ' + (i + 1)), 870, 'lantern', {
      x: 105,
      y,
      repeat: 2,
      interval: 2370,
      angle: 180,
      size: 20,
      warning: 230,
      speed: 172,
      life: 2050,
    })
  }
  for (const [i, y] of lamps.entries()) {
    if (i === 1) continue
    fire('back-' + i, t('折返 ' + (i + 1), 'Return ' + (i + 1), '復路 ' + (i + 1)), 2160, 'ticket', {
      x: -4,
      y,
      angle: 0,
      size: 17,
      warning: 214,
      spin: 137,
      speed: 144,
      life: 2280,
    })
  }
  frame('slack', t('放松', 'Slack', 'ゆるめる'), 4270, { duration: 875 })
  return track
}

/** @brief 压力降低后用可接住的铜钱和两盏慢灯收尾。 */
function gift(locale: Locale) {
  const { track, fire, mark } = score(locale, 3690)
  fire('treat', t('找零', 'Keep the change', 'おつり'), 200, 'token', {
    x: 16,
    y: -5,
    end: { x: 82, y: -5 },
    repeat: 6,
    interval: 380,
    angle: 90,
    speed: 139,
    size: 16,
    life: 2090,
    graze: false,
    rule: 'tp',
    damage: 5,
  })
  fire('glow', t('摇晃的灯', 'Rocking lanterns', 'ゆれる提灯'), 700, 'lantern', {
    x: 104,
    y: 53,
    angle: 180,
    count: 2,
    spread: 41,
    speed: 112,
    warning: 229,
    size: 16,
    life: 2800,
    damage: 2,
  })
  mark('last', t('散场铃', 'Last bell', '終演の鐘'), 3100, 'bellHigh')
  return track
}

function inversion(locale: Locale) {
  const { track, fire, frame, heart, mark } = score(locale, 5840, 'gravity', 4)
  frame('boat', t('船底', 'Hull', '船底'), 0, { w: 292, h: 144, duration: 750 })
  fire('low', t('沿甲板前进', 'Along the deck', '甲板を進む'), 190, 'drum', {
    x: 104,
    y: 94,
    angle: 180,
    speed: 167,
    size: 19,
    life: 2210,
    warning: 189,
  })
  mark('ring', t('翻船预告', 'Brace for a roll', '転覆の合図'), 1990, 'bellLow')
  heart('swap', t('倒悬', 'Gravity flips', '重力反転'), 2500, 'gravity', { pull: 'up', impulse: 56 })
  frame('keel', t('翻过船舷', 'Roll over', '舟がひっくり返る'), 2490, {
    w: 279,
    h: 156,
    rotation: 7,
    duration: 730,
  })
  fire('high', t('倒过来的桨', 'Upside-down oar', '逆さまの櫂'), 3070, 'drum', {
    x: -4,
    y: 6,
    angle: 0,
    speed: 177,
    size: 19,
    life: 2200,
    warning: 206,
  })
  fire('high-tip', t('顶上的铜钱', 'Coin overhead', '天井の小銭'), 3500, 'token', {
    x: -4,
    y: 36,
    angle: 0,
    speed: 160,
    rule: 'tp',
    damage: 6,
    size: 15,
    graze: false,
  })
  frame('end', t('落地', 'Land', '着地'), 4800, { duration: 890 })
  heart('loose', t('松开', 'Release', '解放'), 5250, 'free')
  return track
}

export function tides(locale: Locale) {
  return [estuary(locale), rockets(locale), thread(locale), gift(locale), inversion(locale)]
}
