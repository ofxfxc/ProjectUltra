import { visualEffects } from './visuals.ts'
import { memberInk } from './battle/colors.ts'
import { actionPose, type ActionPose } from './effects/windup.ts'
import { layers } from './layers.ts'
import { ease, entrance } from './battle/entrance.ts'
import { reaction, overprint } from './effects/reaction.ts'
import { advanceStage } from './battle/reflow.ts'
import { enemyPlacement, enemySlots, partyPlacement } from './battle/formation.ts'
import { balloon, type BubbleTheme } from './bubbles.ts'
import type { Encounter, Game, Point, EnemyPose, Rect } from '../engine/index.ts'
import type { StrikeStyle } from './battle/timing.ts'
import type { ListStyle } from './battle/entries.ts'
import { costumeBounds } from './wardrobe.ts'
import { enemyBody, focusEnemy } from './battle/focus.ts'
import type { AimStyle } from './battle/aim.ts'
import type { TargetStyle } from './battle/targets.ts'
import { drawGauge, type TensionStyle } from './battle/gauge.ts'
import type { PartyCardStyle } from './battle/cards.ts'
import { drawPartyCard, partyCards } from './battle/hud.ts'
import { commands } from './commands.ts'
import { drawArena, type ArenaView } from './arena/view.ts'
import { frame, grid, stamp, text, type Ink } from './paint.ts'
import { drawNumbers } from './battle/numbers.ts'
import { impact, motion, shown, transition, type Motion } from './effects/motion.ts'

/** @brief 由实际指令派生的队友姿势。 */
export type PartyPose =
  | 'idle'
  | 'guard'
  | 'hit'
  | 'attack'
  | 'ko'
  | 'walk'
  | 'cast'
  | 'act'
  | 'item'
  | 'victory'

/** @brief 可替换的美术接口。默认战斗布局按在场人数排列，超过三人使用多列。 */
export interface Skin {
  colors: string[]
  /** @brief 超出 colors 长度的队员依次循环使用这些颜色，可用于临时援军。 */
  extraColors?: readonly string[]
  /** @brief 自定义绘制弹体或叠加调试判定。训练与剧情共用。 */
  arena?: ArenaView
  bubbles?: BubbleTheme
  gauge?: TensionStyle
  targets?: TargetStyle
  aim?: AimStyle
  /** @brief 队员卡的血量、头像、护盾和文字。每个队员均可用 styles.card 继续覆盖。 */
  cards?: PartyCardStyle
  list?: ListStyle
  strike?: StrikeStyle
  /** @brief 敌人头顶或旁边的额外状态条。默认只在行动结算的数值变化后短暂出现。 */
  labels?: 'always' | 'changes' | 'never'
  drawParty(
    c: Ink,
    i: number,
    x: number,
    y: number,
    time: number,
    pose: PartyPose,
    action?: ActionPose,
  ): void
  drawEnemy(
    c: Ink,
    i: number,
    x: number,
    y: number,
    time: number,
    mercy: number,
    encounter: Encounter,
    pose: EnemyPose,
  ): void
  drawMap(c: Ink, game: Game, time: number): void
  background?(c: Ink, time: number, encounter: Encounter): void
}

const cross = ['..##..', '..##..', '######', '######', '..##..', '..##..']
const star = ['..#..', '#####', '.###.', '.#.#.']
const arrow = ['##....', '####..', '######', '####..', '##....']

function pad(c: Ink, x: number, y: number, color: string, active: boolean, time: number) {
  c.fillStyle = '#000'
  for (let j = -2; j <= 2; j++) {
    const w = 32 - j * j * 3
    c.fillRect(x - w, y + j * 2, 2 * w, 2)
  }
  if (active) stamp(c, arrow, x - 57 + Math.round(Math.sin(time * 7) * 3), y - 40, 3, color)
}

function members(c: Ink, b: Encounter, s: Motion, time: number, skin: Skin, occupied?: Rect[]): Point[] {
  const party = b.combat.party
  const still = visualEffects(b.events, 'battle').reduceMotion
  const act = actionPose(b)
  const performing = act?.result.plan
  const slots = b.combat.fielded
  return party.map((_hero, i) => {
    const slot = slots.indexOf(i)
    if (slot < 0) return { x: -256, y: 0 }
    const hero = s.pose.heroes[i]
    const color = memberInk(skin, i) ?? '#f2fbff'
    const active =
      i === s.actor &&
      (b.stage === 'command' ||
        b.stage === 'branch' ||
        b.stage === 'detail' ||
        b.stage === 'target' ||
        b.stage === 'timing')
    const hit = b.injuredParty.includes(i) && b.flash > 0
    const attacking =
      performing &&
      (performing.actor === i || performing.helpers.includes(i)) &&
      ['attack', 'act', 'magic', 'spare', 'item'].includes(performing.command.kind)
    const pose: PartyPose = !hero.hp
      ? 'ko'
      : hit
        ? 'hit'
        : hero.defending
          ? 'guard'
          : b.stage === 'won'
            ? 'victory'
            : attacking
              ? performing.command.kind === 'magic'
                ? 'cast'
                : performing.command.kind === 'attack'
                  ? 'attack'
                  : performing.command.kind === 'item'
                    ? 'item'
                    : 'act'
              : active && b.stage === 'timing'
                ? 'attack'
                : 'idle'
    const jump =
      !still && b.stage === 'won' && hero.hp ? Math.max(0, Math.sin(b.elapsed * 7 - i * 0.9)) * 12 : 0
    const step = active ? 15 * Math.min(1, (time - s.selected) * 8) : 0
    const sample = attacking ? act : undefined
    const lunge = attacking ? (performing.command.kind === 'attack' ? 57 : 23) * (sample?.reach ?? 0) : 0
    const enter = Math.max(0, 1 - (time - (s.partySince[i] ?? time)) * 4 - slot * 0.12)
    const exit = b.stage === 'escaped' ? Math.min(1, Math.max(0, (b.elapsed - 0.055 * slot) * 2.1)) : 0
    const at = partyPlacement(b, i, enter, slots)
    const { y, scale } = at
    const x = Math.round(
      at.x -
        exit * exit * 250 +
        (step + lunge * (still ? 0.25 : 1) - (hit ? (still ? 4 : 8 + Math.sin(time * 96) * 4) : 0)) *
          scale,
    )
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.translate(-x, -y)
    pad(c, x, y, color, active, still ? 0 : time)
    layers.party.draw(
      b.events,
      { c, battle: b, time, index: i, x, y, scale, pose, action: sample },
      () => {
        const ink = (px: number, py: number, action?: ActionPose, trail = false) =>
          layers.sprite.draw(
            b.events,
            {
              c,
              battle: b,
              time,
              place: trail ? 'trail' : 'party',
              index: i,
              x: px,
              y: py,
              pose,
              action,
            },
            () => skin.drawParty(c, i, px, py, time, pose, action),
          )
        if (attacking && lunge > 9 && sample && sample.progress < 1.2) {
          c.save()
          c.globalAlpha = 0.28
          ink(
            x - Math.round(lunge * 0.53),
            y,
            {
              ...sample,
              frame: Math.max(0, sample.frame - 1),
            },
            true,
          )
          c.restore()
        }
        if (exit > 0) {
          c.save()
          c.translate(x, y - (still ? 0 : Math.abs(Math.round(Math.sin(exit * 18) * 6))))
          c.scale(-1, 1)
          ink(0, 0)
          c.restore()
        } else ink(x, y - Math.round(jump), sample)
        if (hero.defending) {
          const ox = x + 34
          c.fillStyle = color
          for (let j = -5; j <= 5; j++) c.fillRect(ox - Math.abs(j) * 2, y - 35 + j * 5, 4, 5)
        }
      },
    )
    c.restore()
    if (occupied) {
      const r = Math.ceil(52 * scale)
      occupied.push({ x: x - r - 12, y: y - 2 * r + 6, w: 2 * r + 20, h: 2 * r + 6 })
    }
    return { x, y: y - Math.round(32 * scale) }
  })
}

function enemyLabel(
  c: Ink,
  b: Encounter,
  s: Motion,
  time: number,
  i: number,
  x: number,
  y: number,
  mini: boolean,
) {
  const e = b.combat.enemies[i]
  const pose = s.pose.foes[i]
  const ready = pose.mercy >= 100 && !pose.spareSealed
  const w = mini ? 31 : 56
  text(
    c,
    (pose.tired ? 'Zz ' : '') + b.i18n.resolve(e.name),
    x,
    y,
    mini ? 15 : 18,
    ready ? '#ffe456' : pose.tired ? '#62baff' : '#fff',
    'center',
    mini ? 102 : 168,
  )
  const base = y + 12
  const hpX = x - w - 12
  const mercyX = x + 6
  stamp(c, cross, hpX - 15, base, mini ? 1 : 2, '#79ee9c')
  frame(c, hpX, base, w, 10, '#040208', '#72263f')
  c.fillStyle = '#ffe3ab'
  c.fillRect(hpX + 2, base + 2, Math.round(((w - 4) * shown(s.foes[i], time)) / e.maxHp), 6)
  c.fillStyle = '#66f185'
  c.fillRect(hpX + 2, base + 2, Math.round(((w - 4) * pose.hp) / e.maxHp), 6)
  stamp(c, star, mercyX - 12, base + 1, mini ? 1 : 2, '#ffda4a')
  frame(c, mercyX, base, w, 10, '#040208', '#5d492b')
  c.fillStyle = '#ffd751'
  c.fillRect(mercyX + 2, base + 2, Math.round(((w - 4) * shown(s.mercy[i], time)) / 100), 6)
  text(c, pose.mercy + '%', mercyX + w + 3, base + 5, mini ? 12 : 14, '#ffe17d', 'left', mini ? 27 : 38)
}

function enemies(
  c: Ink,
  b: Encounter,
  s: Motion,
  time: number,
  skin: Skin,
  labels: Rect[],
  occupied?: Rect[],
): Point[] {
  const foes = b.combat.enemies
  const slots = enemySlots(b)
  const follow = advanceStage(b, slots, time)
  const single = slots.length === 1
  const shift = ease(b.waveFrame?.open ?? 0)
  const positions = foes.map((_e, i) => {
    if (!slots.includes(i)) return { x: 1024, y: 0, scale: 0 }
    const entrance = Math.max(0, 1 - (time - (s.enemySince[i] ?? time)) * 4)
    const at = follow(i, enemyPlacement(b, i, shift, entrance, slots))
    if (occupied && !at.extent) {
      const extent = costumeBounds(b.events, 'enemy/' + b.combat.agents[i].id, 'enemy')
      if (extent) return { ...at, extent }
    }
    return at
  })
  const effects = visualEffects(b.events, 'battle')
  const focus = occupied && focusEnemy({ c, battle: b, time }, positions, s.pose.foes, skin.aim)
  for (const i of slots) {
    const at = positions[i]
    const { x, y, scale } = at
    const pose = s.pose.foes[i]
    const { x: dx, y: dy, opacity } = reaction(pose, effects)
    if (!opacity) continue
    c.save()
    c.globalAlpha = opacity * (focus && focus.index !== i ? focus.others : 1)
    c.translate(x + dx, y + dy)
    c.scale(scale, scale)
    layers.enemy.draw(b.events, { c, battle: b, time, index: i, x, y, pose, scale }, () => {
      layers.sprite.draw(
        b.events,
        { c, battle: b, time, place: 'enemy', index: i, x: 0, y: 0, pose },
        () => skin.drawEnemy(c, i, 0, 0, time + i, pose.mercy, b, pose),
      )
      overprint(c, pose, b.i18n, time)
    })
    c.restore()
    if (occupied) {
      const r = enemyBody(at, { x: dx, y: dy })
      occupied.push({ x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12 })
    }
    if (!['defeated', 'spared', 'pacified', 'frozen'].includes(pose.state)) {
      const age = time - Math.max(s.foes[i].start, s.mercy[i].start)
      const visible =
        skin.labels === 'always' ||
        (skin.labels !== 'never' && b.stage === 'log' && age >= 0 && age < 1.25)
      const lx = single ? x : Math.min(692, Math.round(x + scale * 121 + 65))
      const ly = single ? Math.round(211 + 21 * shift) : y - 9
      layers.label.draw(b.events, { c, battle: b, time, index: i, pose, x: lx, y: ly, visible }, () => {
        if (!visible) return
        c.save()
        if (skin.labels !== 'always') c.globalAlpha *= Math.min(1, (1.25 - age) * 5)
        labels.push({ x: lx - (single ? 88 : 60), y: ly - 12, w: single ? 202 : 131, h: 36 })
        enemyLabel(c, b, s, time, i, lx, ly, !single)
        c.restore()
      })
    }
  }
  if (occupied) focus?.paint(occupied, labels)
  return positions
}

/** @brief 渲染完整战斗帧，保持战斗模型不变。 */
export function drawBattle(c: Ink, b: Encounter, time: number, skin: Skin, story = false) {
  const view = { c, battle: b, time }
  layers.battle.draw(b.events, view, () => {
    c.save()
    try {
      c.imageSmoothingEnabled = false
      c.fillStyle = '#000'
      c.fillRect(0, 0, 768, 432)
      layers.background.draw(b.events, view, () => {
        if (skin.background) skin.background(c, time, b)
        else grid(c, visualEffects(b.events, 'battle').reduceMotion ? 0 : time, 272)
      })
      const s = motion(b, time)
      const colors =
        skin.extraColors?.length && b.combat.party.length > skin.colors.length
          ? b.combat.party.map((_, i) => memberInk(skin, i) ?? '#fff')
          : skin.colors
      c.save()
      c.beginPath()
      c.rect(0, 0, 768, 271)
      c.clip()
      const occupied: Rect[] | undefined = b.stage === 'target' ? [] : undefined
      drawGauge(view, s, skin.gauge, occupied)
      const heroes = members(c, b, s, time, skin, occupied)
      const labels: Rect[] = []
      const foes = enemies(c, b, s, time, skin, labels, occupied)
      occupied?.push(...labels)
      layers.impact.draw(b.events, { ...view, heroes, foes }, () => impact(c, b, heroes, foes, colors))
      drawNumbers(view, s, heroes, foes, labels)
      if (b.stage === 'speech') balloon(c, b, foes, skin.bubbles)
      const wave = b.waveFrame
      if (wave && b.arena) {
        if (wave.phase === 'active') drawArena(c, b.arena, skin.arena)
        else entrance(c, b.arena, wave, heroes[b.combat.living[0] ?? b.combat.fielded[0] ?? 0])
      }
      transition(c, b, s, time)
      c.restore()
      for (const band of partyCards(b, s.actor)) drawPartyCard(view, s, skin, band)
      layers.commands.draw(b.events, view, () =>
        commands(c, b, story, s.pose.lines, colors, time, skin, occupied),
      )
    } finally {
      c.restore()
    }
  })
}
