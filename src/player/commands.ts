import { tell } from './speech.ts'
import { cursorPoint, type Encounter, type MenuButton } from '../engine/index.ts'
import { frame, stamp, text, glint, type Ink } from './paint.ts'
import { beat } from './effects/motion.ts'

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

const cursorHeart = [
  '.##...##.',
  '####.####',
  '#########',
  '#########',
  '.#######.',
  '..#####..',
  '...###...',
  '....#....',
]

/** @brief 命中点与键鼠光标使用同一坐标。预警音符为空心，激活时实心。 */
function interference(c: Ink, b: Encounter, button: MenuButton) {
  for (const h of b.menu.hazards ?? []) {
    const x = Math.round(h.x),
      y = Math.round(h.y),
      r = Math.round(h.radius)
    const color = h.warning ? '#fff3ac' : '#ff55c4'
    c.fillStyle = color
    c.fillRect(x + r - 3, y - 30, 3, 30)
    c.fillRect(x + r - 3, y - 30, 8, 4)
    for (let i = -r; i <= r; i++) {
      const half = Math.round(Math.sqrt(r * r - i * i))
      c.fillRect(x - half, y + i, half * 2 + 1, 1)
      if (h.warning && half > 2) {
        c.fillStyle = '#080617'
        c.fillRect(x - half + 2, y + i, half * 2 - 3, 1)
        c.fillStyle = color
      }
    }
  }
  const { x, y } = cursorPoint(button)
  for (const dx of [-2, 0, 2])
    for (const dy of [-2, 0, 2]) stamp(c, cursorHeart, x - 9 + dx, y - 8 + dy, 2, '#11020d')
  stamp(c, cursorHeart, x - 9, y - 8, 2, b.flash ? 'white' : '#ff172f')
}

const orange = '#ff9333'
const white = '#fff9f0'
const actionKinds = ['attack', 'act', 'magic', 'item', 'spare', 'defend']

/** @brief 显示队员已锁定的指令，图标顺序和选令界面保持一致。 */
export function actionSymbol(c: Ink, kind: string, x: number, y: number, color: string) {
  const icon = icons[actionKinds.indexOf(kind)]
  if (icon) stamp(c, icon, x, y, 1, color)
}

function button(c: Ink, b: Encounter, slot: MenuButton) {
  const { opt, index, x, w, h } = slot
  c.save()
  if (opt.disabled) c.globalAlpha = 0.48
  const focus = b.cursor === index
  const action = b.stage === 'command'
  const color = focus ? '#180b19' : orange
  const y = slot.y
  // 台阶转角与深色底边让当前指令从操作栏浮起。
  const box = (pad: number, fill: string) => {
    c.fillStyle = fill
    c.fillRect(x + pad, y + 4 + pad, w - 2 * pad, h - 8 - 2 * pad)
    c.fillRect(x + 4 + pad, y + pad, w - 8 - 2 * pad, h - 2 * pad)
  }
  box(0, focus ? '#fff7b1' : '#f78224')
  box(3, focus ? '#ffbb37' : '#10080e')
  c.fillStyle = focus ? '#ff912b' : '#572410'
  c.fillRect(x + 7, y + h - 7, w - 14, 4)
  if (focus) {
    c.fillStyle = '#ffdb55'
    c.fillRect(x + 7, y + 3, w - 14, 4)
    const blink = 2 + Math.round(Math.cos(b.elapsed * 6) * 2)
    for (const side of [-1, 1]) {
      const corner = side === -1 ? x - 1 : x + w + 1
      c.fillStyle = '#fff'
      c.fillRect(corner + (side === -1 ? 0 : -8), y - 1, 8, 3)
      c.fillRect(corner + (side === -1 ? 0 : -3), y - 1, 3, 8)
    }
    glint(c, x + w - 6, y + 5, 4 + blink, '#fff7a1')
  }
  if (action) stamp(c, icons[opt.id], x + 16, y + 11, 2, color)
  text(
    c,
    opt.text,
    x + w / 2 + (action ? 16 : 0),
    y + 22,
    action ? 24 : 20,
    color,
    'center',
    w - (action ? 53 : 20),
  )
  c.restore()
}

function timing(c: Ink, b: Encounter) {
  text(c, b.i18n.t('ui.timing', { hero: b.combat.party[b.attacker].name }), 384, 348, 18)
  frame(c, 126, 370, 516, 34, white, '#240f2d')
  for (let i = 0; i < 32; i++) {
    c.fillStyle = i % 4 ? '#52223d' : '#a54b52'
    c.fillRect(128 + i * 16, 372, 2, i % 4 ? 6 : 11)
    c.fillRect(128 + i * 16, i % 4 ? 396 : 391, 2, i % 4 ? 6 : 11)
  }
  c.fillStyle = '#f68325'
  c.fillRect(480, 372, 64, 30)
  c.fillStyle = '#ffdc44'
  c.fillRect(494, 372, 36, 30)
  c.fillStyle = '#fff9e2'
  c.fillRect(506, 366, 12, 42)
  const x = Math.round(128 + b.meter * 512)
  for (let j = 5; j > 0; j--) {
    c.fillStyle = '#fb365844'
    c.fillRect(Math.max(128, x - j * 5), 369, 4, 36)
  }
  frame(c, x - 6, 362, 12, 50, '#2c111d', '#ff244c')
  c.fillStyle = '#fff'
  c.fillRect(x - 2, 366, 4, 42)
}

function footer(c: Ink, b: Encounter) {
  const opt = b.options[b.cursor]
  const command = b.stage === 'command'
  const back = !command || b.combat.plans.length > 0
  const prefix = command
    ? b.i18n.resolve(b.combat.party[b.combat.actor].name)
    : b.stage === 'target'
      ? b.i18n.t('ui.target')
      : b.i18n.t('ui.action')
  const flavor =
    command && !back && b.cursor === 0 ? b.i18n.resolve(b.menu.hint ?? b.spec.flavor ?? '') : undefined
  const message = b.message || flavor || prefix + ' · ' + (opt?.hint ?? '')
  const color = b.message ? '#ff786a' : white
  glint(c, 33, 408, 6 + 2 * Math.sin(b.elapsed * 5), b.message ? '#ff5a64' : '#ffc450')
  text(c, message, 53, 408, 17, color, 'left', 548)
  if (back) text(c, b.i18n.t('ui.back'), 737, 408, 15, '#cfbbf6', 'right')
  text(c, b.i18n.t('ui.ok'), back ? 657 : 737, 408, 15, '#fff1c8', 'right')
}

/** @brief 根据当前阶段绘制指令、判定条或结算提示。 */
export function commands(c: Ink, b: Encounter, story: boolean, lines: number) {
  const { stage } = b
  c.fillStyle = '#030207'
  c.fillRect(0, 326, 768, 106)
  if (stage === 'speech') return tell(c, b)
  if (stage === 'timing') return timing(c, b)
  if (stage === 'won' || stage === 'lost') {
    const won = stage === 'won'
    const accent = won ? '#ffda58' : '#ff7889'
    const r = Math.min(100, Math.round(b.elapsed * 420))
    for (const side of [-1, 1]) {
      const x = 384 + side * (75 + r)
      c.fillStyle = accent
      c.fillRect(x, 360, -side * r, 2)
      glint(c, x, 361, 5 + Math.sin(b.elapsed * 7), accent)
    }
    text(c, won ? b.i18n.t('ui.won') : b.i18n.t('ui.lost'), 384, 361, 24, accent)
    text(c, story ? b.i18n.t('ui.map') : b.i18n.t('ui.restart'), 384, 402, 17)
    return
  }
  if (stage === 'log') {
    const start = Math.max(0, lines - 3)
    b.log.slice(start, lines).forEach((msg, i) => {
      const active = Math.floor(b.elapsed / beat) === start + i
      glint(c, 31, 349 + i * 30, active ? 7 : 3, active ? '#ffb43a' : '#9974e8')
      text(c, msg, 52, 349 + i * 30, 17, active ? '#ffdb6b' : white, 'left', 585)
    })
    text(c, b.i18n.t('ui.next'), 737, 404, 15, orange, 'right')
    return
  }
  if (stage === 'wave') {
    text(c, b.i18n.t('soul.' + b.arena!.mode), 384, 362, 20, white)
    text(c, b.i18n.t('ui.slow'), 384, 400, 16, '#cbb3eb')
    return
  }
  const buttons = b.buttons
  for (const slot of buttons) button(c, b, slot)
  footer(c, b)
  const selected = buttons.find((slot) => slot.index === b.cursor)
  if (selected && b.menu.hazards?.length) interference(c, b, selected)
}
