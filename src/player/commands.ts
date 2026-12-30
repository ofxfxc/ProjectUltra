import { layers } from './layers.ts'
import { soulHint } from './arena/abilities.ts'
import { notePage } from './battle/note-pages.ts'
import { drawTargetCaption } from './battle/target-caption.ts'
import { targetMessage, targetRow, type TargetStyle } from './battle/targets.ts'
import { drawRetry } from './battle/retry.ts'
import { timing, type StrikeStyle } from './battle/timing.ts'
import { tell } from './speech.ts'
import {
  paginate,
  typeset,
  cursorPoint,
  type Encounter,
  type Rect,
  type MenuButton,
} from '../engine/index.ts'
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
  const scale = button.h < 22 || button.w < 24 ? 1 : 2
  const left = x - Math.floor((9 * scale) / 2),
    top = y - 4 * scale
  for (const dx of [-scale, 0, scale])
    for (const dy of [-scale, 0, scale]) stamp(c, cursorHeart, left + dx, top + dy, scale, '#11020d')
  stamp(c, cursorHeart, left, top, scale, b.flash ? 'white' : '#ff172f')
}

const orange = '#ff962c'
const white = '#fff9f0'
const actionKinds = ['attack', 'act', 'magic', 'item', 'spare', 'defend']

/** @brief 显示队员已锁定的指令，图标顺序和选令界面保持一致。 */
export function actionSymbol(c: Ink, kind: string, x: number, y: number, color: string) {
  const icon = icons[actionKinds.indexOf(kind)]
  if (icon) stamp(c, icon, x, y, 1, color)
}

function signal(opt: MenuButton['opt'] | undefined, time: number) {
  return opt?.highlight && !opt.disabled && Math.cos(time * 6.28) > 0.12
}

function button(c: Ink, b: Encounter, slot: MenuButton, time: number) {
  const { opt, index, x, w, h, y } = slot
  const focus = b.cursor === index
  c.save()
  if (opt.disabled) c.globalAlpha = focus ? 0.85 : 0.48
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  if (slot.list) {
    const cy = y + Math.floor(h / 2)
    const tint =
      opt.cost && opt.cost > b.combat.availableTP ? '#b694b8' : signal(opt, time) ? '#ffe650' : white
    const icon = opt.helpers?.length ? (opt.helpers.length > 1 ? '++ ' : '+ ') : ''
    text(c, icon + opt.text, x + 34, cy, Math.min(h - 4, 24), tint, 'left', w - 42)
  } else {
    const edge =
      opt.disabled && focus ? '#ff7a77' : signal(opt, time) ? '#fff' : focus ? '#ffed3e' : orange
    const cx = x + Math.floor(w / 2)
    c.fillStyle = edge
    c.fillRect(x + 2, y, w - 4, h)
    c.fillRect(x, y + 2, w, h - 4)
    c.fillStyle =
      opt.disabled && focus ? '#4f182f' : focus ? (signal(opt, time) ? '#fff' : '#fff11c') : '#000'
    c.fillRect(x + 2, y + 2, w - 4, h - 4)
    const ink = opt.disabled && focus ? '#fff2e7' : focus ? '#050307' : edge
    const symbol = opt.icon
    const glyph =
      typeof symbol === 'string' ? icons[actionKinds.indexOf(symbol)] : (symbol ?? icons[opt.id])
    if (glyph?.length) {
      const cols = glyph.reduce((n, s) => Math.max(n, s.length), 1)
      const scale = Math.max(
        1,
        Math.min(2, Math.floor((w - 6) / cols), Math.floor((h - 6) / glyph.length)),
      )
      stamp(
        c,
        glyph,
        cx - Math.floor((cols * scale) / 2),
        y + Math.floor((h - glyph.length * scale) / 2),
        scale,
        ink,
      )
    } else
      text(
        c,
        typeof symbol === 'string' ? symbol : opt.text,
        cx,
        y + Math.round(h / 2),
        Math.min(18, h - 6),
        ink,
        'center',
        w - 6,
      )
    if (opt.disabled) {
      c.globalAlpha = 1
      c.fillStyle = '#fa3652'
      const length = Math.min(w - 6, h - 6)
      for (let j = 0; j < length; j += 2)
        c.fillRect(cx - Math.floor(length / 2) + j, y + Math.floor((h + length) / 2) - j - 2, 4, 3)
    }
  }
  c.restore()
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

function footer(c: Ink, b: Encounter, time: number) {
  const options = b.options
  const totalPages = Math.ceil(options.length / b.pageSize)
  const opt = options[b.cursor]
  const back = b.stage !== 'command' || b.combat.plans.length > 0
  const fault = b.message
  const locked =
    opt?.disabled && (b.stage === 'command' || b.stage === 'branch')
      ? b.i18n.resolve(opt.lockHint ?? '@error.locked')
      : ''
  if (b.stage === 'command') {
    const flavor = b.i18n.resolve(b.menu.hint ?? b.spec.flavor ?? '')
    const description = locked || opt?.hint || ''
    const line = fault || flavor || description
    text(c, '*', 21, 355, 24, white, 'left')
    text(c, line, 47, 355, 24, fault ? '#ff786a' : white, 'left', 692)
    text(
      c,
      opt?.text ?? '',
      47,
      398,
      24,
      opt?.disabled ? '#ff8981' : signal(opt, time) ? '#fff' : orange,
      'left',
      105,
    )
    text(
      c,
      line !== description ? description : '',
      163,
      398,
      18,
      locked ? '#ff8981' : white,
      'left',
      totalPages > 1 ? 312 : 410,
    )
    if (totalPages > 1) text(c, '◀ ' + (b.page + 1) + '/' + totalPages + ' ▶', 536, 398, 16, orange)
    if (!opt?.disabled) text(c, b.i18n.t('ui.ok'), back ? 657 : 737, 398, 16, white, 'right')
  } else {
    c.fillStyle = '#574068'
    c.fillRect(475, 338, 2, 80)
    const hint = fault || locked || opt?.hint || ''
    const pages = measureHint(c, hint)
    const { page } = notePage(c, b, hint, pages.length, 2.4)
    const lines = pages[page]
    for (let i = 0; i < 3; i++)
      text(c, lines[i], 492, 345 + i * 20, 18, fault ? '#ff786a' : white, 'left', 252)
    if (totalPages > 1)
      text(c, '◀   ' + (b.page + 1) + ' / ' + totalPages + '   ▶', 570, 409, 17, orange)
    else if (!opt?.disabled) text(c, b.i18n.t('ui.ok'), 492, 409, 16, orange, 'left')
    else if (opt.cost && opt.cost > b.combat.availableTP)
      text(c, 'TP −' + (opt.cost - b.combat.availableTP), 492, 409, 16, '#ff8981', 'left')
  }
  if (back)
    text(c, b.i18n.t('ui.back'), 737, b.stage === 'command' ? 398 : 409, 16, '#ddd3f1', 'right', 84)
}

/** @brief 根据当前阶段绘制指令、判定条或结算提示。 */
export function commands(
  c: Ink,
  b: Encounter,
  story: boolean,
  lines: number,
  colors: readonly string[],
  time = b.elapsed,
  targets?: TargetStyle,
  strike?: StrikeStyle,
  occupied?: readonly Rect[],
) {
  const { stage } = b
  frame(c, 0, 326, 768, 106, '#fff', '#000', 4)
  if (stage === 'speech') return tell(c, b)
  if (stage === 'timing') return timing(c, b, colors, strike)
  if (stage === 'escaped') {
    text(c, b.i18n.resolve(b.departure?.title ?? '@ui.departed'), 384, 357, 24, '#9ae4ff', 'center', 696)
    text(c, story ? b.i18n.t('ui.map') : b.i18n.t('ui.restart'), 384, 402, 17)
    return
  }
  if (stage === 'won' || stage === 'lost') {
    const won = stage === 'won'
    const accent = won ? '#ffda58' : '#ff7889'
    const replies = b.spec.defeatLines
    const reply = !won && replies?.length ? replies[Math.min(b.attempt, replies.length) - 1] : undefined
    const r = Math.min(100, Math.round(b.elapsed * 420))
    if (!reply)
      for (const side of [-1, 1]) {
        const x = 384 + side * (79 + r)
        c.fillStyle = accent
        c.fillRect(x, 360, -side * r, 2)
        glint(c, x, 361, 5 + Math.sin(b.elapsed * 7), accent)
      }
    if (reply) text(c, b.i18n.resolve(reply), 384, 355, 20, accent, 'center', 698)
    else text(c, won ? b.i18n.t('ui.won') : b.i18n.t('ui.lost'), 384, 357, 24, accent, 'center', 150)
    if (!won && story) return drawRetry(c, b)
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
    text(c, b.i18n.t(soulHint(b.arena!)), 384, 362, 20, white)
    text(c, b.i18n.t('ui.slow'), 384, 400, 16, '#cbb3eb')
    return
  }
  const appearance = b.menu
  if (appearance.suspend) {
    text(c, b.i18n.resolve(appearance.hint ?? b.spec.flavor ?? ''), 384, 378, 22, white, 'center', 710)
    return
  }
  const buttons = b.buttons
  const view = { c, battle: b, time }
  let headingRight: number | undefined
  let focused: ReturnType<typeof targetRow>
  let header: ReturnType<typeof targetRow>
  for (const slot of buttons)
    layers.button.draw(b.events, { ...view, button: slot }, () => {
      if (!slot.table) return button(c, b, slot, time)
      const result = targetRow(view, slot, targets, header?.header)
      if (slot.index % 3 === 0) header = result
      if (slot === buttons[0]) headingRight = result?.headingRight
      if (result?.view.selected) focused = result
    })
  if (buttons[0]?.table) {
    const notice = targetMessage(view, buttons[0], headingRight)
    if (focused && focused.clipped !== undefined)
      drawTargetCaption(focused.view, buttons, focused.clipped, notice, occupied)
  } else footer(c, b, time)
  const selected = buttons.find((slot) => slot.index === b.cursor)
  if (selected && (selected.list || selected.marker || b.menu.hazards?.length))
    layers.cursor.draw(b.events, { c, battle: b, time, button: selected }, () =>
      interference(c, b, selected),
    )
}
