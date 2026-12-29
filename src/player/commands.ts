import { tell } from './speech.ts'
import { paginate, typeset, cursorPoint, type Encounter, type MenuButton } from '../engine/index.ts'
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

const orange = '#ff962c'
const white = '#fff9f0'
const actionKinds = ['attack', 'act', 'magic', 'item', 'spare', 'defend']

/** @brief 显示队员已锁定的指令，图标顺序和选令界面保持一致。 */
export function actionSymbol(c: Ink, kind: string, x: number, y: number, color: string) {
  const icon = icons[actionKinds.indexOf(kind)]
  if (icon) stamp(c, icon, x, y, 1, color)
}

function button(c: Ink, b: Encounter, slot: MenuButton) {
  const { opt, index, x, w, h, y } = slot
  const focus = b.cursor === index
  c.save()
  if (opt.disabled) c.globalAlpha = 0.48
  if (slot.list) {
    const foe = opt.side === 'enemy' ? b.combat.enemies[opt.id] : undefined
    const tint =
      foe?.mercy === 100
        ? '#ffeb36'
        : foe?.tired
          ? '#65bdff'
          : opt.cost && opt.cost > b.combat.availableTP
            ? '#b694b8'
            : white
    const icon = opt.helpers?.length ? (opt.helpers.length > 1 ? '++ ' : '+ ') : ''
    text(c, icon + opt.text, x + 34, y + 15, 24, tint, 'left', w - (slot.w > 300 && foe ? 235 : 42))
    if (foe && slot.w > 300) {
      text(c, 'HP', x + w - 160, y + 15, 14, '#fff', 'right')
      c.fillStyle = '#8a2244'
      c.fillRect(x + w - 153, y + 10, 64, 10)
      c.fillStyle = '#74ef62'
      c.fillRect(x + w - 153, y + 10, Math.ceil((64 * foe.hp) / foe.maxHp), 10)
      stamp(c, icons[4], x + w - 74, y + 9, 1, '#ffed29')
      text(c, foe.mercy + '%', x + w - 8, y + 15, 18, '#ffed29', 'right', 48)
    }
  } else {
    const edge = focus ? '#ffed3e' : orange
    const cx = x + Math.floor(w / 2)
    c.fillStyle = edge
    c.fillRect(x + 2, y, w - 4, h)
    c.fillRect(x, y + 2, w, h - 4)
    c.fillStyle = focus ? '#fff11c' : '#000'
    c.fillRect(x + 2, y + 2, w - 4, h - 4)
    stamp(c, icons[opt.id], cx - 12, y + 5, 2, focus ? '#050307' : edge)
    if (opt.disabled) {
      c.globalAlpha = 1
      c.fillStyle = '#fa3652'
      for (let j = 0; j < 14; j++) c.fillRect(cx - 14 + j * 2, y + 28 - j * 2, 5, 4)
    }
  }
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

const hints = new WeakMap<Ink, { key: string; pages: string[][] }>()

/** @brief 提示中的消耗和协作信息支持自动折行。只在文案或字体变化时重新测量。 */
function measureHint(c: Ink, hint: string) {
  const key = (typeof document === 'undefined' ? '' : document.fonts?.status) + ':' + hint
  const existing = hints.get(c)
  if (existing?.key === key) return existing.pages
  c.save()
  c.font = '18px UltraPixel,monospace'
  const pages = paginate(typeset(hint), {
    width: 250,
    rows: 3,
    lineHeight: 20,
    measure: (g) => Math.round(c.measureText(g).width),
  }).map((letters) => {
    const lines = ['', '', '']
    for (const letter of letters) lines[letter.y / 20] += letter.value
    return lines
  })
  c.restore()
  hints.set(c, { key, pages })
  return pages
}

function footer(c: Ink, b: Encounter) {
  const options = b.options
  const opt = options[b.cursor]
  const back = b.stage !== 'command' || b.combat.plans.length > 0
  const fault = b.message
  if (b.stage === 'command') {
    const flavor = b.i18n.resolve(b.menu.hint ?? b.spec.flavor ?? '')
    const line = fault || flavor || opt?.hint || ''
    text(c, '*', 21, 355, 24, white, 'left')
    text(c, line, 47, 355, 24, fault ? '#ff786a' : white, 'left', 692)
    text(c, opt?.text ?? '', 47, 398, 24, orange, 'left', 105)
    text(c, flavor ? (opt?.hint ?? '') : '', 163, 398, 18, white, 'left', 410)
    text(c, b.i18n.t('ui.ok'), back ? 657 : 737, 398, 16, white, 'right')
  } else {
    c.fillStyle = '#574068'
    c.fillRect(475, 338, 2, 80)
    const hint = fault || opt?.hint || ''
    const pages = measureHint(c, hint)
    const lines = pages[Math.floor(b.elapsed / 2.4) % pages.length]
    for (let i = 0; i < 3; i++)
      text(c, lines[i], 492, 345 + i * 20, 18, fault ? '#ff786a' : white, 'left', 252)
    if (options.length > 6)
      text(
        c,
        '◀   ' + (b.page + 1) + ' / ' + Math.ceil(options.length / 6) + '   ▶',
        570,
        409,
        17,
        orange,
      )
    else text(c, b.i18n.t('ui.ok'), 492, 409, 16, orange, 'left')
  }
  if (back)
    text(c, b.i18n.t('ui.back'), 737, b.stage === 'command' ? 398 : 409, 16, '#ddd3f1', 'right', 84)
}

/** @brief 根据当前阶段绘制指令、判定条或结算提示。 */
export function commands(c: Ink, b: Encounter, story: boolean, lines: number) {
  const { stage } = b
  frame(c, 0, 326, 768, 106, '#fff', '#000', 4)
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
  if (selected && (selected.list || b.menu.hazards?.length)) interference(c, b, selected)
}
