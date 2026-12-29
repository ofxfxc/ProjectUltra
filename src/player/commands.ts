import type { Encounter } from '../engine/index.ts'
import { frame, stamp, text, type Ink } from './paint.ts'

// 图案顺序与 Encounter.command 的选项 id 对应。
const icons = [
  [
    '.........###',
    '........####',
    '.......###.#',
    '......###.#.',
    '.....###.#..',
    '.#..###.#...',
    '..####.#....',
    '...####.....',
    '..###..#....',
    '.###....#...',
    '###.........',
    '##..........',
  ],
  [
    '..########..',
    '.##########.',
    '##........##',
    '##........##',
    '##.##.##..##',
    '##........##',
    '##........##',
    '.##########.',
    '..#######...',
    '..###.......',
    '..##........',
    '..#.........',
  ],
  [
    '.......#....',
    '.......#....',
    '..#...###...',
    '.....#####..',
    '...#########',
    '.....#####..',
    '......###...',
    '..#....#....',
    '.###...#....',
    '#####.......',
    '.###.....#..',
    '..#.........',
  ],
  [
    '....####....',
    '....#..#....',
    '..########..',
    '.##########.',
    '##........##',
    '##...##...##',
    '##..####..##',
    '##..####..##',
    '##...##...##',
    '##........##',
    '.##########.',
    '..########..',
  ],
  [
    '.....##.....',
    '.....##.....',
    '....####....',
    '############',
    '.##########.',
    '..########..',
    '...######...',
    '..########..',
    '..###..###..',
    '.###....###.',
    '.##......##.',
    '............',
  ],
  [
    '.....##.....',
    '..########..',
    '############',
    '##........##',
    '##...##...##',
    '##...##...##',
    '.##..##..##.',
    '.##..##..##.',
    '..##....##..',
    '...######...',
    '....####....',
    '.....##.....',
  ],
]

/** @brief 菜单显示位置与点击热区共享布局。 */
export function slots(b: Encounter) {
  const options = b.options
  const count = Math.min(6, options.length)
  if (!count) return []
  const start = Math.floor(b.cursor / 6) * 6
  const w = Math.min(210, Math.floor(740 / count) - 8)
  return options.slice(start, start + 6).map((opt, i, arr) => ({
    opt,
    index: start + i,
    x: Math.round(384 - ((w + 8) * arr.length) / 2 + 4 + i * (w + 8)),
    y: 339,
    w,
    h: 48,
  }))
}

/** @brief 根据当前阶段绘制指令、判定条或结算提示。 */
export function commands(c: Ink, b: Encounter, story: boolean) {
  const amber = '#ffb341'
  const white = '#f7f4ff'
  const { stage, combat } = b
  c.fillStyle = '#030207'
  c.fillRect(0, 326, 768, 106)
  if (stage === 'timing') {
    text(c, combat.party[b.attacker].name + '  ·  光标进入亮区时按 Z', 384, 350, 18)
    frame(c, 126, 372, 516, 32, white, '#301931')
    c.fillStyle = '#fdb351'
    c.fillRect(480, 374, 64, 28)
    c.fillStyle = '#fffcba'
    c.fillRect(505, 374, 14, 28)
    c.fillStyle = '#fa3359'
    c.fillRect(Math.round(124 + b.meter * 512), 364, 8, 48)
    return
  }
  if (stage === 'won' || stage === 'lost') {
    text(c, stage === 'won' ? '战斗胜利' : '队伍倒下了', 384, 361, 24, amber)
    text(c, story ? 'Z  返回地图' : 'Z  重新挑战', 384, 402, 17)
    return
  }
  if (stage === 'log') {
    b.log.slice(0, 3).forEach((msg, i) => text(c, '✦  ' + msg, 38, 349 + i * 30, 17, white, 'left'))
    text(c, 'Z  继续 ›', 722, 404, 15, amber, 'right')
    return
  }
  if (stage === 'wave') {
    text(
      c,
      b.arena?.mode === 'gravity' ? '↑ / Z  跳跃，躲避蓝色弹幕' : '方向键移动，擦过弹幕积累 TP',
      384,
      365,
      20,
      white,
    )
    text(c, 'X  精细移动', 384, 401, 16, '#aaa4c7')
    return
  }
  for (const { opt, index, x, y, w, h } of slots(b)) {
    const focus = b.cursor === index
    const color = focus ? '#18101c' : amber
    frame(c, x, y, w, h, focus ? '#fff49a' : amber, focus ? '#ffc74c' : '#090710', 3)
    if (stage === 'command') stamp(c, icons[opt.id], x + 16, y + 12, 2, color)
    text(c, opt.text, x + w / 2 + (stage === 'command' ? 15 : 0), y + 23, 19, color, 'center', w - 12)
  }
  if (stage !== 'command' || combat.plans.length) text(c, 'X 返回', 734, 409, 15, '#c4bbd9', 'right')
  const hint = b.options[b.cursor]?.hint
  const name = combat.party[combat.actor].name
  const prefix = stage === 'command' ? name : stage === 'target' ? '选择目标' : '选择指令'
  text(c, b.message || prefix + '  ·  ' + hint, 384, 409, 16, b.message ? '#ff7c79' : white)
}
